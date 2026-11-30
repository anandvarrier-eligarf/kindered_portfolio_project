<#
.SYNOPSIS
  Rasterises the Kindred app icons (and the Open Graph card) with headless Microsoft Edge,
  then copies one icon set into the "active" paths used by index.html and the manifests.

.EXAMPLES
  powershell -ExecutionPolicy Bypass -File scripts\make-icons.ps1                    # all sets, keep active set
  powershell -ExecutionPolicy Bypass -File scripts\make-icons.ps1 -Activate letters  # all sets, switch to Letters
  powershell -ExecutionPolicy Bypass -File scripts\make-icons.ps1 -Activate dusk -NoRender   # just switch (copy)
  powershell -ExecutionPolicy Bypass -File scripts\make-icons.ps1 -Sheet             # also write _shots\pwa-icons.png

.NOTES
  Sources: public\icons\src\<set>.svg (1024 full-bleed, art inside the 80% maskable safe zone)
           public\icons\src\<set>-favicon.svg (simplified, for 16-32 px)
  Output per set, public\icons\<set>\: icon-192.png, icon-512.png (rounded, for "any"), maskable-512.png
  (full bleed), apple-touch-icon-180.png (opaque), favicon-32.png, favicon-16.png, favicon.ico (16/32/48/256).

  Exact pixel sizes: each SVG is drawn into a <canvas> of the exact target size inside a headless Edge page,
  and the PNG bytes are read back with --dump-dom. This avoids the window-size quirks of --screenshot for
  tiny sizes. Large images (og.png, the contact sheet) use --screenshot with a fixed window size, and every
  output's PNG header is checked against the expected size.
#>
param(
  [ValidateSet('sage', 'letters', 'dusk', 'block')]
  [string[]]$Sets = @('sage', 'letters', 'dusk', 'block'),
  [ValidateSet('', 'sage', 'letters', 'dusk', 'block')]
  [string]$Activate = '',
  [switch]$NoRender,
  [switch]$NoOg,
  [switch]$Sheet
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pub = Join-Path $root 'public'
$iconsDir = Join-Path $pub 'icons'
$srcDir = Join-Path $iconsDir 'src'
$activeJson = Join-Path $iconsDir 'active.json'
$work = Join-Path $env:TEMP 'kindred-icons'
New-Item -ItemType Directory -Force $work | Out-Null

$edge = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $NoRender -and -not $edge) { throw 'Microsoft Edge (msedge.exe) not found.' }

function Get-PngSize([string]$path) {
  $b = [IO.File]::ReadAllBytes($path)
  $w = ([int]$b[16] -shl 24) -bor ([int]$b[17] -shl 16) -bor ([int]$b[18] -shl 8) -bor [int]$b[19]
  $h = ([int]$b[20] -shl 24) -bor ([int]$b[21] -shl 16) -bor ([int]$b[22] -shl 8) -bor [int]$b[23]
  return "${w}x${h}"
}

function Assert-PngSize([string]$path, [int]$w, [int]$h) {
  $got = Get-PngSize $path
  if ($got -ne "${w}x${h}") { throw "$path is $got, expected ${w}x${h}" }
}

