; Inject LaTeX syntax highlighting inside ```tex ... ``` blocks
((raw_tex_block
  content: (raw_tex_content) @injection.content)
  (#set! injection.language "latex"))

; Template bodies: the text between `{{placeholders}}`, parsed as one LaTeX document per template
((template_body
  (template_text) @injection.content)
  (#set! injection.language "latex")
  (#set! injection.combined))
