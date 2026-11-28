<#
.SYNOPSIS
    Installs Kollyx (.klx) syntax highlighting for VS Code / Antigravity / Cursor and JetBrains IDEs on Windows.
#>
$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Copy shared TextMate grammar into JetBrains tmbundle
$JbSyntaxDir = Join-Path $ScriptDir "jetbrains\kollyx.tmbundle\Syntaxes"
New-Item -ItemType Directory -Force -Path $JbSyntaxDir | Out-Null
Copy-Item -Force (Join-Path $ScriptDir "vscode\syntaxes\kollyx.tmLanguage.json") (Join-Path $JbSyntaxDir "kollyx.tmLanguage.json")

# 2. Install into VS Code / Antigravity / Cursor / Windsurf extensions directories if present
$EditorRoots = @(
    (Join-Path $env:USERPROFILE ".vscode\extensions"),
    (Join-Path $env:USERPROFILE ".gemini\antigravity\extensions"),
    (Join-Path $env:USERPROFILE ".cursor\extensions"),
    (Join-Path $env:USERPROFILE ".windsurf\extensions")
)

foreach ($Root in $EditorRoots) {
    $ParentDir = Split-Path -Parent $Root
    if (Test-Path $ParentDir) {
        $TargetExt = Join-Path $Root "kollyx.kollyx-lang-0.1.0"
        New-Item -ItemType Directory -Force -Path $TargetExt | Out-Null
        Copy-Item -Recurse -Force (Join-Path $ScriptDir "vscode\*") $TargetExt
        Write-Host "✓ Installed Kollyx (.klx) extension to: $TargetExt" -ForegroundColor Green
    }
}

# 3. Install Kollyx.xml custom filetype into any detected JetBrains IDE config (RustRover, IntelliJ, CLion)
$JetBrainsAppData = Join-Path $env:APPDATA "JetBrains"
if (Test-Path $JetBrainsAppData) {
    Get-ChildItem -Path $JetBrainsAppData -Directory | ForEach-Object {
        $FileTypesDir = Join-Path $_.FullName "filetypes"
        New-Item -ItemType Directory -Force -Path $FileTypesDir | Out-Null
        Copy-Item -Force (Join-Path $ScriptDir "jetbrains\Kollyx.xml") (Join-Path $FileTypesDir "Kollyx.xml")
        Write-Host "✓ Installed JetBrains FileType to: $FileTypesDir\Kollyx.xml" -ForegroundColor Cyan
    }
}

Write-Host "`nDone! Reload your editor window to activate Kollyx (.klx) syntax highlighting." -ForegroundColor Yellow
