<#
.SYNOPSIS
  Opens Kindred like a desktop app: makes sure a production preview server is running on port 4173
  (building first if dist\ is missing or stale), then opens Microsoft Edge in app mode.

.PARAMETER Target
  customer (phone-sized window, /app), hub (/), therapist, admin, site.

.NOTES
  Double-click launcher\Kindred.vbs (or a desktop shortcut) rather than this file: Windows blocks .ps1 by
  default, and the .vbs runs it hidden with -ExecutionPolicy Bypass.
  Log: launcher\launcher.log. Edge uses its own profile in %LOCALAPPDATA%\Kindred\EdgeApp so the window
  size is honoured and the demo data stays separate from your normal browsing.
#>
param(
  [ValidateSet('customer', 'hub', 'therapist', 'admin', 'site')]
  [string]$Target = 'customer',
  [int]$Port = 4173,
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$log = Join-Path $PSScriptRoot 'launcher.log'
$dist = Join-Path $repo 'dist'
$vite = Join-Path $repo 'node_modules\.bin\vite.cmd'
$base = "http://localhost:$Port"

function Log([string]$msg) {
  $line = "$((Get-Date).ToString('yyyy-MM-dd HH:mm:ss'))  [$Target]  $msg"
  Add-Content -Path $log -Value $line -Encoding UTF8
}

Add-Type -AssemblyName System.Windows.Forms, System.Drawing

function Show-Error([string]$msg) {
  Log "ERROR: $msg"
  [void][System.Windows.Forms.MessageBox]::Show($msg, 'Kindred', 'OK', 'Error')
}

$script:tray = $null
function Show-Toast([string]$title, [string]$text) {
  try {
    if (-not $script:tray) {
      $script:tray = New-Object System.Windows.Forms.NotifyIcon
      $ico = Join-Path $repo 'public\favicon.ico'
      $script:tray.Icon = if (Test-Path $ico) { New-Object System.Drawing.Icon $ico } else { [System.Drawing.SystemIcons]::Information }
      $script:tray.Text = 'Kindred'
      $script:tray.Visible = $true
    }
    $script:tray.ShowBalloonTip(8000, $title, $text, 'Info')
  } catch { Log "toast failed: $($_.Exception.Message)" }
}
function Hide-Toast { if ($script:tray) { $script:tray.Visible = $false; $script:tray.Dispose(); $script:tray = $null } }

function Test-Port([int]$p) {
  $c = New-Object System.Net.Sockets.TcpClient
  try {
    $ar = $c.BeginConnect('127.0.0.1', $p, $null, $null)
    return ($ar.AsyncWaitHandle.WaitOne(400) -and $c.Connected)
  } catch { return $false } finally { $c.Close() }
}

function Test-Http([string]$url) {
  try {
    $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 3
    return $r.StatusCode -eq 200
  } catch { return $false }
}

function Get-NewestSourceTime {
  $items = @()
  foreach ($d in 'src', 'public') { $items += Get-ChildItem -Path (Join-Path $repo $d) -Recurse -File -ErrorAction SilentlyContinue }
  foreach ($f in 'index.html', 'vite.config.ts', 'package.json') {
    $p = Join-Path $repo $f
    if (Test-Path $p) { $items += Get-Item $p }
  }
  ($items | Measure-Object -Property LastWriteTime -Maximum).Maximum
}

function Test-BuildStale {
  $index = Join-Path $dist 'index.html'
  if (-not (Test-Path $index)) { return $true }
  return (Get-NewestSourceTime) -gt (Get-Item $index).LastWriteTime
}

function Stop-PortOwner([int]$p) {
  Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    ForEach-Object {
      $proc = Get-Process -Id $_ -ErrorAction SilentlyContinue
      if ($proc -and $proc.ProcessName -eq 'node') {
        Log "stopping preview server (node PID $_) on port $p for a rebuild"
        & taskkill.exe /PID $_ /T /F | Out-Null
      } else {
        throw "Port $p is used by another program ($($proc.ProcessName)). Close it or change -Port."
      }
    }
  Start-Sleep -Milliseconds 600
}

function Invoke-Build {
  Log 'building (vite build)'
  Show-Toast "Preparing Kindred$([char]0x2026)" 'Building the latest version. This takes about half a minute.'
  $buildLog = Join-Path $PSScriptRoot 'build.log'
  $p = Start-Process -FilePath 'cmd.exe' -WorkingDirectory $repo -WindowStyle Hidden -PassThru `
    -ArgumentList "/d /c `"`"$vite`" build > `"$buildLog`" 2>&1`""
  if (-not $p.WaitForExit(300000)) { try { $p.Kill() } catch {}; Log 'build timed out'; return $false }
  $ok = ($p.ExitCode -eq 0) -and (Test-Path (Join-Path $dist 'index.html'))
  Log "build finished, exit $($p.ExitCode)"
  return $ok
}

function Start-Preview {
  Log "starting vite preview on $Port"
  $previewLog = Join-Path $PSScriptRoot 'preview.log'
  Start-Process -FilePath 'cmd.exe' -WorkingDirectory $repo -WindowStyle Hidden `
    -ArgumentList "/d /c `"`"$vite`" preview --port $Port --strictPort > `"$previewLog`" 2>&1`"" | Out-Null
}

# ---------------------------------------------------------------- main
try {
  Log "launch requested"
  if (-not (Test-Path $vite)) { Show-Error "Vite not found at $vite. Run 'npm.cmd install' in $repo first."; exit 1 }

  $listening = Test-Port $Port
  $stale = Test-BuildStale
  if ($stale) {
    if ($listening) { Stop-PortOwner $Port; $listening = $false }
    $built = Invoke-Build
    if (-not $built) {
      if (Test-Path (Join-Path $dist 'index.html')) {
        Log 'build failed; serving the previous build (see launcher\build.log)'
        Show-Toast 'Kindred' 'The latest code did not build, so the previous version is opening.'
      } else {
        Hide-Toast
        Show-Error "Kindred could not be built. See:`n$PSScriptRoot\build.log"
        exit 1
      }
    }
  }

  if (-not $listening) { Start-Preview }

  $deadline = (Get-Date).AddSeconds(60)
  while (-not (Test-Http "$base/") -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 500 }
  Hide-Toast
  if (-not (Test-Http "$base/")) {
    Show-Error "Kindred's local server did not start on $base within 60 seconds.`n`nIs another program using port $Port? Details: $PSScriptRoot\preview.log"
    exit 1
  }
  Log "server ready at $base"
  if ($NoBrowser) { exit 0 }

  $edge = @(
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
  ) | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $edge) {
    Log 'Edge not found; opening default browser'
    Start-Process "$base/"
    exit 0
  }

  $paths = @{ customer = '/app'; hub = '/'; therapist = '/therapist'; admin = '/admin'; site = '/site' }
  $url = "$base$($paths[$Target])"
  $profileDir = Join-Path $env:LOCALAPPDATA 'Kindred\EdgeApp'
  $edgeArgs = @("--app=$url", "--user-data-dir=`"$profileDir`"", '--no-first-run', '--no-default-browser-check')

  if ($Target -eq 'customer') {
    # Phone-like window, centred on the primary screen's working area.
    $wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
    $w = 430; $h = [Math]::Min(900, $wa.Height - 20)
    $x = $wa.Left + [int](($wa.Width - $w) / 2); $y = $wa.Top + [int](($wa.Height - $h) / 2)
    $edgeArgs += @("--window-size=$w,$h", "--window-position=$x,$y")
  } else {
    $edgeArgs += '--start-maximized'
  }

  Start-Process -FilePath $edge -ArgumentList ($edgeArgs -join ' ') | Out-Null
  Log "opened $url"
} catch {
  Hide-Toast
  Show-Error "Kindred could not start: $($_.Exception.Message)"
  exit 1
}
