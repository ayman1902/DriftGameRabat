$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$version = (Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
$name = "Drift-Agdal-v$version-Windows-x64"
$output = Join-Path $root 'output'
New-Item -ItemType Directory -Path $output -Force | Out-Null
$zip = Join-Path $output "$name.zip"
$temp = Join-Path $output ([IO.Path]::GetRandomFileName())
$files = @(
    'Drift Rabat.exe', 'README.md', 'project/Drift Rabat.html',
    'project/desktop/WebView2-LICENSE.txt', 'project/desktop/WebView2-NOTICE.txt',
    'project/src/rabat.json', 'node_modules/three/LICENSE'
)

# Write directly into the archive. Only replace the previous ZIP after verifying every file.
Add-Type -AssemblyName System.IO.Compression.FileSystem
try {
    $expected = @{}
    $archive = [IO.Compression.ZipFile]::Open($temp, 'Create')
    try {
        foreach ($file in $files) {
            $target = if ($file -eq 'node_modules/three/LICENSE') { 'project/desktop/Three-LICENSE.txt' } else { $file }
            $path = Join-Path $root $file
            $expected["$name/$target"] = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $path, "$name/$target") | Out-Null
        }
    } finally { $archive.Dispose() }

    $archive = [IO.Compression.ZipFile]::OpenRead($temp)
    try {
        foreach ($key in $expected.Keys) {
            $entry = $archive.GetEntry($key)
            if (!$entry) { throw "Missing $key" }
            $stream = $entry.Open()
            try {
                $packed = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
                if ($packed -ne $expected[$key]) { throw "Checksum mismatch on $key" }
            } finally { $stream.Dispose() }
        }
    } finally { $archive.Dispose() }

    if ([IO.File]::Exists($zip)) { [IO.File]::Replace($temp, $zip, [NullString]::Value) }
    else { [IO.File]::Move($temp, $zip) }
} finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp }
}
Get-FileHash -LiteralPath $zip -Algorithm SHA256 | Format-List
