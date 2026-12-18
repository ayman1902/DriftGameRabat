# Build the Windows icon from the two slanted R outlines used by rush-v3.svg.
Add-Type -AssemblyName System.Drawing
$iconPath=Join-Path $PSScriptRoot '../../project/desktop/icon.ico'
$pages=foreach($size in 16,32,48,64,128,256){
  $bmp=New-Object System.Drawing.Bitmap $size,$size
  $g=[Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode='AntiAlias'
  $g.ScaleTransform($size/256,$size/256)
  $g.Clear([Drawing.ColorTranslator]::FromHtml('#101217'))
  foreach($dx in 0,109){
    $brush=[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($(if($dx){'#ff493e'}else{'#fff8eb'})))
    foreach($line in '0,0 91,0 104,13 104,43 91,55 107,78 72,78 56,56 32,56 32,78 0,78 0,40 71,40 75,36 75,23 71,19 0,19','0,24 54,24 42,35 0,35'){
     $pts=foreach($pair in $line.Split(' ')){
       $x,$y=$pair.Split(',')
       [Drawing.PointF]::new(30+$dx+[float]$x-.268*[float]$y,89+[float]$y)
     }
     $g.FillPolygon($brush,[Drawing.PointF[]]$pts)
    }
    $brush.Dispose()
  }
  $ms=[IO.MemoryStream]::new()
  $bmp.Save($ms,[Drawing.Imaging.ImageFormat]::Png)
  [pscustomobject]@{Size=$size;Bytes=$ms.ToArray()}
  $g.Dispose();$ms.Dispose();$bmp.Dispose()
}
$ico=[IO.BinaryWriter]::new([IO.File]::Create($iconPath))
try{
  $ico.Write([uint16]0);$ico.Write([uint16]1);$ico.Write([uint16]$pages.Count)
  $offset=6+16*$pages.Count
  foreach($page in $pages){
    $ico.Write([byte]($page.Size%256));$ico.Write([byte]($page.Size%256));$ico.Write([uint16]0)
    $ico.Write([uint16]1);$ico.Write([uint16]32);$ico.Write([uint32]$page.Bytes.Length);$ico.Write([uint32]$offset)
    $offset+=$page.Bytes.Length
  }
  foreach($page in $pages){$ico.Write($page.Bytes)}
}finally{$ico.Dispose()}
