$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$version = (Get-Content -LiteralPath package.json -Raw | ConvertFrom-Json).version
$name = "Drift-Agdal-v$version-Windows-x64"
$root = Join-Path $PWD 'output'
$stage = Join-Path $root $name
$zip = Join-Path $root "$name.zip"
New-Item -ItemType Directory -Path $stage -Force | Out-Null
foreach ($file in @('Drift Rabat.exe','Drift Rabat.html','README.md','desktop/WebView2-LICENSE.txt','desktop/WebView2-NOTICE.txt','src/rabat.json','node_modules/three/LICENSE')){
    $target = if ($file -eq 'node_modules/three/LICENSE') { 'desktop/Three-LICENSE.txt' } else { $file }
    $path = Join-Path $stage $target
    New-Item -ItemType Directory -Path (Split-Path -Parent $path) -Force | Out-Null
    Copy-Item -LiteralPath $file -Destination $path -Force
}
Compress-Archive -LiteralPath $stage -DestinationPath $zip -Force
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::OpenRead($zip)
try {
    foreach ($file in @('Drift Rabat.exe','Drift Rabat.html')) {
        $entry = $archive.Entries | Where-Object { $_.Name -eq $file }
        if (!$entry) { throw "Missing $file" }
        $stream = $entry.Open()
        try {
            $packed = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
            if ($packed -ne (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash) { throw "Checksum mismatch on $file" }
        } finally { $stream.Dispose() }
    }
} finally { $archive.Dispose() }
Get-FileHash -LiteralPath $zip -Algorithm SHA256 | Format-List
