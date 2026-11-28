# Kollyx (`.klx`) for Neovim — Academic Build, Theorem Analyzer & Formal Verification

Official Neovim (`>= 0.8`) filetype detection, syntax highlighting, and Language Server (`kollyx lsp`) integration for **Kollyx (`.klx`)**, a declarative academic build system, static theorem DAG analyzer, compile-time symbolic CAS (`@verify`), multi-prover formal verification bridge (`@formal` for **Lean 4**, **Coq/Rocq**, and **Isabelle/HOL**), and native 2D LaTeX-to-PDF/HTML typesetting engine.

---

## 📦 Installation (`lazy.nvim`)

```lua
{
  "kollyx/extensions",
  -- or local path: dir = "d:/Projetos/Others/extensions/neovim",
  ft = { "kollyx" },
  config = function()
    require("kollyx").setup()
  end,
}
```

If you use this repository locally, add `neovim/` to `rtp`:

```lua
vim.opt.rtp:append("d:/Projetos/Others/extensions/neovim")
require("kollyx").setup()
```

`require("kollyx").setup()` automatically uses `kollyx lsp` when the `kollyx` CLI is in `PATH`, and falls back to the bundled Node.js server (`../vscode/server/kollyx-lsp.js`) if `kollyx` is not installed yet.

### Using with `nvim-lspconfig`

```lua
require("kollyx").lspconfig({
  on_attach = function(client, bufnr)
    vim.keymap.set("n", "K", vim.lsp.buf.hover, { buffer = bufnr })
  end,
})
```

---

## ✨ Features

- **Full `.klx` Syntax Highlighting**:
  - **Targets & Directives**: `import`, `as`, `prelude`, `sources`, `paper`, `extract`, `anthology`, `slides`, `exam`
  - **Formal Proof & Symbolic CAS Blocks**: `@formal`, `@verify`, `@check_eq`, `@variable`
  - **Nested Blocks**: `variant`, `glossary`, `web`, `bindings`, `identity`, `series`, `matrix`, `units`, `siunitx`
  - **Package Imports & Formal Verification**: `import "pkg:..."`, theorem labels (`thm:`, `lem:`, `prop:`, `cor:`, `def:`, `eq:`), and statuses (`verified`, `axiom-dependent`, `sorry`, `Admitted`)
  - **Scientific Providers & Modifiers**: `arxiv:`, `doi:`, `isbn:`, `hal:`, `oeis:` with `!retry(n)`, `!sha256("...")`, `!blake3("...")`, `!bib("...")`, and `!pin`
  - **Control Flow & CLI Flags**: `for`, `in`, `if`, `else`, ranges (`1..=4`), `cli.anonymize`, `cli.solutions`, `cli.locked`
  - **Unified Line & Nested Block Comments**: `// ...`, `# ...`, `% ...`, nested `/* ... /* ... */ ... */`, and `<!-- ... -->`
- **Language Server (`kollyx lsp`)**:
  - **Macro Autocomplete**: Completes LaTeX macros from `import "pkg:..."`, local imports, and `prelude` blocks.
  - **Real-time Diagnostics**: Instant feedback on syntax, delimiters, imports, cross-references, `@formal` bindings, and `@verify` CAS checks.
  - **Theorem & CAS Hover**: Rich Markdown hover cards for `@formal` theorem bindings, `@verify` CAS checks, imported macros, and `arxiv:`/`doi:`/`oeis:` references.

---

## 📄 Example `kollyx.klx`

```klx
import "pkg:algebra" as alg;
import "./shared/macros.klx" as shared;

@project_year = 2026;
@authors = ["C. Almeida", "E. Noether"];
@journals = [ams, arxiv, ieee, abnt];

prelude global ```tex
\newcommand{\Spec}{\operatorname{Spec}} % Prime spectrum of a commutative ring
\DeclarePairedDelimiter{\norm}{\lVert}{\rVert} % Non-Archimedean Banach norm
```

@formal lean_proofs {
    prover: "lean4";
    toolchain: "leanprover/lean4:v4.14.0";
    repo: "https://github.com/leanprover-community/mathlib4";
    rev: "main";
    bindings: {
        "thm:etale-descent": {
            decl: "AdicCohomology.Etale.Descent.etale_descent_iso";
            prover: "lean4";
            status: "verified";
        };
    };
}

@verify symbolic_checks {
    identity catalan_recurrence {
        lhs: "(n + 2) * C(n + 1)";
        rhs: "(4 * n + 2) * C(n)";
        vars: ["n"];
        domain: 0..=8;
    }
    series catalan_oeis {
        formula: "binomial(2 * n, n) / (n + 1)";
        var: "n";
        oeis: oeis:A000108;
        terms: 10;
    }
}

sources refs {
    scholze12 = arxiv:1111.4914v1 || "https://arxiv.org/abs/1111.4914v1"
                !retry(3)
                !blake3("af1349b9f5f9a1a6a0404dea36dcc9499bcb25c9adc112b7cc9a93cae41f3262")
                !pin
                !bib("generated/refs.bib");
}

paper main_manuscript {
    title: "Adic Descent and Formal Cohomology";
    authors: @authors;
    inputs: ["src/01_intro.tex", "src/02_descent.md", "src/03_applications.tex"];
    prelude: [global, shared.comm_alg];
    bibliography: refs;
    formal: lean_proofs;
    outputs: [pdf, web-paper];
}
```

---

## 🛠️ Kollyx CLI Quick Reference

| Command | Description |
| :--- | :--- |
| `kollyx init <template>` | Scaffold a project (`paper`, `thesis`, `exam`, `slides`) with `--journal ams\|abnt` |
| `kollyx build` | Compile `.klx` targets to native PDF, LaTeX, Beamer 16:9 slides, OMR exams, and HTML |
| `kollyx watch --serve` | Watch `.klx`, `.tex`, and `.md` for sub-15ms incremental rebuilds with SSE Hot-Reload |
| `kollyx bundle --arxiv` | Package a flattened, comment-stripped, static-`.bbl` `.tar.gz` for ArXiv upload |
| `kollyx fmt` | Canonically format `.klx` specs, align `.tex` `align`/`tabular` columns, and sort `.bib` |
| `kollyx lint --fix` | Run academic, mathematical rigor, and LaTeX typography linter with auto-fix |
| `kollyx check` | Verify citations, references, notation conflicts, `@verify` CAS, and `@formal` proofs |
| `kollyx graph` | Export the static theorem dependency DAG in Mermaid, Graphviz DOT, or JSON |
| `kollyx lsp` | Start the Language Server for `import "pkg:..."` macro autocomplete, diagnostics, and hover |
