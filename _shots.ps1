param([string]$Name = "wall", [string]$Query = "", [string]$Size = "1760,940")
$edge = @("C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "C:\Program Files\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$out = "c:\New folder\therapy-platform\_shots"
New-Item -ItemType Directory -Force $out | Out-Null
$url = "http://localhost:5173/_preview.html?$Query"
& $edge --headless=new --disable-gpu --hide-scrollbars --run-all-compositor-stages-before-draw --virtual-time-budget=9000 "--window-size=$Size" "--screenshot=$out\$Name.png" $url 2>&1 | Out-Null
"DONE $Name" | Out-File -Append "$out\_log.txt"
