[CmdletBinding()]
param([Parameter(Mandatory = $true)][string]$RuntimeRoot)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$resolvedRoot = (Resolve-Path -LiteralPath $RuntimeRoot).Path
$temporaryRoot = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath()).TrimEnd('\') + '\'
$directory = Get-Item -LiteralPath $resolvedRoot
if (-not $resolvedRoot.StartsWith($temporaryRoot, [System.StringComparison]::OrdinalIgnoreCase) -or
    -not $directory.Name.StartsWith('JDLens-readonly-', [System.StringComparison]::Ordinal) -or
    ($directory.Attributes -band [System.IO.FileAttributes]::ReparsePoint)) {
    throw 'Read-only fixture must be an ordinary, explicitly named temporary resource copy.'
}
if (Get-ChildItem -LiteralPath $resolvedRoot -Force -Recurse | Where-Object { $_.Attributes -band [System.IO.FileAttributes]::ReparsePoint } | Select-Object -First 1) {
    throw 'Read-only fixture must contain no reparse points.'
}
$originalAcl = Get-Acl -LiteralPath $resolvedRoot
$restrictedAcl = Get-Acl -LiteralPath $resolvedRoot
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
$rule = [System.Security.AccessControl.FileSystemAccessRule]::new(
    $identity, [System.Security.AccessControl.FileSystemRights]::Write,
    [System.Security.AccessControl.InheritanceFlags]'ContainerInherit,ObjectInherit',
    [System.Security.AccessControl.PropagationFlags]::None,
    [System.Security.AccessControl.AccessControlType]::Deny)
$restrictedAcl.AddAccessRule($rule)
$probeExit = 1
try {
    Set-Acl -LiteralPath $resolvedRoot -AclObject $restrictedAcl
    $writeDenied = $false
    try { [System.IO.File]::WriteAllText((Join-Path $resolvedRoot 'readonly-write-probe.txt'), 'synthetic') }
    catch {
        if ($_.Exception.GetBaseException() -isnot [System.UnauthorizedAccessException]) { throw }
        $writeDenied = $true
    }
    if (-not $writeDenied) { throw 'ACL did not deny an actual file write.' }
    [pscustomobject]@{gate='readonly-resource-acl';root=$resolvedRoot;writeDenied=$true} | ConvertTo-Json -Compress
    node (Join-Path $PSScriptRoot 'smoke-readonly.mjs') $resolvedRoot
    $probeExit = $LASTEXITCODE
}
finally { Set-Acl -LiteralPath $resolvedRoot -AclObject $originalAcl }
exit $probeExit
