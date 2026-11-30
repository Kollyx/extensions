// Tree-sitter grammar for Kollyx (.klx)
//
// Mirrors the lexer and parser in `klx-syntax`, but is deliberately more permissive: top-level
// statements and block body items share a single `_item` rule, which is all highlighting needs.

const PREC = {
  or: 1,
  and: 2,
  compare: 3,
  range: 4,
  add: 5,
  unary: 6,
};

// Words that are keywords in statement position but may also be used as property or parameter names
const KEY_WORDS = [
  "import",
  "prelude",
  "sources",
  "paper",
  "extract",
  "anthology",
  "exam",
  "slides",
  "fn",
  "macro",
  "template",
  "return",
  "package",
  "dependencies",
  "deps",
  "verify",
  "check_eq",
];

module.exports = grammar({
  name: "kollyx",

  word: ($) => $.identifier,

  // `/* ... */` nests, which needs the external scanner in `src/scanner.c`
  externals: ($) => [$.block_comment],

  extras: ($) => [/\s/, $.line_comment, $.block_comment, $.html_comment],

  rules: {
    source_file: ($) => repeat($._item),

    _item: ($) =>
      choice(
        $.import_stmt,
        $.prelude_block,
        $.var_decl,
        $.formal_decl,
        $.verify_decl,
        $.package_decl,
        $.dependencies_block,
        $.fn_decl,
        $.macro_decl,
        $.template_decl,
        $.return_stmt,
        $.call_stmt,
        $.source_block,
        $.target_block,
        $.for_stmt,
        $.if_stmt,
        $.kv_pair,
        $.nested_block
      ),

    block: ($) => seq("{", repeat($._item), "}"),

    // Comments

    line_comment: (_) => token(choice(seq("//", /.*/), seq("#", /.*/), seq("%", /.*/))),

    html_comment: (_) => token(seq("<!--", /([^-]|-[^-]|--+[^->])*/, /--+>/)),

    // Statements

    import_stmt: ($) =>
      seq("import", field("path", $.string_literal), optional(seq("as", field("alias", $.identifier))), ";"),

    prelude_block: ($) =>
      seq("prelude", optional(field("name", $.identifier)), field("body", $.raw_tex_block)),

    var_decl: ($) => seq(field("name", $.at_identifier), "=", field("value", $._expr), ";"),

    formal_decl: ($) => seq("@formal", field("name", $.identifier), field("body", $.block)),

    verify_decl: ($) =>
      seq(
        choice("@verify", "@check_eq", "verify", "check_eq"),
        optional(field("name", $.identifier)),
        field("body", $.block)
      ),

    package_decl: ($) =>
      seq(choice("@package", "package"), optional(field("name", $.identifier)), field("body", $.block)),

    dependencies_block: ($) => seq(choice("dependencies", "deps"), field("body", $.block)),

    fn_decl: ($) =>
      seq("fn", field("name", $.identifier), field("parameters", $.parameters), field("body", $.block)),

    macro_decl: ($) =>
      seq("macro", field("name", $.identifier), field("parameters", $.parameters), field("body", $.block)),

    template_decl: ($) =>
      prec.right(
        seq(
          "template",
          field("name", $.identifier),
          field("parameters", $.parameters),
          field("body", $.template_body),
          optional(";")
        )
      ),

    parameters: ($) => seq("(", commaSep($.parameter), ")"),

    parameter: ($) =>
      seq(
        field("name", $._key_name),
        optional(seq(":", field("type", $.type))),
        optional(seq("=", field("default", $._expr)))
      ),

    type: ($) =>
      seq(field("name", $.identifier), optional(seq("<", $.type, ">")), optional("?")),

    return_stmt: ($) => seq("return", optional(field("value", $._expr)), ";"),

    call_stmt: ($) => seq($.call_expr, ";"),

    source_block: ($) =>
      seq("sources", optional(field("name", $.identifier)), "{", repeat($.source_entry), "}"),

    source_entry: ($) =>
      seq(
        field("id", $.identifier),
        "=",
        $._endpoint,
        repeat(seq("||", $._endpoint)),
        repeat($.modifier),
        ";"
      ),

    _endpoint: ($) => choice($.provider_uri, $.string_literal),

    // A single token, as the lexer allows no space after the `:`
    provider_uri: (_) => token(/(arxiv|doi|isbn|hal|oeis):[A-Za-z0-9._()\/:-]+/),

    modifier: ($) =>
      seq("!", field("name", $.identifier), optional(seq("(", $._expr, ")"))),

    target_block: ($) =>
      seq(
        field("kind", choice("paper", "extract", "anthology", "exam", "slides")),
        field("name", $.identifier),
        field("body", $.block)
      ),

    nested_block: ($) =>
      seq(
        field("kind", $.identifier),
        optional(field("label", choice($.identifier, $.var_ref, $.string_literal, $.integer_literal))),
        field("body", $.block)
      ),

    kv_pair: ($) =>
      seq(field("key", choice($._key_name, $.string_literal)), ":", field("value", $._expr), ";"),

    _key_name: ($) => choice($.identifier, alias(choice(...KEY_WORDS), $.identifier)),

    for_stmt: ($) =>
      seq("for", field("var", $.identifier), "in", field("iterable", $._expr), field("body", $.block)),

    if_stmt: ($) =>
      seq(
        "if",
        field("condition", $._expr),
        field("consequence", $.block),
        optional(seq("else", field("alternative", choice($.if_stmt, $.block))))
      ),

    // Expressions

    _expr: ($) =>
      choice(
        $.binary_expr,
        $.range_expr,
        $.unary_expr,
        $.call_expr,
        $.member_expr,
        $.string_literal,
        $.integer_literal,
        $.boolean_literal,
        $.provider_uri,
        $.raw_tex_block,
        $.var_ref,
        $.identifier,
        $.list_expr,
        $.map_expr
      ),

    binary_expr: ($) =>
      choice(
        ...[
          ["||", PREC.or],
          ["&&", PREC.and],
          ["==", PREC.compare],
          ["!=", PREC.compare],
          ["<", PREC.compare],
          [">", PREC.compare],
          ["+", PREC.add],
          ["-", PREC.add],
        ].map(([operator, precedence]) =>
          prec.left(precedence, seq($._expr, operator, $._expr))
        )
      ),

    range_expr: ($) => prec.left(PREC.range, seq($._expr, choice("..", "..="), $._expr)),

    unary_expr: ($) => prec(PREC.unary, seq("-", $._expr)),

    // Includes CLI flags such as `cli.locked`
    member_expr: ($) =>
      prec.left(seq(field("object", $.identifier), repeat1(seq(".", field("member", $.identifier))))),

    call_expr: ($) =>
      seq(field("function", choice($.identifier, $.member_expr)), field("arguments", $.arguments)),

    arguments: ($) => seq("(", commaSep(choice($.named_argument, $._expr)), ")"),

    named_argument: ($) => seq(field("name", $._key_name), ":", field("value", $._expr)),

    var_ref: ($) => prec.left(seq($.at_identifier, repeat(seq(".", $.identifier)))),

    list_expr: ($) => seq("[", commaSep($._expr), "]"),

    map_expr: ($) => seq("{", repeat($.kv_pair), "}"),

    // Raw TeX. Tokens inside the fences are `immediate`, so that TeX `%` comments
    // are not consumed as Kollyx comments.

    raw_tex_block: ($) =>
      seq(
        choice("```tex", "```latex", "```"),
        optional(field("content", $.raw_tex_content)),
        token.immediate("```")
      ),

    raw_tex_content: (_) => token.immediate(prec(1, /([^`]|`[^`]|``[^`])+/)),

    template_body: ($) =>
      seq(
        choice("```tex", "```latex", "```"),
        repeat(choice($.placeholder, $.template_text)),
        token.immediate(prec(3, "```"))
      ),

    // `{{name}}`, `{{#if name}}`, `{{else}}`, `{{/if}}`, `{{#each items as item}}`
    placeholder: (_) =>
      token.immediate(
        prec(
          2,
          /\{\{[ \t]*(#(if|each)[ \t]+[A-Za-z_][A-Za-z0-9_-]*([ \t]+as[ \t]+[A-Za-z_][A-Za-z0-9_-]*)?|\/(if|each)|[A-Za-z_][A-Za-z0-9_.-]*)[ \t]*\}\}/
        )
      ),

    template_text: (_) => token.immediate(choice(/[^`{]+/, "{", "`")),

    // Tokens

    at_identifier: (_) => /@[A-Za-z_][A-Za-z0-9_-]*/,

    identifier: (_) => /[A-Za-z_][A-Za-z0-9_-]*/,

    string_literal: (_) => token(seq('"', repeat(choice(/[^"\\]/, /\\(.|\n)/)), '"')),

    integer_literal: (_) => /[0-9]+/,

    boolean_literal: (_) => choice("true", "false"),
  },
});

/** Comma-separated list with an optional trailing comma. */
function commaSep(rule) {
  return optional(seq(rule, repeat(seq(",", rule)), optional(",")));
}
