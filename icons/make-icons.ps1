# Рисует иконки приложения. Запуск: powershell -ExecutionPolicy Bypass -File icons\make-icons.ps1
Add-Type -AssemblyName System.Drawing

$here = $PSScriptRoot
$top = [System.Drawing.Color]::FromArgb(255, 61, 186, 133)
$bottom = [System.Drawing.Color]::FromArgb(255, 15, 107, 74)

function New-RoundedPath([double]$x, [double]$y, [double]$w, [double]$h, [double]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc([float]$x, [float]$y, [float]$d, [float]$d, 180, 90)
  $path.AddArc([float]($x + $w - $d), [float]$y, [float]$d, [float]$d, 270, 90)
  $path.AddArc([float]($x + $w - $d), [float]($y + $h - $d), [float]$d, [float]$d, 0, 90)
  $path.AddArc([float]$x, [float]($y + $h - $d), [float]$d, [float]$d, 90, 90)
  $path.CloseFigure()
  return $path
}

function New-Base([bool]$bleed, [double]$content) {
  $bmp = New-Object System.Drawing.Bitmap 1024, 1024
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear([System.Drawing.Color]::Transparent)

  $full = New-Object System.Drawing.RectangleF 0, 0, 1024, 1024
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $full, $top, $bottom, 55.0

  if ($bleed) {
    $g.FillRectangle($brush, $full)
  } else {
    $path = New-RoundedPath 0 0 1024 1024 232
    $g.FillPath($brush, $path)
  }

  $g.TranslateTransform(512, 512)
  $g.ScaleTransform([float]$content, [float]$content)
  $g.TranslateTransform(-512, -512)

  # белый круг
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 52
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $g.DrawEllipse($pen, 250, 250, 524, 524)

  # галочка
  $check = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), 84
  $check.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $check.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $check.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
  $g.DrawLines($check, @(
    (New-Object System.Drawing.Point 372, 512),
    (New-Object System.Drawing.Point 470, 614),
    (New-Object System.Drawing.Point 664, 414)
  ))

  $g.Dispose()
  return $bmp
}

function Save-Resized($source, [int]$size, [string]$file) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.DrawImage($source, 0, 0, $size, $size)
  $bmp.Save((Join-Path $here $file), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
  Write-Output "  $file ($size x $size)"
}

$rounded = New-Base $false 1.16
$bleed = New-Base $true 1.0

Write-Output 'Icons:'
$rounded.Save((Join-Path $here 'icon-1024.png'), [System.Drawing.Imaging.ImageFormat]::Png)
Write-Output '  icon-1024.png (1024 x 1024)'
Save-Resized $rounded 512 'icon-512.png'
Save-Resized $rounded 192 'icon-192.png'
Save-Resized $rounded 32 'favicon-32.png'
Save-Resized $bleed 512 'icon-maskable-512.png'
Save-Resized $bleed 180 'apple-touch-icon.png'

$rounded.Dispose()
$bleed.Dispose()
Write-Output 'Done.'
