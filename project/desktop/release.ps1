param(
    [Parameter(Mandatory)]
    [ValidatePattern('^\d+\.\d+\.\d+$')]
    [string]$Version
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))

# Only semantic-release creates commits and tags.
npm.cmd version $Version --no-git-tag-version --ignore-scripts --allow-same-version
if ($LASTEXITCODE -ne 0) { throw 'Could not update package version.' }
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Could not bundle the game.' }
Push-Location project
try {
    node tests/bundle.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Bundle verification failed.' }
} finally { Pop-Location }
& "$PSScriptRoot\build.ps1"
& "$PSScriptRoot\package.ps1"

# Publish only this version, even if other builds are cached under output.
$zip = "output/Rabat-Rush-v$Version-Windows-x64.zip"
# Keep earlier local packages in output. Stage this title in its own folder.
New-Item -ItemType Directory -Path output/release -Force | Out-Null
$setup = "output/Rabat-Rush-v$Version-Setup.exe"
Copy-Item -LiteralPath $zip, "$zip.sha256", $setup, "$setup.sha256" -Destination output/release
