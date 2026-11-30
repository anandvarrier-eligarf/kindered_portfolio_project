<#
.SYNOPSIS
  Removes the Kindred desktop and Start menu shortcuts and the copied icons, and optionally the
  separate Edge app profile (-RemoveProfile deletes the demo data stored in that profile).
  Also stops the preview server on port 4173 if it is running (-KeepServer to skip).
#>
param([switch]$RemoveProfile, [switch]$KeepServer)
$ErrorActionPreference = 'Continue'

$desktop = [Environment]::GetFolderPath('Desktop')
$paths = @(
  (Join-Path $desktop 'Kindred.lnk'),
  (Join-Path $desktop 'Kindred Portfolio.lnk'),
  (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Kindred')
)
foreach ($p in $paths) {
  if (Test-Path $p) { Remove-Item $p -Recurse -Force; "Removed $p" }
}
$data = Join-Path $env:LOCALAPPDATA 'Kindred'
Get-ChildItem $data -Filter 'kindred-*.ico' -ErrorAction SilentlyContinue | Remove-Item -Force

if (-not $KeepServer) {
  Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object {
      if ((Get-Process -Id $_ -ErrorAction SilentlyContinue).ProcessName -eq 'node') {
        & taskkill.exe /PID $_ /T /F | Out-Null; "Stopped preview server (PID $_)"
      }
    }
}

if ($RemoveProfile) {
  $profileDir = Join-Path $data 'EdgeApp'
  if (Test-Path $profileDir) { Remove-Item $profileDir -Recurse -Force; "Removed Edge app profile $profileDir" }
}