function Invoke-Edge([string[]]$edgeArgs, [string]$stdout) {
  $common = @('--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
    "--user-data-dir=`"$work\profile`"")
  $argLine = ($common + $edgeArgs) -join ' '
  $p = Start-Process -FilePath $edge -ArgumentList $argLine -PassThru `
    -RedirectStandardOutput $stdout -RedirectStandardError "$work\edge-err.txt"
  # Not -Wait: Edge helper processes can outlive the browser and -Wait waits for the whole tree.
  if (-not $p.WaitForExit(90000)) { try { $p.Kill() } catch {} ; throw 'Edge timed out' }
  Start-Sleep -Milliseconds 300
}

function To-DataUrl([string]$svgPath) {
  'data:image/svg+xml;base64,' + [Convert]::ToBase64String([IO.File]::ReadAllBytes($svgPath))
}

function Render-Set([string]$set) {
  $outDir = Join-Path $iconsDir $set
  New-Item -ItemType Directory -Force $outDir | Out-Null
  $art = To-DataUrl (Join-Path $srcDir "$set.svg")
  $fav = To-DataUrl (Join-Path $srcDir "$set-favicon.svg")

  # name, source, size, corner radius (fraction of size, 0 = square), artwork scale
  $jobs = @(
    @('icon-192.png', 'art', 192, 0.2, 1.12),
    @('icon-512.png', 'art', 512, 0.2, 1.12),
    @('maskable-512.png', 'art', 512, 0, 1),
    @('apple-touch-icon-180.png', 'art', 180, 0, 1.08),
    @('favicon-32.png', 'fav', 32, 0, 1),
    @('favicon-16.png', 'fav', 16, 0, 1),
    @('ico-48.png', 'art', 48, 0.2, 1.12),
    @('ico-256.png', 'art', 256, 0.2, 1.12)
  )
  $jobsJs = ($jobs | ForEach-Object { "['$($_[0])','$($_[1])',$($_[2]),$($_[3]),$($_[4])]" }) -join ','

  $html = @"
<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}img{display:none}</style></head>
<body><img id="art" src="$art"><img id="fav" src="$fav">
<script>
window.addEventListener('load', function () {
  var jobs = [$jobsJs], out = '';
  jobs.forEach(function (j) {
    var size = j[2], c = document.createElement('canvas');
    c.width = size; c.height = size;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (j[3] > 0) { g.beginPath(); g.roundRect(0, 0, size, size, size * j[3]); g.clip(); }
    var d = size * j[4], o = (size - d) / 2;
    g.drawImage(document.getElementById(j[1]), o, o, d, d);
    out += '<pre id="r-' + j[0] + '">' + c.toDataURL('image/png').split(',')[1] + '</pre>';
  });
  document.body.innerHTML = out;
});
</script></body></html>
"@
  $page = Join-Path $work "$set.html"
  [IO.File]::WriteAllText($page, $html, (New-Object Text.UTF8Encoding $false))
  $dump = Join-Path $work "$set.dom.txt"
  if (Test-Path $dump) { Remove-Item $dump }
  Invoke-Edge @('--virtual-time-budget=5000', '--dump-dom', "`"file:///$($page -replace '\\','/')`"") $dump

  $dom = [IO.File]::ReadAllText($dump)
  $found = [regex]::Matches($dom, '<pre id="r-([^"]+)">([A-Za-z0-9+/=]+)</pre>')
  if ($found.Count -ne $jobs.Count) { throw "$set : expected $($jobs.Count) images, Edge returned $($found.Count)" }
  foreach ($m in $found) {
    $file = Join-Path $outDir $m.Groups[1].Value
    [IO.File]::WriteAllBytes($file, [Convert]::FromBase64String($m.Groups[2].Value))
  }
  foreach ($j in $jobs) { Assert-PngSize (Join-Path $outDir $j[0]) $j[2] $j[2] }

  & node (Join-Path $PSScriptRoot 'make-ico.mjs') (Join-Path $outDir 'favicon.ico') `
    (Join-Path $outDir 'favicon-16.png') (Join-Path $outDir 'favicon-32.png') `
    (Join-Path $outDir 'ico-48.png') (Join-Path $outDir 'ico-256.png')
  if ($LASTEXITCODE -ne 0) { throw "make-ico failed for $set" }
  Remove-Item (Join-Path $outDir 'ico-48.png'), (Join-Path $outDir 'ico-256.png')
  Write-Host "Rendered $set"
}

function Render-Og {
  $svg = [IO.File]::ReadAllText((Join-Path $srcDir 'og.svg'))
  $html = @"
<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@500;600&family=Fraunces:opsz,wght@9..144,500&display=block" rel="stylesheet">
<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#FBF8F3}svg{display:block}</style></head>
<body>$svg</body></html>
"@
  $page = Join-Path $work 'og.html'
  [IO.File]::WriteAllText($page, $html, (New-Object Text.UTF8Encoding $false))
  $png = Join-Path $pub 'og.png'
  if (Test-Path $png) { Remove-Item $png }
  Invoke-Edge @('--virtual-time-budget=8000', '--run-all-compositor-stages-before-draw', '--window-size=1200,630',
    "--screenshot=`"$png`"", "`"file:///$($page -replace '\\','/')`"") (Join-Path $work 'og.out.txt')
  Assert-PngSize $png 1200 630
  Write-Host 'Rendered og.png'
}

function Render-Sheet {
  $shots = Join-Path $root '_shots'
  New-Item -ItemType Directory -Force $shots | Out-Null
  $rows = foreach ($set in @('sage', 'letters', 'dusk', 'block')) {
    $base = "file:///$(($iconsDir -replace '\\','/'))/$set"
    $cell = "<img src='$base/icon-512.png' width=512 height=512><img src='$base/apple-touch-icon-180.png' width=180 height=180 class=r><img src='$base/favicon-32.png' width=32 height=32><img src='$base/favicon-16.png' width=16 height=16><img src='$base/maskable-512.png' width=180 height=180 class=c>"
    "<div class=row><h2>$set</h2><div class='p light'>$cell</div><div class='p dark'>$cell</div></div>"
  }
  $html = @"
<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;overflow:hidden;background:#E9E4DB;font-family:'Segoe UI',sans-serif}
.row{display:flex;align-items:center;gap:20px;padding:12px 20px}
h2{width:90px;margin:0;font-size:20px;color:#333;text-transform:capitalize}
.p{display:flex;align-items:center;gap:28px;padding:20px 28px;border-radius:20px}
.light{background:#FFFFFF}.dark{background:#1F1F1F}
img.r{border-radius:40px}img.c{border-radius:50%}
</style></head><body>$($rows -join '')</body></html>
"@
  $page = Join-Path $work 'sheet.html'
  [IO.File]::WriteAllText($page, $html, (New-Object Text.UTF8Encoding $false))
  $png = Join-Path $shots 'pwa-icons.png'
  if (Test-Path $png) { Remove-Item $png }
  Invoke-Edge @('--virtual-time-budget=4000', '--run-all-compositor-stages-before-draw', '--window-size=2360,2320',
    "--screenshot=`"$png`"", "`"file:///$($page -replace '\\','/')`"") (Join-Path $work 'sheet.out.txt')
  Write-Host "Contact sheet: $png ($(Get-PngSize $png))"
}

function Set-Active([string]$set) {
  $from = Join-Path $iconsDir $set
  if (-not (Test-Path (Join-Path $from 'favicon.ico'))) { throw "Icon set '$set' has not been rendered yet." }
  Copy-Item (Join-Path $from 'icon-192.png') (Join-Path $iconsDir 'icon-192.png') -Force
  Copy-Item (Join-Path $from 'icon-512.png') (Join-Path $iconsDir 'icon-512.png') -Force
  Copy-Item (Join-Path $from 'maskable-512.png') (Join-Path $iconsDir 'maskable-512.png') -Force
  Copy-Item (Join-Path $from 'apple-touch-icon-180.png') (Join-Path $pub 'apple-touch-icon.png') -Force
  Copy-Item (Join-Path $from 'favicon-32.png') (Join-Path $pub 'favicon-32.png') -Force
  Copy-Item (Join-Path $from 'favicon-16.png') (Join-Path $pub 'favicon-16.png') -Force
  Copy-Item (Join-Path $from 'favicon.ico') (Join-Path $pub 'favicon.ico') -Force
  Copy-Item (Join-Path $srcDir "$set-favicon.svg") (Join-Path $pub 'favicon.svg') -Force
  $json = "{`n  `"set`": `"$set`",`n  `"updated`": `"$((Get-Date).ToString('s'))`"`n}`n"
  [IO.File]::WriteAllText($activeJson, $json, (New-Object Text.UTF8Encoding $false))
  Write-Host "Active icon set: $set"
}

if (-not $NoRender) {
  foreach ($s in $Sets) { Render-Set $s }
  if (-not $NoOg) { Render-Og }
}
if ($Sheet) { Render-Sheet }

if (-not $Activate) {
  $Activate = 'sage'
  if (Test-Path $activeJson) { $Activate = (Get-Content $activeJson -Raw | ConvertFrom-Json).set }
}
Set-Active $Activate
