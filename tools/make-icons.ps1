Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\icons'
function Make-Icon([int]$size, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $s = $size / 512.0
  $rect = New-Object System.Drawing.RectangleF 0, 0, $size, $size
  $c1 = [System.Drawing.Color]::FromArgb(20, 184, 166)
  $c2 = [System.Drawing.Color]::FromArgb(15, 118, 110)
  $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush $rect, $c1, $c2, 45.0
  $g.FillRectangle($brush, $rect)
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([single](34 * $s))
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
  $g.DrawArc($pen, [single](106 * $s), [single](106 * $s), [single](300 * $s), [single](300 * $s), -50, 302)
  $pen2 = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([single](38 * $s))
  $pen2.StartCap = 'Round'; $pen2.EndCap = 'Round'; $pen2.LineJoin = 'Round'
  $pts = [System.Drawing.PointF[]]@(
    (New-Object System.Drawing.PointF ([single](190 * $s)), ([single](262 * $s))),
    (New-Object System.Drawing.PointF ([single](236 * $s)), ([single](308 * $s))),
    (New-Object System.Drawing.PointF ([single](324 * $s)), ([single](210 * $s)))
  )
  $g.DrawLines($pen2, $pts)
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}
Make-Icon 192 (Join-Path $out 'icon-192.png')
Make-Icon 512 (Join-Path $out 'icon-512.png')
Write-Output 'icons done'
