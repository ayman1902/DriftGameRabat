$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -eq 5) {
  $env:PSModulePath = "$PSHOME\Modules;" + $env:PSModulePath
}
Set-Location (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
$version = '1.0.4370.26'
$pkg = Join-Path $PWD "output\WebView2.$version"
$expected = '1C0DACAC84B70109B3FD42F90C53A0BA942ABC3A87590D7A4E0CCD86E4A06CF4'
New-Item -Type Directory -Path output -Force | Out-Null
if (!(Test-Path -LiteralPath "$pkg.zip")) {
  Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile "$pkg.zip"
}
if ((Get-FileHash "$pkg.zip").Hash -ne $expected) { throw 'WebView2 SDK checksum mismatch.' }
Expand-Archive -LiteralPath "$pkg.zip" -DestinationPath $pkg -Force
$lib = Join-Path $pkg 'lib\net462'
$core = Join-Path $lib 'Microsoft.Web.WebView2.Core.dll'
$forms = Join-Path $lib 'Microsoft.Web.WebView2.WinForms.dll'
$loader = Join-Path $pkg 'runtimes\win-x64\native\WebView2Loader.dll'
Copy-Item -LiteralPath "$pkg\LICENSE.txt" -Destination 'project\desktop\WebView2-LICENSE.txt'
Copy-Item -LiteralPath "$pkg\NOTICE.txt" -Destination 'project\desktop\WebView2-NOTICE.txt'

Add-Type -AssemblyName System.Drawing
$bmp = [Drawing.Bitmap]::new(64,64)
$g = [Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'
$g.FillEllipse([Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(26,23,49)),0,0,63,63)
$grad = [Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.Point]::new(0,6),[Drawing.Point]::new(0,58),[Drawing.Color]::FromArgb(255,142,56),[Drawing.Color]::FromArgb(255,65,38))
$g.FillEllipse($grad,7,7,50,50)
foreach ($y in 30,38,45,51) {$g.FillRectangle([Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(26,23,49)),5,$y,54,3)}
$ico = [Drawing.Icon]::FromHandle($bmp.GetHicon())
$stream = [IO.File]::Create((Join-Path $PWD 'output\drift.ico'))
$ico.Save($stream)
$stream.Close()
$ico.Dispose()
$g.Dispose()
$bmp.Dispose()

$compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$gameVersion = (Get-Content -LiteralPath package.json -Raw | ConvertFrom-Json).version
if ($gameVersion -notmatch '^\d+\.\d+\.\d+$') { throw 'Expected a stable game version.' }
@"
[assembly: System.Reflection.AssemblyVersion("$gameVersion.0")]
[assembly: System.Reflection.AssemblyInformationalVersion("$gameVersion")]
"@ | Set-Content -LiteralPath output\Version.cs -Encoding ascii
& $compiler /nologo /optimize+ /target:winexe /platform:x64 "/out:Rabat Rush.exe" /win32icon:output\drift.ico /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$core" "/reference:$forms" "/resource:$core,Core" "/resource:$forms,Forms" "/resource:$loader,Loader" "/resource:project\Rabat Rush.html,Game" /resource:project\desktop\WebView2-LICENSE.txt,WebView2License /resource:project\desktop\WebView2-NOTICE.txt,WebView2Notice project\desktop\Drift.cs output\Version.cs
if ($LASTEXITCODE -ne 0) { throw 'Rabat Rush.exe compilation failed' }
Get-Item "Rabat Rush.exe" | Select-Object Name, Length

# The installer carries the finished game inside it.
& $compiler /nologo /optimize+ /target:winexe /platform:x64 "/out:output\Setup.exe" /win32icon:output\drift.ico /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/resource:Rabat Rush.exe,Game" project\desktop\Setup.cs output\Version.cs
if ($LASTEXITCODE -ne 0) { throw 'Setup.exe compilation failed' }
