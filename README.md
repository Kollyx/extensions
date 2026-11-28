# Kollyx (`.klx`) Editor Extensions & Language Server

Official syntax highlighting, Language Server (`kollyx lsp`), embedded LaTeX (`prelude`) injection, bracket matching, and code snippets for **VS Code** (and **Antigravity / Cursor / Windsurf**), **Neovim**, **Zed**, and **JetBrains IDEs** (**RustRover / IntelliJ IDEA / CLion**).

### Language Server (`kollyx lsp`) Features
- **Macro Autocomplete**: Completes LaTeX macros from `import "pkg:..."` (e.g. `pkg:algebra`, `pkg:analysis`, `pkg:topology`, `pkg:category`, `pkg:number-theory`, `pkg:logic`, `pkg:prob`), local `import "./..."` files, and `prelude` blocks.
- **Real-time Diagnostics**: Checks delimiter/block balance, missing semicolons, unresolved imports, undefined `prelude`/`sources`/`@formal` references, and `@formal` / `@verify` CAS rules.
- **Theorem & CAS Hover**: Hover over `@formal` theorem bindings, `@verify` / `@check_eq` CAS checks (`identity`, `series` with live preview), macros, and scientific provider URIs (`arxiv:`, `doi:`, `oeis:`).

---

## Quick Automatic Install (Windows PowerShell)

Run the installer script from the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File .\editors\install.ps1
```

This script automatically installs:
1. The **VS Code / Antigravity / Cursor** extension (`kollyx.kollyx-lang-0.1.0`)
2. The **JetBrains** `Kollyx.xml` FileType into all installed JetBrains IDEs (`%APPDATA%\JetBrains\*\filetypes\Kollyx.xml`) and prepares `editors/jetbrains/kollyx.tmbundle`

---

## Manual Setup by Editor

### 1. VS Code / Antigravity / Cursor (`editors/vscode/`)
- Copy `editors/vscode` to `~/.vscode/extensions/kollyx.kollyx-lang-0.1.0` (or press `F5` inside `editors/vscode` to launch an Extension Development Host).
- Includes:
  - Full TextMate grammar (`syntaxes/kollyx.tmLanguage.json`) with embedded `text.tex.latex` highlighting inside ```` ```tex ... ``` ```` blocks
  - Nested block comments (`/* ... /* ... */ ... */`), line comments (`//`, `#`, `%`), scientific provider URIs (`arxiv:`, `doi:`, `isbn:`, `hal:`, `oeis:`), `@formal`, `@verify`, and modifiers (`!retry`, `!sha256`, `!bib`, `!pin`)
  - Interactive snippets (`paper`, `sources`, `@formal`, `@verify`, `slides`, `exam`)

### 2. Zed (`editors/zed/`)
- Open Zed -> Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) -> **`zed: install dev extension`** -> select the `editors/zed` folder.
- Includes:
  - `extension.toml` & `languages/kollyx/config.toml`
  - Tree-sitter highlight queries (`highlights.scm`), LaTeX language injection (`injections.scm`), bracket matching (`brackets.scm`), and auto-indentation (`indents.scm`)
  - Complete Tree-sitter grammar in `grammars/tree-sitter-kollyx/grammar.js`

### 3. JetBrains — RustRover / IntelliJ IDEA / CLion (`editors/jetbrains/`)
- **Method A (Rich TextMate Bundle — Recommended)**:
  1. Open **Settings (`Ctrl+Alt+S`) -> Editor -> TextMate Bundles**
  2. Click **`+`** and select `d:\Projetos\Rust\Kollyx\editors\jetbrains\kollyx.tmbundle`
  3. Click **Apply**
- **Method B (Native JetBrains FileType XML)**:
  - Copy `editors/jetbrains/Kollyx.xml` to `%APPDATA%\JetBrains\<RustRover2024.x>\filetypes\Kollyx.xml` and restart the IDE (handled automatically by `.\editors\install.ps1`).
