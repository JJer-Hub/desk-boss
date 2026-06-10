$ErrorActionPreference = "Stop"

$sourcePath = Join-Path (Get-Location) "dongzuo.png"
$assetDir = Join-Path (Get-Location) "public\assets\pet"
New-Item -ItemType Directory -Force -Path $assetDir | Out-Null

Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $sourcePath)) {
  throw "Missing dongzuo.png at $sourcePath"
}

$source = [System.Drawing.Bitmap]::FromFile($sourcePath)
$columns = 4
$rows = 4
$frameSize = 314

$rowActions = @(
  @{ Row = 0; Name = "idle" },
  @{ Row = 1; Name = "meeting" },
  @{ Row = 2; Name = "promise" },
  @{ Row = 3; Name = "progress" }
)

function Test-IsCheckerPixel {
  param([System.Drawing.Color] $Color)

  $maxDelta = [Math]::Max([Math]::Abs($Color.R - $Color.G), [Math]::Abs($Color.G - $Color.B))
  $maxDelta = [Math]::Max($maxDelta, [Math]::Abs($Color.R - $Color.B))
  return $Color.R -ge 200 -and $Color.G -ge 200 -and $Color.B -ge 200 -and $maxDelta -le 14
}

function Clear-CheckerBackground {
  param([System.Drawing.Bitmap] $Bitmap)

  $width = $Bitmap.Width
  $height = $Bitmap.Height
  $visited = New-Object 'bool[,]' $width, $height
  $queue = New-Object System.Collections.Generic.Queue[System.Drawing.Point]

  for ($x = 0; $x -lt $width; $x++) {
    $queue.Enqueue([System.Drawing.Point]::new($x, 0))
    $queue.Enqueue([System.Drawing.Point]::new($x, $height - 1))
  }

  for ($y = 0; $y -lt $height; $y++) {
    $queue.Enqueue([System.Drawing.Point]::new(0, $y))
    $queue.Enqueue([System.Drawing.Point]::new($width - 1, $y))
  }

  while ($queue.Count -gt 0) {
    $point = $queue.Dequeue()
    $x = $point.X
    $y = $point.Y

    if ($x -lt 0 -or $x -ge $width -or $y -lt 0 -or $y -ge $height -or $visited[$x, $y]) {
      continue
    }

    $visited[$x, $y] = $true
    $pixel = $Bitmap.GetPixel($x, $y)

    if (-not (Test-IsCheckerPixel $pixel)) {
      continue
    }

    $Bitmap.SetPixel($x, $y, [System.Drawing.Color]::Transparent)
    $queue.Enqueue([System.Drawing.Point]::new($x + 1, $y))
    $queue.Enqueue([System.Drawing.Point]::new($x - 1, $y))
    $queue.Enqueue([System.Drawing.Point]::new($x, $y + 1))
    $queue.Enqueue([System.Drawing.Point]::new($x, $y - 1))
  }
}

function Clear-TopArtifactBand {
  param(
    [System.Drawing.Bitmap] $Bitmap,
    [int] $Rows = 8
  )

  $height = [Math]::Min($Rows, $Bitmap.Height)

  for ($x = 0; $x -lt $Bitmap.Width; $x++) {
    for ($y = 0; $y -lt $height; $y++) {
      $Bitmap.SetPixel($x, $y, [System.Drawing.Color]::Transparent)
    }
  }
}

foreach ($action in $rowActions) {
  $sprite = New-Object System.Drawing.Bitmap ($frameSize * $columns), $frameSize, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($sprite)
  $graphics.Clear([System.Drawing.Color]::Transparent)
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half

  for ($column = 0; $column -lt $columns; $column++) {
    $sourceX = [Math]::Round($column * $source.Width / $columns)
    $nextX = [Math]::Round(($column + 1) * $source.Width / $columns)
    $sourceY = [Math]::Round($action.Row * $source.Height / $rows)
    $nextY = [Math]::Round(($action.Row + 1) * $source.Height / $rows)
    $sourceRect = [System.Drawing.Rectangle]::new($sourceX, $sourceY, $nextX - $sourceX, $nextY - $sourceY)
    $targetRect = [System.Drawing.Rectangle]::new($column * $frameSize, 0, $frameSize, $frameSize)

    $frame = New-Object System.Drawing.Bitmap $frameSize, $frameSize, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $frameGraphics = [System.Drawing.Graphics]::FromImage($frame)
    $frameGraphics.Clear([System.Drawing.Color]::Transparent)
    $frameGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $frameGraphics.DrawImage($source, ([System.Drawing.Rectangle]::new(0, 0, $frameSize, $frameSize)), $sourceRect, [System.Drawing.GraphicsUnit]::Pixel)
    $frameGraphics.Dispose()

    Clear-CheckerBackground $frame
    Clear-TopArtifactBand $frame
    $graphics.DrawImage($frame, $targetRect)
    $frame.Dispose()
  }

  $graphics.Dispose()
  $output = Join-Path $assetDir "boss-$($action.Name).png"
  $sprite.Save($output, [System.Drawing.Imaging.ImageFormat]::Png)
  $sprite.Dispose()
}

$offwork = Join-Path $assetDir "boss-offwork.png"
$sourceSprite = [System.Drawing.Bitmap]::FromFile((Join-Path $assetDir "boss-idle.png"))
$offworkSprite = New-Object System.Drawing.Bitmap ($frameSize * $columns), $frameSize, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$offworkGraphics = [System.Drawing.Graphics]::FromImage($offworkSprite)
$offworkGraphics.Clear([System.Drawing.Color]::Transparent)

for ($column = 0; $column -lt $columns; $column++) {
  $sourceColumn = $columns - $column - 1
  $sourceRect = [System.Drawing.Rectangle]::new($sourceColumn * $frameSize, 0, $frameSize, $frameSize)
  $targetRect = [System.Drawing.Rectangle]::new($column * $frameSize, 0, $frameSize, $frameSize)
  $offworkGraphics.DrawImage($sourceSprite, $targetRect, $sourceRect, [System.Drawing.GraphicsUnit]::Pixel)
}

$offworkGraphics.Dispose()
$offworkSprite.Save($offwork, [System.Drawing.Imaging.ImageFormat]::Png)
$offworkSprite.Dispose()
$sourceSprite.Dispose()

$source.Dispose()
