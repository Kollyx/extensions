; Inject LaTeX syntax highlighting inside ```tex ... ``` prelude blocks
((raw_tex_block
  content: (raw_tex_content) @injection.content)
  (#set! injection.language "latex"))
