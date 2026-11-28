# Kollyx (`.klx`) Editor Extensions & Language Server

Official syntax highlighting, Language Server (`kollyx lsp`), embedded LaTeX (`prelude`) injection, bracket matching, and code snippets for **VS Code** (and **Antigravity / Cursor / Windsurf**), **Neovim**, **Zed**, and **JetBrains IDEs** (**RustRover / IntelliJ IDEA / CLion**).

### Language Server (`kollyx lsp`) Features
- **Macro Autocomplete**: Completes LaTeX macros from `import "pkg:..."` (e.g. `pkg:algebra`, `pkg:analysis`, `pkg:topology`, `pkg:category`, `pkg:number-theory`, `pkg:logic`, `pkg:prob`, `pkg:ams`, `pkg:abnt`, `pkg:ieee`), local `import "./..."` files, and `prelude` blocks.
- **Real-time Diagnostics**: Checks delimiter/block balance, missing semicolons, unresolved imports, undefined `prelude`/`sources`/`@formal` references, and `@formal` / `@verify` CAS rules.
- **Theorem & CAS Hover**: Hover over `@formal` theorem bindings, `@verify` / `@check_eq` CAS checks (`identity`, `series` with live preview), macros, and scientific provider URIs (`arxiv:`, `doi:`, `oeis:`).

### Kollyx (`.klx`) Language Features
- **Declarative Build Targets**: `paper`, `extract`, `anthology`, `slides` (Beamer 16:9), and `exam` (deterministic variants with OMR sheet & answer key).
- **Package Imports & Embedded LaTeX Preludes**: `import "pkg:..."`, `import "./..." as alias`, and `prelude` blocks with embedded ```` ```tex ... ``` ```` highlighting.
- **Multi-Prover Formal Verification (`@formal`)**: Bindings for **Lean 4** (`lean4`), **Coq/Rocq** (`coq`, `rocq`), and **Isabelle/HOL** (`isabelle`) with theorem labels (`thm:...`, `lem:...`, `prop:...`, `cor:...`, `def:...`, `eq:...`) and verification statuses (`verified`, `axiom-dependent`, `sorry`, `Admitted`).
- **Compile-Time Symbolic CAS (`@verify` / `@check_eq`)**: Algebraic `identity`, `series` (with `oeis:` matching), `matrix`, `units`, and `siunitx` checks.
- **Reproducible Scientific Sources (`sources`)**: `arxiv:`, `doi:`, `isbn:`, `hal:`, `oeis:` URIs with `!retry(n)`, `!sha256("...")`, `!blake3("...")`, `!bib("...")`, and `!pin`.
- **Control Flow & CLI Flags**: `for ... in ...`, `if` / `else`, inclusive ranges (`1..=4`), and `cli.*` flags (`cli.anonymize`, `cli.solutions`, `cli.locked`).

---

## Quick Automatic Install (Windows PowerShell)

Run the installer script from the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

This script automatically installs:
1. The **VS Code / Antigravity / Cursor / Windsurf** extension (`kollyx.kollyx-lang-0.1.0`) with Language Server (`kollyx lsp`) support
2. The **JetBrains** `Kollyx.xml` FileType into all installed JetBrains IDEs (`%APPDATA%\JetBrains\*\filetypes\Kollyx.xml`) and prepares `jetbrains/kollyx.tmbundle`

---

## Setup & Packaging by Editor

### 1. VS Code / Antigravity / Cursor (`vscode/`)
- Install via `.\install.ps1`, or package/install the `.vsix` directly:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\vscode\build-vsix.ps1
  ```
- Includes:
  - **Language Server (`kollyx lsp`)** client (`extension.js`) with automatic fallback to the bundled zero-dependency Node.js server (`server/kollyx-lsp.js`)
  - Full TextMate grammar (`syntaxes/kollyx.tmLanguage.json`) with embedded `text.tex.latex` highlighting inside ```` ```tex ... ``` ```` blocks, `import "pkg:..."` highlighting, theorem labels (`thm:...`, `lem:...`), and formal verification statuses (`verified`, `axiom-dependent`, `sorry`, `Admitted`)
  - Nested block comments (`/* ... /* ... */ ... */`), line comments (`//`, `#`, `%`), scientific provider URIs (`arxiv:`, `doi:`, `isbn:`, `hal:`, `oeis:`), `@formal`, `@verify`, and modifiers (`!retry`, `!sha256`, `!blake3`, `!bib`, `!pin`)
  - Interactive snippets (`paper`, `sources`, `@formal`, `@verify`, `slides`, `exam`)

### 2. Neovim (`neovim/`)
- Filetype detection (`*.klx`), syntax highlighting (`syntax/kollyx.vim`), and built-in `vim.lsp.start` / `nvim-lspconfig` integration (`lua/kollyx/init.lua`) for `kollyx lsp` (with automatic fallback to `vscode/server/kollyx-lsp.js`).
- See [neovim/README.md](neovim/README.md) for `lazy.nvim` and `nvim-lspconfig` setup.

### 3. Zed (`zed/`)
- Open Zed -> Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) -> **`zed: install dev extension`** -> select the `zed/` folder.
- Includes:
  - `extension.toml` & `languages/kollyx/config.toml`
  - Tree-sitter highlight queries (`highlights.scm`, including `import "pkg:..."`), LaTeX language injection (`injections.scm`), bracket matching (`brackets.scm`), and auto-indentation (`indents.scm`)
  - Complete Tree-sitter grammar in `grammars/tree-sitter-kollyx/grammar.js`

### 4. JetBrains — RustRover / IntelliJ IDEA / CLion (`jetbrains/`)
- **Method A (Gradle Plugin `.zip` — Marketplace / Install from Disk)**:
  ```powershell
  cd .\jetbrains
  .\gradlew.bat buildPlugin
  ```
  Generates `jetbrains/build/distributions/kollyx-jetbrains-0.1.0.zip`. Install via **Settings -> Plugins -> ⚙️ -> Install Plugin from Disk...**
- **Method B (Rich TextMate Bundle)**:
  1. Open **Settings (`Ctrl+Alt+S`) -> Editor -> TextMate Bundles**
  2. Click **`+`** and select `jetbrains/kollyx.tmbundle`
  3. Click **Apply**
- **Method C (Native JetBrains FileType XML)**:
  - Copy `jetbrains/Kollyx.xml` to `%APPDATA%\JetBrains\<IDE>\filetypes\Kollyx.xml` and restart the IDE (handled automatically by `.\install.ps1`).
