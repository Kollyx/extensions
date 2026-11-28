// Tree-sitter grammar for Kollyx (.klx)
module.exports = grammar({
  name: "kollyx",

  extras: ($) => [/\s/, $.line_comment, $.block_comment],

  rules: {
    source_file: ($) => repeat($._statement),

    _statement: ($) =>
      choice(
        $.import_stmt,
        $.prelude_block,
        $.var_decl,
        $.formal_decl,
        $.verify_decl,
        $.source_block,
        $.target_block,
        $.for_stmt,
        $.if_stmt
      ),

    line_comment: (_) => token(choice(seq("//", /.*/), seq("#", /.*/), seq("%", /.*/))),

    block_comment: (_) =>
      token(
        choice(
          seq("/*", /[^*]*\*+([^/*][^*]*\*+)*/, "/"),
          seq("<!--", /([^-]|-[^-]|--[^>])*/, "-->")
        )
      ),

    import_stmt: ($) =>
      seq("import", field("path", $.string_literal), optional(seq("as", field("alias", $.identifier))), ";"),

    prelude_block: ($) =>
      seq("prelude", optional(field("name", $.identifier)), field("body", $.raw_tex_block)),

    var_decl: ($) => seq(field("name", $.at_identifier), "=", field("value", $._expr), ";"),

    formal_decl: ($) =>
      seq("@formal", field("name", $.identifier), "{", repeat($.kv_pair), "}"),

    verify_decl: ($) =>
      seq(
        choice("@verify", "@check_eq"),
        optional(field("name", $.identifier)),
        "{",
        repeat($._body_item),
        "}"
      ),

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

    provider_uri: ($) =>
      seq(
        field("scheme", $.provider_scheme),
        ":",
        field("reference", $.uri_reference)
      ),

    provider_scheme: (_) => choice("arxiv", "doi", "isbn", "hal", "oeis"),

    uri_reference: (_) => /[A-Za-z0-9./_()\-:]+/,

    modifier: ($) =>
      seq("!", field("name", $.identifier), optional(seq("(", $._expr, ")"))),

    target_block: ($) =>
      seq(
        field("kind", choice("paper", "extract", "anthology", "exam", "slides")),
        field("name", $.identifier),
        "{",
        repeat($._body_item),
        "}"
      ),

    _body_item: ($) => choice($.kv_pair, $.nested_block, $.for_stmt, $.if_stmt),

    nested_block: ($) =>
      seq(
        field("kind", $.identifier),
        optional(field("name", $.identifier)),
        "{",
        repeat($._body_item),
        "}"
      ),

    kv_pair: ($) =>
      seq(field("key", choice($.identifier, $.string_literal)), ":", field("value", $._expr), ";"),

    for_stmt: ($) =>
      seq("for", field("var", $.identifier), "in", field("iterable", $._expr), "{", repeat($._scoped_item), "}"),

    if_stmt: ($) =>
      seq(
        "if",
        field("condition", $._expr),
        "{",
        repeat($._scoped_item),
        "}",
        optional(seq("else", choice($.if_stmt, seq("{", repeat($._scoped_item), "}"))))
      ),

    _scoped_item: ($) => choice($._statement, $._body_item),

    _expr: ($) =>
      choice(
        $.binary_expr,
        $.range_expr,
        $.string_literal,
        $.integer_literal,
        $.boolean_literal,
        $.provider_uri,
        $.cli_flag,
        $.var_ref,
        $.identifier,
        $.list_expr,
        $.map_expr
      ),

    binary_expr: ($) =>
      prec.left(
        1,
        seq($._expr, choice("||", "&&", "==", "!=", "<", ">", "+", "-"), $._expr)
      ),

    range_expr: ($) => prec.left(2, seq($._expr, choice("..", "..="), $._expr)),

    cli_flag: ($) => seq("cli", ".", field("flag", $.identifier)),

    var_ref: ($) => seq($.at_identifier, repeat(seq(".", $.identifier))),

    list_expr: ($) => seq("[", optional(seq($._expr, repeat(seq(",", $._expr)), optional(","))), "]"),

    map_expr: ($) => seq("{", repeat($.kv_pair), "}"),

    raw_tex_block: ($) =>
      seq(Choice("```tex", "```latex", "```"), field("content", $.raw_tex_content), "```"),

    raw_tex_content: (_) => /([^`]|`[^`]|``[^`])+/,

    at_identifier: (_) => /@[A-Za-z_][A-Za-z0-9_-]*/,

    identifier: (_) => /[A-Za-z_][A-Za-z0-9_-]*/,

    string_literal: (_) => token(seq('"', repeat(choice(/[^"\\\n]/, /\\./)), '"')),

    integer_literal: (_) => /-?[0-9]+/,

    boolean_literal: (_) => choice("true", "false"),
  },
});

function Choice(...args) {
  return choice(...args);
}
