local M = {}

local function get_plugin_root()
  local source = debug.getinfo(1, "S").source:sub(2)
  -- .../neovim/lua/kollyx/init.lua -> .../neovim
  return vim.fn.fnamemodify(source, ":h:h:h")
end

--- Resolve the Kollyx LSP command: prefers `kollyx lsp` if installed,
--- otherwise falls back to the bundled Node.js `kollyx-lsp.js`.
function M.resolve_cmd(opts)
  opts = opts or {}
  if opts.cmd then
    return opts.cmd
  end

  if vim.fn.executable("kollyx") == 1 then
    return { "kollyx", "lsp" }
  end

  local plugin_root = get_plugin_root()
  local bundled = vim.fn.fnamemodify(plugin_root .. "/../vscode/server/kollyx-lsp.js", ":p")
  if vim.fn.filereadable(bundled) == 1 and vim.fn.executable("node") == 1 then
    return { "node", bundled, "--stdio" }
  end

  return { "kollyx", "lsp" }
end

function M.setup(opts)
  opts = opts or {}

  vim.filetype.add({
    extension = {
      klx = "kollyx",
    },
  })

  local cmd = M.resolve_cmd(opts)

  vim.api.nvim_create_autocmd("FileType", {
    pattern = "kollyx",
    group = vim.api.nvim_create_augroup("KollyxLsp", { clear = true }),
    callback = function(args)
      local root_markers = { "kollyx.klx", ".git" }
      local root_dir = vim.fs.dirname(
        vim.fs.find(root_markers, { upward = true, path = vim.api.nvim_buf_get_name(args.buf) })[1]
          or vim.api.nvim_buf_get_name(args.buf)
      )

      vim.lsp.start({
        name = "kollyx",
        cmd = cmd,
        root_dir = root_dir,
        on_attach = opts.on_attach,
        capabilities = opts.capabilities,
      })
    end,
  })
end

--- Helper for users who prefer nvim-lspconfig
function M.lspconfig(opts)
  local configs = require("lspconfig.configs")
  if not configs.kollyx then
    configs.kollyx = {
      default_config = {
        cmd = M.resolve_cmd(opts),
        filetypes = { "kollyx" },
        root_dir = require("lspconfig.util").root_pattern("kollyx.klx", ".git"),
        single_file_support = true,
      },
    }
  end
  require("lspconfig").kollyx.setup(opts or {})
end

return M
