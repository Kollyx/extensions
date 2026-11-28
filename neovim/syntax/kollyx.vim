" Vim syntax file for Kollyx (.klx)
if exists("b:current_syntax")
  finish
endif

syn keyword kollyxKeyword import as prelude sources paper extract anthology exam slides for in if else
syn keyword kollyxSubKeyword identity series matrix units siunitx bindings variant glossary web
syn keyword kollyxBoolean true false
syn keyword kollyxPreset ams arxiv ieee abnt llncs institutional pdf lean4 coq rocq isabelle
syn match kollyxPreset "\<web-paper\>"

syn match kollyxDirective "@\(formal\|verify\|check_eq\|[A-Za-z_][A-Za-z0-9_-]*\)"
syn match kollyxModifier "!\(retry\|sha256\|blake3\|bib\|pin\)\>"
syn match kollyxProvider "\<\(arxiv\|doi\|isbn\|hal\|oeis\):[A-Za-z0-9./_()\-:]\+"
syn match kollyxCliFlag "\<cli\.[A-Za-z_][A-Za-z0-9_-]*"
syn match kollyxProperty "\<[A-Za-z_][A-Za-z0-9_-]*\s*:"me=e-1
syn match kollyxOperator "\(\.\.=\|\.\.\|||\|&&\|==\|!=\|[=+\-<>]\)"
syn match kollyxNumber "\<-?[0-9]\+\>"

syn match kollyxPkgImport contained "pkg:[A-Za-z0-9_-]\+"
syn match kollyxTheoremLabel contained "\<\(thm\|lem\|prop\|cor\|def\|eq\):[A-Za-z0-9_.-]\+"
syn match kollyxFormalStatus contained "\<\(verified\|axiom-dependent\|sorry\|Admitted\)\>"
syn match kollyxLatexMacro contained "\\[A-Za-z@]\+"

syn region kollyxString start=+"+ skip=+\\"+ end=+"+ contains=kollyxPkgImport,kollyxTheoremLabel,kollyxFormalStatus,kollyxLatexMacro
syn region kollyxRawTex start=+```\(tex\|latex\)\?+ end=+```+
syn match kollyxLineComment "\(\/\/\|#\|%\).*$"
syn region kollyxBlockComment start=+/\*+ end=+\*/+ contains=kollyxBlockComment

hi def link kollyxKeyword Keyword
hi def link kollyxSubKeyword Type
hi def link kollyxBoolean Boolean
hi def link kollyxPreset Constant
hi def link kollyxDirective PreProc
hi def link kollyxModifier Special
hi def link kollyxProvider Underlined
hi def link kollyxCliFlag Identifier
hi def link kollyxProperty Identifier
hi def link kollyxOperator Operator
hi def link kollyxNumber Number
hi def link kollyxPkgImport Include
hi def link kollyxTheoremLabel Tag
hi def link kollyxFormalStatus Special
hi def link kollyxLatexMacro Function
hi def link kollyxString String
hi def link kollyxRawTex String
hi def link kollyxLineComment Comment
hi def link kollyxBlockComment Comment

let b:current_syntax = "kollyx"
