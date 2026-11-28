" Vim syntax file for Kollyx (.klx)
if exists("b:current_syntax")
  finish
endif

syn keyword kollyxKeyword import as prelude sources paper extract anthology exam slides for in if else
syn keyword kollyxSubKeyword identity series matrix units bindings variant glossary web
syn keyword kollyxBoolean true false

syn match kollyxDirective "@\(formal\|verify\|check_eq\|[A-Za-z_][A-Za-z0-9_-]*\)"
syn match kollyxModifier "![A-Za-z_][A-Za-z0-9_-]*"
syn match kollyxProvider "\<\(arxiv\|doi\|isbn\|hal\|oeis\):[A-Za-z0-9./_()\-:]\+"
syn match kollyxCliFlag "\<cli\.[A-Za-z_][A-Za-z0-9_-]*"
syn match kollyxNumber "\<-?[0-9]\+\>"

syn region kollyxString start=+"+ skip=+\\"+ end=+"+
syn region kollyxRawTex start=+```\(tex\|latex\)\?+ end=+```+
syn match kollyxLineComment "\(\/\/\|#\|%\).*$"
syn region kollyxBlockComment start=+/\*+ end=+\*/+ contains=kollyxBlockComment

hi def link kollyxKeyword Keyword
hi def link kollyxSubKeyword Type
hi def link kollyxBoolean Boolean
hi def link kollyxDirective PreProc
hi def link kollyxModifier Special
hi def link kollyxProvider Underlined
hi def link kollyxCliFlag Identifier
hi def link kollyxNumber Number
hi def link kollyxString String
hi def link kollyxRawTex String
hi def link kollyxLineComment Comment
hi def link kollyxBlockComment Comment

let b:current_syntax = "kollyx"
