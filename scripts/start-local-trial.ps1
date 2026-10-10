param(
    [ValidateSet('launcher', 'api', 'web')]
    [string]$Service = 'launcher'
)

$ErrorActionPreference = 'Stop'
$taskRepo = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $taskRepo

if ($Service -eq 'api') {
    $env:HOST = '127.0.0.1'
    $env:PORT = '4012'
    $env:API_CORS_ORIGINS = 'http://127.0.0.1:3103'
    & pnpm --filter @jdlens/api run start
    exit $LASTEXITCODE
}
if ($Service -eq 'web') {
    & pnpm --filter @jdlens/web exec next start -p 3103 -H 127.0.0.1
    exit $LASTEXITCODE
}

function Test-TrialEndpoint([string]$Url) {
    $taskStatus = & curl.exe --silent --noproxy '*' --connect-timeout 1 --max-time 2 --output NUL --write-out '%{http_code}' $Url
    return ($LASTEXITCODE -eq 0 -and $taskStatus -eq '200')
}

$taskLogDirectory = Join-Path $taskRepo 'temp\local-trial'
$taskSessionPath = Join-Path $taskLogDirectory 'session.json'
$taskWebUrl = 'http://127.0.0.1:3103'
$taskApiUrl = 'http://127.0.0.1:4012'

if ((Test-Path -LiteralPath $taskSessionPath) -and
    (Test-TrialEndpoint "$taskApiUrl/health/ready") -and
    (Test-TrialEndpoint $taskWebUrl)) {
    Write-Host 'JDLens V2 is already running. Opening the homepage.'
    Start-Process "$taskWebUrl/"
    exit 0
}

$taskListeners = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in @(3103, 4012) })
if ($taskListeners.Count) {
    throw 'Port 3103 or 4012 is occupied. No existing process was stopped.'
}
if (-not (Test-Path -LiteralPath (Join-Path $taskRepo 'apps\web\.next\BUILD_ID'))) {
    throw 'The production Web build is missing. Ask the project host to rebuild it.'
}

New-Item -ItemType Directory -Path $taskLogDirectory -Force | Out-Null
$taskShell = Join-Path $PSHOME 'pwsh.exe'
if (-not (Test-Path -LiteralPath $taskShell)) { throw 'PowerShell 7 is required.' }
$taskLaunches = [Collections.Generic.List[object]]::new()
foreach ($taskName in @('api', 'web')) {
    $taskProcess = Start-Process -FilePath $taskShell -ArgumentList @(
        '-NoProfile', '-File', ('"' + $PSCommandPath + '"'), '-Service', $taskName
    ) -WorkingDirectory $taskRepo -WindowStyle Hidden -PassThru `
      -RedirectStandardOutput (Join-Path $taskLogDirectory "$taskName.stdout.log") `
      -RedirectStandardError (Join-Path $taskLogDirectory "$taskName.stderr.log")
    $taskLaunches.Add([pscustomobject]@{
        service = $taskName
        pid = $taskProcess.Id
        startedAt = $taskProcess.StartTime.ToUniversalTime().ToString('o')
    })
    $taskLaunches | ConvertTo-Json | Set-Content -LiteralPath $taskSessionPath -Encoding utf8
}

Write-Host 'Starting JDLens V2. Checking API and Web...'
$taskDeadline = [DateTime]::UtcNow.AddSeconds(45)
$taskReady = $false
do {
    if ((Test-TrialEndpoint "$taskApiUrl/health/live") -and
        (Test-TrialEndpoint "$taskApiUrl/health/ready") -and
        (Test-TrialEndpoint $taskWebUrl)) {
        $taskReady = $true
        break
    }
    Start-Sleep -Milliseconds 500
} while ([DateTime]::UtcNow -lt $taskDeadline)

if (-not $taskReady) {
    Write-Host "Startup did not become ready. Logs: $taskLogDirectory"
    Write-Host 'No unrelated process was stopped. Ask the project host to inspect the logs.'
    exit 1
}
Write-Host "Ready: $taskWebUrl/ - opening the homepage."
Write-Host "Settings > API service: save override $taskApiUrl, then check service health."
Start-Process "$taskWebUrl/"
