$ErrorActionPreference = "Stop"

$assetDir = Join-Path (Get-Location) "public\assets\pet"
New-Item -ItemType Directory -Force -Path $assetDir | Out-Null

Add-Type -AssemblyName System.Drawing

function New-Color {
  param(
    [int] $R,
    [int] $G,
    [int] $B,
    [int] $A = 255
  )

  [System.Drawing.Color]::FromArgb($A, $R, $G, $B)
}

function Fill-Rect {
  param(
    [System.Drawing.Graphics] $Graphics,
    [System.Drawing.Color] $Color,
    [int] $X,
    [int] $Y,
    [int] $Width,
    [int] $Height
  )

  $brush = New-Object System.Drawing.SolidBrush($Color)
  $Graphics.FillRectangle($brush, $X, $Y, $Width, $Height)
  $brush.Dispose()
}

$actions = @(
  @{ Name = "idle"; Frames = 4; Accent = New-Color 74 144 226 },
  @{ Name = "meeting"; Frames = 6; Accent = New-Color 113 86 201 },
  @{ Name = "progress"; Frames = 6; Accent = New-Color 232 99 73 },
  @{ Name = "promise"; Frames = 6; Accent = New-Color 235 184 53 },
  @{ Name = "offwork"; Frames = 6; Accent = New-Color 71 173 123 }
)

foreach ($action in $actions) {
  $frameSize = 128
  $bitmap = New-Object System.Drawing.Bitmap ($frameSize * $action.Frames), $frameSize, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.Clear([System.Drawing.Color]::Transparent)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None

  for ($frame = 0; $frame -lt $action.Frames; $frame++) {
    $originX = $frame * $frameSize
    $bob = if (($frame % 2) -eq 0) { 0 } else { -3 }
    $arm = if (($frame % 2) -eq 0) { 0 } else { 5 }
    $blink = (($frame % 4) -eq 3)

    Fill-Rect $graphics (New-Color 0 0 0 80) ($originX + 39) 113 50 7
    Fill-Rect $graphics (New-Color 39 42 54) ($originX + 42) (38 + $bob) 44 44
    Fill-Rect $graphics (New-Color 244 188 124) ($originX + 46) (42 + $bob) 36 34
    Fill-Rect $graphics (New-Color 42 31 25) ($originX + 46) (38 + $bob) 36 10
    Fill-Rect $graphics (New-Color 42 31 25) ($originX + 42) (49 + $bob) 8 20
    Fill-Rect $graphics (New-Color 42 31 25) ($originX + 78) (49 + $bob) 8 20

    if ($blink) {
      Fill-Rect $graphics (New-Color 31 32 38) ($originX + 55) (57 + $bob) 8 2
      Fill-Rect $graphics (New-Color 31 32 38) ($originX + 68) (57 + $bob) 8 2
    } else {
      Fill-Rect $graphics (New-Color 31 32 38) ($originX + 57) (55 + $bob) 5 5
      Fill-Rect $graphics (New-Color 31 32 38) ($originX + 70) (55 + $bob) 5 5
    }

    Fill-Rect $graphics (New-Color 154 74 54) ($originX + 61) (66 + $bob) 15 3
    Fill-Rect $graphics $action.Accent ($originX + 39) (78 + $bob) 50 36
    Fill-Rect $graphics (New-Color 247 247 238) ($originX + 58) (79 + $bob) 12 18
    Fill-Rect $graphics (New-Color 41 47 61) ($originX + 63) (79 + $bob) 5 22
    Fill-Rect $graphics (New-Color 32 35 46) ($originX + 46) (114 + $bob) 16 8
    Fill-Rect $graphics (New-Color 32 35 46) ($originX + 70) (114 + $bob) 16 8

    if ($action.Name -eq "meeting") {
      Fill-Rect $graphics (New-Color 247 247 238) ($originX + 88) (52 + $bob + $arm) 18 24
      Fill-Rect $graphics (New-Color 31 32 38) ($originX + 92) (58 + $bob + $arm) 10 3
    } elseif ($action.Name -eq "progress") {
      Fill-Rect $graphics (New-Color 247 247 238) ($originX + 88) (80 + $bob - $arm) 22 14
      Fill-Rect $graphics (New-Color 31 32 38) ($originX + 91) (84 + $bob - $arm) 14 3
    } elseif ($action.Name -eq "promise") {
      Fill-Rect $graphics (New-Color 255 230 95) ($originX + 88) (42 + $bob - $arm) 18 18
      Fill-Rect $graphics (New-Color 31 32 38) ($originX + 96) (46 + $bob - $arm) 3 9
      Fill-Rect $graphics (New-Color 31 32 38) ($originX + 96) (57 + $bob - $arm) 3 3
    } elseif ($action.Name -eq "offwork") {
      Fill-Rect $graphics (New-Color 117 71 38) ($originX + 88) (82 + $bob + $arm) 20 13
      Fill-Rect $graphics (New-Color 255 214 116) ($originX + 91) (86 + $bob + $arm) 14 3
    } else {
      Fill-Rect $graphics (New-Color 244 188 124) ($originX + 88) (84 + $bob + $arm) 15 9
    }
  }

  $graphics.Dispose()
  $file = Join-Path $assetDir "boss-$($action.Name).png"
  $bitmap.Save($file, [System.Drawing.Imaging.ImageFormat]::Png)
  $bitmap.Dispose()
}
