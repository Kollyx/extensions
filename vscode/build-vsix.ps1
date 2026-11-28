<#
.SYNOPSIS
    Packages `editors/vscode` into a standard `.vsix` file (`kollyx-lang-0.1.0.vsix`) with POSIX forward-slash ZIP paths.
#>
$ErrorActionPreference = "Stop"
$VscodeDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$StageDir  = Join-Path $VscodeDir ".vsix_stage"
$ExtDir    = Join-Path $StageDir "extension"
$OutVsix   = Join-Path $VscodeDir "kollyx-lang-0.1.0.vsix"

if (Test-Path $StageDir) { Remove-Item -Recurse -Force $StageDir }
if (Test-Path $OutVsix)  { Remove-Item -Force $OutVsix }

New-Item -ItemType Directory -Force -Path $ExtDir | Out-Null

# Ensure kollyx-logo.png is extracted from the user's kollyx.svg if kollyx.svg contains an embedded base64 PNG
$SvgPath  = Join-Path $VscodeDir "icons\kollyx.svg"
$LogoPath = Join-Path $VscodeDir "icons\kollyx-logo.png"
if (Test-Path $SvgPath) {
    $SvgContent = Get-Content -Raw -Path $SvgPath
    if ($SvgContent -match 'data:image/png;base64,([A-Za-z0-9+/=]+)') {
        $PngBytes = [Convert]::FromBase64String($Matches[1])
        [System.IO.File]::WriteAllBytes($LogoPath, $PngBytes)
    }
}

# Copy extension payload into extension/
foreach ($item in @("package.json", "extension.js", "README.md", "LICENSE", "language-configuration.json", "syntaxes", "snippets", "icons", "server")) {
    Copy-Item -Recurse -Force (Join-Path $VscodeDir $item) (Join-Path $ExtDir $item)
}

# Write [Content_Types].xml
$ContentTypes = @'
<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension=".json" ContentType="application/json"/>
  <Default Extension=".js" ContentType="application/javascript"/>
  <Default Extension=".md" ContentType="text/markdown"/>
  <Default Extension=".svg" ContentType="image/svg+xml"/>
  <Default Extension=".png" ContentType="image/png"/>
  <Default Extension=".code-snippets" ContentType="application/json"/>
  <Default Extension=".vsixmanifest" ContentType="text/xml"/>
  <PartName Name="/extension/LICENSE" ContentType="text/plain"/>
</Types>
'@
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $StageDir "[Content_Types].xml"), $ContentTypes, $Utf8NoBom)

# Write extension.vsixmanifest
$Manifest = @'
<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="kollyx-lang" Version="0.1.0" Publisher="kollyx" />
    <DisplayName>Kollyx (.klx) — Academic Build &amp; Formal Verification</DisplayName>
    <Description xml:space="preserve">Syntax highlighting, embedded LaTeX injection, bracket matching, custom file icons, and snippets for Kollyx (.klx) declarative academic pipelines.</Description>
    <Tags>kollyx,klx,latex,lean4,coq,isabelle,math</Tags>
    <Categories>Programming Languages,Snippets</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Icon>extension/icons/kollyx-logo.png</Icon>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="^1.75.0" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui,workspace" />
      <Property Id="Microsoft.VisualStudio.Services.Links.Source" Value="https://github.com/kollyx-lang/kollyx" />
    </Properties>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code"/>
  </Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/icons/kollyx-logo.png" Addressable="true" />
  </Assets>
</PackageManifest>
'@
[System.IO.File]::WriteAllText((Join-Path $StageDir "extension.vsixmanifest"), $Manifest, $Utf8NoBom)

# Build VSIX ZIP archive with normalized forward-slash `/` entry paths (required by VS Code's yauzl VSIX reader!)
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$FileStream = New-Object System.IO.FileStream($OutVsix, [System.IO.FileMode]::Create)
$ZipArchive = New-Object System.IO.Compression.ZipArchive($FileStream, [System.IO.Compression.ZipArchiveMode]::Create, $false)

try {
    $StageFull = (Resolve-Path $StageDir).Path
    Get-ChildItem -Path $StageFull -Recurse -File | ForEach-Object {
        $RelPath = $_.FullName.Substring($StageFull.Length).TrimStart('\', '/').Replace('\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $ZipArchive,
            $_.FullName,
            $RelPath,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }
} finally {
    $ZipArchive.Dispose()
    $FileStream.Dispose()
}

Remove-Item -Recurse -Force $StageDir
Write-Host "✓ Generated VSIX package with POSIX paths and README.md: $OutVsix" -ForegroundColor Green
