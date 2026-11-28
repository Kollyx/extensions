; Comments
(line_comment) @comment
(block_comment) @comment

; Top-level Directives & Target Declarations
[
  "import"
  "as"
] @keyword.import

[
  "prelude"
  "sources"
  "paper"
  "extract"
  "anthology"
  "exam"
  "slides"
] @keyword.declaration

; Control Flow
[
  "for"
  "in"
  "if"
  "else"
] @keyword.control

; @formal, @verify, @check_eq, and @variables
(formal_decl "@formal" @attribute name: (identifier) @function)
(verify_decl ["@verify" "@check_eq"] @attribute name: (identifier) @function)
(var_decl name: (at_identifier) @variable.special)
(var_ref) @variable.special

; Target & Block Names
(target_block name: (identifier) @type)
(nested_block kind: (identifier) @keyword name: (identifier)? @label)

; Scientific Providers & Modifiers
(provider_uri
  scheme: (provider_scheme) @namespace
  ":" @punctuation.delimiter
  reference: (uri_reference) @string.special.uri)

(modifier
  "!" @operator
  name: (identifier) @function.builtin)

; CLI Flags (`cli.anonymize`, `cli.solutions`)
(cli_flag
  "cli" @variable.builtin
  "." @punctuation.delimiter
  flag: (identifier) @property)

; Properties & Keys
(kv_pair key: (identifier) @property ":" @punctuation.delimiter)
(kv_pair key: (string_literal) @property ":" @punctuation.delimiter)
(source_entry id: (identifier) @property "=" @operator)

; Built-in Presets & Constants
((identifier) @constant.builtin
  (#match? @constant.builtin "^(ams|arxiv|ieee|abnt|llncs|institutional|pdf|web-paper|lean4|coq|rocq|isabelle)$"))

; Package Imports (`import "pkg:..."`)
(import_stmt
  path: (string_literal) @string.special.path
  (#match? @string.special.path "^\"pkg:"))

; Literals
(string_literal) @string
(raw_tex_block) @string.special
(integer_literal) @number
(boolean_literal) @boolean

; Operators & Punctuation
[
  "="
  "=="
  "!="
  "<"
  ">"
  "+"
  "-"
  "||"
  "&&"
  ".."
  "..="
] @operator

[
  "{"
  "}"
  "["
  "]"
  "("
  ")"
] @punctuation.bracket

[
  ";"
  ","
  "."
  ":"
] @punctuation.delimiter
