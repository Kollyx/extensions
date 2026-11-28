# Kollyx (`.klx`) for Neovim

Filetype detection, syntax highlighting, and Language Server (`kollyx lsp`) integration for Neovim (`>= 0.8`), supporting:

- Autocomplete for LaTeX macros from `import "pkg:..."`, local imports, and `prelude` blocks
- Real-time diagnostics (syntax, delimiters, imports, references, `@formal`, `@verify` CAS)
- Hover cards for `@formal` theorem bindings, `@verify` CAS checks, macros, and scientific provider URIs

## Installation (`lazy.nvim`)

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

If you use this repository locally, point `rtp` to `neovim/`:

```lua
vim.opt.rtp:append("d:/Projetos/Others/extensions/neovim")
require("kollyx").setup()
```

`require("kollyx").setup()` automatically uses `kollyx lsp` when the `kollyx` CLI is in `PATH`, and falls back to the bundled Node.js server (`vscode/server/kollyx-lsp.js`) if `kollyx` is not installed yet.

## Using with `nvim-lspconfig`

```lua
require("kollyx").lspconfig({
  on_attach = function(client, bufnr)
    vim.keymap.set("n", "K", vim.lsp.buf.hover, { buffer = bufnr })
  end,
})
```
