<#
.SYNOPSIS
  Creates Kindred shortcuts: two on the desktop ("Kindred" = customer app in a phone-sized window,
  "Kindred Portfolio" = hub) and five in Start menu > Kindred. Re-run after switching the icon set.
#>
param([switch]$Quiet)
$ErrorActionPreference = 'Stop'

$repo = Split-Path -Parent $PSScriptRoot
$vbs = Join-Path $PSScriptRoot 'Kindred.vbs'
$wscript = Join-Path $env:WINDIR 'System32\wscript.exe'
$desktop = [Environment]::GetFolderPath('Desktop')
$startDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Kindred'
New-Item -ItemType Directory -Force $startDir | Out-Null

# Copy the active icon to a stable per-user location. Windows caches shortcut icons by path, so a fresh
# file name per icon set makes a switch show up without clearing the icon cache.
$set = 'sage'
$activeJson = Join-Path $repo 'public\icons\active.json'
if (Test-Path $activeJson) { $set = (Get-Content $activeJson -Raw | ConvertFrom-Json).set }
$iconDir = Join-Path $env:LOCALAPPDATA 'Kindred'
New-Item -ItemType Directory -Force $iconDir | Out-Null
$icon = Join-Path $iconDir "kindred-$set.ico"
Copy-Item (Join-Path $repo "public\icons\$set\favicon.ico") $icon -Force

$shell = New-Object -ComObject WScript.Shell
function New-Shortcut([string]$path, [string]$target, [string]$description) {
  $s = $shell.CreateShortcut($path)
  $s.TargetPath = $wscript
  $s.Arguments = "`"$vbs`" $target"
  $s.WorkingDirectory = $repo
  $s.IconLocation = "$icon,0"
  $s.Description = $description
  $s.Save()
  $path
}

$made = @(
  New-Shortcut (Join-Path $desktop 'Kindred.lnk') 'customer' 'Kindred: the customer app in a phone-sized window'
  New-Shortcut (Join-Path $desktop 'Kindred Portfolio.lnk') 'hub' 'Kindred portfolio hub: all four products'
  New-Shortcut (Join-Path $startDir 'Kindred.lnk') 'customer' 'Kindred: customer app'
  New-Shortcut (Join-Path $startDir 'Kindred Portfolio.lnk') 'hub' 'Kindred portfolio hub'
  New-Shortcut (Join-Path $startDir 'Kindred Clinician.lnk') 'therapist' 'Kindred for therapists'
  New-Shortcut (Join-Path $startDir 'Kindred Ops.lnk') 'admin' 'Kindred operations portal'
  New-Shortcut (Join-Path $startDir 'Kindred Website.lnk') 'site' 'Kindred marketing website'
)

foreach ($m in $made) { "{0}  {1}" -f ($(if (Test-Path $m) { 'OK     ' } else { 'MISSING' })), $m }
if (-not $Quiet) { "Icon: $icon (set '$set')" }
