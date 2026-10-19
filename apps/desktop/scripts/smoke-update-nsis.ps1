[CmdletBinding()]
param([Parameter(Mandatory = $true)][string]$FixturePlan)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
# Preflight only: no install/launch mode, registry write, recursive cleanup or ACL change.
function Assert-OrdinaryPath([string]$Path, [bool]$Directory) {
    $absolute = [IO.Path]::GetFullPath($Path)
    $item = Get-Item -LiteralPath $absolute -Force
    if ($item.PSIsContainer -ne $Directory) { throw 'Unexpected path type' }
    $cursor = $item
    while ($null -ne $cursor) {
        if ($cursor.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Reparse path is forbidden' }
        $cursor = if ($cursor.PSIsContainer) { $cursor.Parent } else { $cursor.Directory }
    }
    return $absolute
}
function Assert-Within([string]$Path, [string]$Root) {
    if (-not $Path.StartsWith($Root.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Path escapes fixture root' }
}
$planFile = Assert-OrdinaryPath $FixturePlan $false
if ((Get-Item -LiteralPath $planFile).Length -gt 32768) { throw 'Fixture plan too large' }
$plan = Get-Content -LiteralPath $planFile -Raw -Encoding UTF8 | ConvertFrom-Json
if ($plan.format -ne 'jdlens-update-nsis-preflight/v1' -or $plan.token -cnotmatch '^[0-9a-f]{32}$' -or $plan.sourceHead -cnotmatch '^[0-9a-f]{40}$') { throw 'Invalid fixture identity' }
$temporary = Assert-OrdinaryPath ([IO.Path]::GetTempPath()) $true
$fixture = Assert-OrdinaryPath $plan.fixtureRoot $true
$evidence = Assert-OrdinaryPath $plan.evidenceRoot $true
Assert-Within $fixture $temporary
Assert-Within $evidence $temporary
if ([IO.Path]::GetFileName($fixture) -cne ('JDLens-ut-' + $plan.token.Substring(0,8)) -or
    [IO.Path]::GetFileName($evidence) -cne ('JDLens-ue-' + $plan.token.Substring(0,8))) { throw 'Fixture roots are not the fixed owned names' }
if ($plan.appId -cne ('io.jdlens.desktop.update-test.' + $plan.token) -or
    $plan.productName -cne ('JDLens Update Harness ' + $plan.token) -or
    $plan.partition -cne ('persist:jdlens-update-test-' + $plan.token) -or
    $plan.cacheDirName -cne ('JDLens-update-test-' + $plan.token + '-cache')) { throw 'Production/shared identity is forbidden' }
$installationRoot = Assert-OrdinaryPath $plan.installationRoot $true
$leaf = Assert-OrdinaryPath $plan.installationLeaf $true
$installRootName = -join @([char]0x5B89,[char]0x88C5,' ',[char]0x6839)
if ($installationRoot -cne (Join-Path $fixture $installRootName) -or $leaf -cne (Join-Path $installationRoot 'JDLens')) { throw 'Unexpected installation target' }
Assert-Within $installationRoot $fixture
Assert-Within $leaf $installationRoot
if ($plan.old.version -cne '2.0.0-update-test.1' -or $plan.new.version -cne '2.0.0-update-test.2') { throw 'Only isolated test versions are supported' }
$artifacts = @()
foreach ($slot in @('old','new')) {
    $artifact = $plan.$slot
    $file = Assert-OrdinaryPath $artifact.path $false
    Assert-Within $file $fixture
    if ([IO.Path]::GetFileName($file) -cne ('JDLens-' + $artifact.version + '-x64-Setup.exe') -or
        $artifact.sha256 -cnotmatch '^[0-9a-f]{64}$' -or $artifact.sha512 -cnotmatch '^[A-Za-z0-9+/]{86}==$') { throw 'Invalid fixed artifact' }
    $actual = Get-Item -LiteralPath $file
    if ($artifact.bytes -le 0 -or $actual.Length -ne $artifact.bytes -or
        (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant() -cne $artifact.sha256) { throw 'Artifact size/hash mismatch' }
    $stream = [IO.File]::OpenRead($file)
    $sha = $null
    try { $sha = [Security.Cryptography.SHA512]::Create(); $hash512 = [Convert]::ToBase64String($sha.ComputeHash($stream)) }
    finally { $stream.Dispose(); if ($null -ne $sha) { $sha.Dispose() } }
    if ($hash512 -cne $artifact.sha512) { throw 'Artifact SHA512 mismatch' }
    $artifacts += [pscustomobject]@{slot=$slot;path=$file;bytes=$actual.Length;sha256=$artifact.sha256;sha512=$hash512}
}
$ownedProcesses = @(Get-CimInstance Win32_Process | Where-Object {
    ($_.ExecutablePath -and $_.ExecutablePath.StartsWith($fixture + '\',[StringComparison]::OrdinalIgnoreCase)) -or
    ($_.CommandLine -and $_.CommandLine.Contains($plan.token))
})
if ($ownedProcesses.Count -ne 0) { throw 'An owned fixture process is still running; no process was stopped' }
foreach ($port in @(31873,3100,4010)) {
    if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) { throw 'A reserved port is occupied; its owner was not touched' }
}
[pscustomobject]@{format='jdlens-update-nsis-preflight-result/v1';sourceHead=$plan.sourceHead;fixture=$fixture;evidence=$evidence;
    artifacts=$artifacts;ownedProcesses=0;reservedPortsFree=$true;install='NOT RUN';registryWrites=0;
    identityBinding='NOT VERIFIED: root must inspect builder GUID/registration and test-only patch before execution';
    retention='NOT RUN';ui='NOT RUN';filesWritten=0;explanation='Only path/hash/process preflight. This script cannot launch an installer and does not authorize one.'} | ConvertTo-Json -Depth 6
