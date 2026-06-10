$ErrorActionPreference = "Stop"

$root = Get-Location
$sourceDir = Join-Path $root "release\win-unpacked"
$portableRoot = Join-Path $root "release\DeskBoss-portable"
$portableApp = Join-Path $portableRoot "Desk Boss"
$zipPath = Join-Path $root "release\DeskBoss-portable.zip"

if (-not (Test-Path (Join-Path $sourceDir "Desk Boss.exe"))) {
  throw "Missing release\win-unpacked\Desk Boss.exe. Run npm.cmd run build:fallback and node scripts\package-unpacked.mjs first."
}

Remove-Item -Recurse -Force $portableRoot -ErrorAction SilentlyContinue
Remove-Item -Force $zipPath -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force -Path $portableRoot | Out-Null

Copy-Item -Recurse -Path $sourceDir -Destination $portableApp

Remove-Item -Force (Join-Path $portableApp "desk-boss-debug.log") -ErrorAction SilentlyContinue
Remove-Item -Force (Join-Path $portableApp "resources\app.asar.disabled") -ErrorAction SilentlyContinue

$readmeLines = @(
  "Desk Boss Windows Portable",
  "",
  "How to run:",
  "1. Extract the whole folder.",
  "2. Double-click Desk Boss.exe.",
  "3. Drag the boss image with the left mouse button.",
  "4. Right-click the boss image to open the interaction menu.",
  "",
  "Important:",
  "- Do not copy only the exe file. Keep all dll, pak, locales, and resources files together.",
  "- If Windows SmartScreen appears, choose More info and Run anyway if you trust this file.",
  "- To quit: right-click the boss image and choose the exit menu item."
)

Set-Content -Path (Join-Path $portableApp "README.txt") -Value $readmeLines -Encoding UTF8

Compress-Archive -Path $portableApp -DestinationPath $zipPath -CompressionLevel Optimal

Get-Item $zipPath
