[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Timeline,
    [Parameter(Mandatory = $true)][string]$OutDir
)

$ErrorActionPreference = 'Stop'
$repoRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$artifactRoot = [System.IO.Path]::GetFullPath((Join-Path $repoRoot 'temp/release-demo-zh'))
function Resolve-RepoPath([string]$Value) {
    if ([System.IO.Path]::IsPathRooted($Value)) { return [System.IO.Path]::GetFullPath($Value) }
    return [System.IO.Path]::GetFullPath((Join-Path $repoRoot $Value))
}
$timelinePath = Resolve-RepoPath $Timeline
$audioDir = Resolve-RepoPath $OutDir
if (-not $timelinePath.StartsWith($repoRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Timeline must be inside this worktree.'
}
if (-not $audioDir.StartsWith($artifactRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'Audio output must be inside temp/release-demo-zh.'
}
if (Test-Path -LiteralPath $audioDir) { throw 'Output already exists; choose a new evidence directory.' }
$plan = Get-Content -Raw -LiteralPath $timelinePath -Encoding UTF8 | ConvertFrom-Json
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $synth.SelectVoice($plan.voice)
    if ($synth.Voice.Culture.Name -ne 'zh-CN') { throw 'Selected voice is not a Chinese offline voice.' }
    $synth.Rate = [int]$plan.rate
    $synth.Volume = 100
    New-Item -ItemType Directory -Path $audioDir | Out-Null
    $format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(
        48000,
        [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,
        [System.Speech.AudioFormat.AudioChannel]::Mono
    )
    $cues = @()
    foreach ($scene in $plan.scenes) {
        for ($cueIndex = 0; $cueIndex -lt $scene.narration.Count; $cueIndex++) {
            $cueName = '{0}-{1:d2}.wav' -f $scene.id, $cueIndex
            $cuePath = Join-Path $audioDir $cueName
            $synth.SetOutputToWaveFile($cuePath, $format)
            $synth.Speak([string]$scene.narration[$cueIndex])
            $synth.SetOutputToNull()
            $cues += [pscustomobject]@{scene=$scene.id; index=$cueIndex; file=$cueName; text=$scene.narration[$cueIndex]}
        }
    }
    $receipt = [pscustomobject]@{
        timelineSha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $timelinePath).Hash.ToLowerInvariant()
        method = 'Windows System.Speech offline'
        voice = $synth.Voice.Name
        culture = $synth.Voice.Culture.Name
        rate = $synth.Rate
        sampleRate = 48000
        channels = 1
        bitsPerSample = 16
        cues = $cues
    }
    $receipt | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $audioDir 'tts.json') -Encoding UTF8
    Write-Output ('Offline Chinese WAV cues: {0}' -f $cues.Count)
} finally {
    $synth.Dispose()
}
