param([Parameter(Mandatory)][string]$GameFile)
$ErrorActionPreference = 'Stop'
$game = Get-Item -LiteralPath $GameFile
$desktop = [Environment]::GetFolderPath('DesktopDirectory')
$name = 'Rabat Rush V' + $game.VersionInfo.ProductMajorPart
if ($game.VersionInfo.ProductMinorPart -gt 0) { $name += '.' + $game.VersionInfo.ProductMinorPart }
$path = Join-Path $desktop "$name.lnk"
$shell = New-Object -ComObject WScript.Shell
$link = $shell.CreateShortcut($path)
$link.TargetPath = $game.FullName
$link.WorkingDirectory = $game.DirectoryName
$link.Arguments = ''
$link.Description = "Play $name"
$link.IconLocation = "$($game.FullName),0"
$link.Save()
Write-Host "Desktop shortcut saved to $path"
