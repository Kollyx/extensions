; Later patterns take precedence, so generic rules come first.

; Identifiers
(identifier) @variable

; Built-in Presets & Constants
((identifier) @constant.builtin
  (#match? @constant.builtin "^(ams|arxiv|ieee|abnt|llncs|institutional|pdf|web-paper|lean4|coq|rocq|isabelle)$"))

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

; Literals
(string_literal) @string
(integer_literal) @number
(boolean_literal) @boolean
(provider_uri) @string.special.uri

; Comments
[
  (line_comment)
  (block_comment)
  (html_comment)
] @comment

; Docstrings: `///`, `//!`, `/** */`
((line_comment) @comment.doc
  (#match? @comment.doc "^(///($|[^/])|//!)"))
((block_comment) @comment.doc
  (#match? @comment.doc "^/\\*\\*[^*/]"))

; Directives & Target Declarations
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

[
  "fn"
  "macro"
  "template"
  "package"
  "dependencies"
  "deps"
] @keyword

; Control Flow
[
  "for"
  "in"
  "if"
  "else"
  "return"
] @keyword.control

; @formal, @verify, @check_eq, @package
[
  "@formal"
  "@verify"
  "@check_eq"
  "@package"
  "verify"
  "check_eq"
] @attribute

; Variables
(var_decl name: (at_identifier) @variable.special)
(var_ref (at_identifier) @variable.special)
(var_ref (identifier) @property)

; Declaration Names
(import_stmt alias: (identifier) @namespace)
(prelude_block name: (identifier) @type)
(source_block name: (identifier) @type)
(target_block name: (identifier) @type)
(formal_decl name: (identifier) @function)
(verify_decl name: (identifier) @function)
(package_decl name: (identifier) @type)
(fn_decl name: (identifier) @function)
(macro_decl name: (identifier) @function)
(template_decl name: (identifier) @function)

; Blocks
(nested_block kind: (identifier) @keyword)
(nested_block label: (identifier) @label)

; Member access & calls (`shared.theorem_block(...)`)
(member_expr member: (identifier) @property)
(call_expr function: (identifier) @function)
(call_expr
  function: (member_expr
    object: (identifier) @namespace
    member: (identifier) @function))

; CLI Flags (`cli.anonymize`, `cli.solutions`)
(member_expr
  object: (identifier) @variable.builtin
  (#eq? @variable.builtin "cli"))

; Properties & Keys
(kv_pair key: (identifier) @property)
(kv_pair key: (string_literal) @property)
(named_argument name: (identifier) @property)
(source_entry id: (identifier) @property)

; Parameters & Types
(parameter name: (identifier) @variable.parameter)
(type name: (identifier) @type)
(type
  name: (identifier) @type.builtin
  (#match? @type.builtin "^(string|str|int|bool|tex|label|cite|list|map|any)$"))
(type "?" @operator)

; Source Modifiers
(modifier
  "!" @operator
  name: (identifier) @function.builtin)

; Package Imports (`import "pkg:..."`)
((import_stmt
  path: (string_literal) @string.special.path)
  (#match? @string.special.path "^\"pkg:"))

; Raw TeX & Templates
[
  "```"
  "```tex"
  "```latex"
] @punctuation.special

(placeholder) @punctuation.special
