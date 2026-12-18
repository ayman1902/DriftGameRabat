param([string]$GameFile = 'Rabat Rush.exe')
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$version = (Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
$exe = Get-Item -LiteralPath (Join-Path $root $GameFile)
if ($exe.VersionInfo.ProductVersion -ne $version) { throw 'Rebuild the Windows game before packaging.' }
$html = Get-Content -LiteralPath (Join-Path $root 'project/Rabat Rush.html') -Raw -Encoding UTF8
if (!$html.Contains("v$version</div>")) { throw 'Rebuild the HTML game before packaging.' }
$name = "Rabat-Rush-v$version-Windows-x64"
$output = Join-Path $root 'output'
New-Item -ItemType Directory -Path $output -Force | Out-Null
$zip = Join-Path $output "$name.zip"
$temp = Join-Path $output ([IO.Path]::GetRandomFileName())
$files = @(
    $GameFile, 'README.md', 'PLAYER_GUIDE.md', 'project/Rabat Rush.html',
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
            $target = if ($file -eq 'node_modules/three/LICENSE') { 'project/desktop/Three-LICENSE.txt' } elseif ($file -eq $GameFile) { 'Rabat Rush.exe' } else { $file }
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
# The installer is released beside the ZIP.
$setup = Join-Path $output "Rabat-Rush-v$version-Setup.exe"
Copy-Item -LiteralPath (Join-Path $output 'Setup.exe') -Destination $setup -Force
if ((Get-Item -LiteralPath $setup).VersionInfo.ProductVersion -ne $version) { throw 'Rebuild the installer before packaging.' }
$setupDigest = (Get-FileHash -LiteralPath $setup -Algorithm SHA256).Hash.ToLowerInvariant()
"$setupDigest  Rabat-Rush-v$version-Setup.exe" | Set-Content -LiteralPath "$setup.sha256" -Encoding ascii

$digest = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
"$digest  $name.zip" | Set-Content -LiteralPath "$zip.sha256" -Encoding ascii
Write-Output "$digest  $name.zip"
