# Renders the KenganAutomations plans to A4 PDF with headless Edge.
# Usage: powershell -File render.ps1 [-Only 02-course]
param([string]$Only = "")

$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "C:\Program Files\Microsoft\Edge\Application\msedge.exe" }
$dir = $PSScriptRoot
$out = Join-Path $dir "pdf"
New-Item -ItemType Directory -Force -Path $out | Out-Null
$names = @{
  "01-business-plan"      = "KenganAutomations_Business_Plan_2027.pdf"
  "02a-course-part-a"     = "Course_Part_A_Automate_Your_Business_with_WhatsApp_and_AI.pdf"
  "02b-course-part-b"     = "Course_Part_B_Make_Money_with_AI_and_Claude.pdf"
  "03-workstation-build"  = "R20k_Workstation_and_Gaming_Build_Plan.pdf"
}
$profile = Join-Path $env:TEMP "kengan-edge-print"
foreach ($key in $names.Keys) {
  if ($Only -and $key -ne $Only) { continue }
  if (-not (Test-Path (Join-Path $dir "$key.html"))) { "skip (no source): $key"; continue }
  $pdf = Join-Path $out $names[$key]
  $url = "file:///" + ((Join-Path $dir "$key.html") -replace '\\', '/')
  $p = Start-Process -FilePath $edge -ArgumentList @('--headless=new','--disable-gpu','--no-sandbox','--no-first-run',
        "--user-data-dir=$profile", "--print-to-pdf=$pdf", '--no-pdf-header-footer', '--virtual-time-budget=15000', $url) -PassThru -WindowStyle Hidden
  if (-not $p.WaitForExit(180000)) { $p | Stop-Process -Force; "TIMEOUT: $key"; continue }
  if (Test-Path $pdf) { "{0,-62} {1,8:N0} KB" -f $names[$key], ((Get-Item $pdf).Length / 1KB) } else { "FAILED: $key" }
}
