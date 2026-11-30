" Vim syntax file for Kollyx (.klx)
if exists("b:current_syntax")
  finish
endif

" Hyphens are part of identifiers (`web-paper`, `comm-alg`)
syn iskeyword @,48-57,_,192-255,-

syn keyword kollyxKeyword import as prelude sources paper extract anthology exam slides for in if else
syn keyword kollyxSubKeyword identity series matrix units siunitx bindings variant glossary web
syn keyword kollyxBoolean true false
syn keyword kollyxPreset ams ieee abnt llncs institutional pdf lean4 coq rocq isabelle
syn match kollyxPreset "\<web-paper\>"
" Not a keyword, so that `arxiv:...` stays a provider URI
syn match kollyxPreset "\<arxiv\>:\@!"

syn match kollyxDirective "@\(formal\|verify\|check_eq\|[A-Za-z_][A-Za-z0-9_-]*\)"
syn match kollyxModifier "!\(retry\|sha256\|blake3\|bib\|pin\)\>"
syn match kollyxCliFlag "\<cli\.[A-Za-z_][A-Za-z0-9_-]*"
syn match kollyxCall "[A-Za-z0-9_@-]\@<![A-Za-z_][A-Za-z0-9_-]*\ze\s*("
syn match kollyxProperty "\<[A-Za-z_][A-Za-z0-9_-]*\s*:"me=e-1
" Defined after kollyxProperty so that `arxiv:...` wins over a property key
syn match kollyxProvider "\<\(arxiv\|doi\|isbn\|hal\|oeis\):[A-Za-z0-9./_()\-:]\+"
syn match kollyxOperator "\(\.\.=\|\.\.\|||\|&&\|==\|!=\|[=+\-<>]\)"
syn match kollyxNumber "\<-\?[0-9]\+\>"

" Contextual keywords
syn match kollyxReturn "[A-Za-z0-9_.-]\@<!return[A-Za-z0-9_-]\@!\(\s*:\)\@!"
syn match kollyxBlockKeyword "[A-Za-z0-9_.-]\@<!\(package\|verify\|check_eq\)\ze\(\s\+[A-Za-z_][A-Za-z0-9_-]*\)\?\s*{"
syn match kollyxBlockKeyword "[A-Za-z0-9_.-]\@<!\(dependencies\|deps\)\ze\s*{"

" fn / macro / template declarations
syn match kollyxDeclKeyword "[A-Za-z0-9_.-]\@<!\(fn\|macro\|template\)\ze\s\+[A-Za-z_]" nextgroup=kollyxFuncName skipwhite
syn match kollyxFuncName "[A-Za-z_][A-Za-z0-9_-]*" contained nextgroup=kollyxParams skipwhite
syn region kollyxParams matchgroup=kollyxDelimiter start="(" end=")" contained contains=kollyxParamName,kollyxParamType,kollyxParamDefault,kollyxLineComment,kollyxDocComment,kollyxBlockComment nextgroup=kollyxTemplateBody skipwhite skipnl skipempty
syn match kollyxParamName "[A-Za-z_][A-Za-z0-9_-]*" contained
syn region kollyxParamType matchgroup=kollyxDelimiter start=":" end="\ze[,)=]" contained contains=kollyxType,kollyxLineComment,kollyxBlockComment
syn keyword kollyxType string str int bool tex label cite list map any contained
syn region kollyxParamDefault matchgroup=kollyxOperator start="=" end="\ze[,)]" contained contains=@kollyxValue
syn region kollyxGroup matchgroup=kollyxDelimiter start="\[" end="\]" contained contains=@kollyxValue
syn region kollyxGroup matchgroup=kollyxDelimiter start="(" end=")" contained contains=@kollyxValue
syn cluster kollyxValue contains=kollyxString,kollyxRawTex,kollyxNumber,kollyxBoolean,kollyxPreset,kollyxProvider,kollyxCliFlag,kollyxDirective,kollyxCall,kollyxGroup

syn match kollyxPkgImport contained "pkg:[A-Za-z0-9_./@-]\+"
syn match kollyxTheoremLabel contained "\<\(thm\|lem\|prop\|cor\|def\|eq\):[A-Za-z0-9_.-]\+"
syn match kollyxFormalStatus contained "\<\(verified\|axiom-dependent\|sorry\|Admitted\)\>"
syn match kollyxLatexMacro contained "\\[A-Za-z@]\+"

syn region kollyxString start=+"+ skip=+\\\\\|\\"+ end=+"+ contains=kollyxPkgImport,kollyxTheoremLabel,kollyxFormalStatus,kollyxLatexMacro
syn region kollyxRawTex start=+```\(tex\|latex\)\?+ end=+```+
syn region kollyxTemplateBody start=+```\(tex\|latex\)\?+ end=+```+ contained contains=kollyxPlaceholder
syn match kollyxPlaceholder contained "{{\s*\(#\(if\|each\)\s\+[A-Za-z_][A-Za-z0-9_-]*\(\s\+as\s\+[A-Za-z_][A-Za-z0-9_-]*\)\?\|/\(if\|each\)\|[A-Za-z_][A-Za-z0-9_.-]*\)\s*}}"

" Comments: later definitions win, so doc comments follow the plain ones
syn match kollyxLineComment "\(\/\/\|#\|%\).*$"
syn match kollyxDocComment "\(\/\/\/\/\@!\|\/\/!\).*$"
syn region kollyxBlockComment start=+/\*+ end=+\*/+ contains=kollyxBlockComment
" matchgroup keeps the nested block rule from matching the opening `/*` itself
syn region kollyxDocComment matchgroup=kollyxDocComment start=+/\*\*[*/]\@!+ end=+\*/+ contains=kollyxBlockComment
syn region kollyxBlockComment start=+<!--+ end=+-->+

hi def link kollyxKeyword Keyword
hi def link kollyxReturn Keyword
hi def link kollyxDeclKeyword Keyword
hi def link kollyxBlockKeyword Type
hi def link kollyxSubKeyword Type
hi def link kollyxFuncName Function
hi def link kollyxCall Function
hi def link kollyxParamName Identifier
hi def link kollyxType Type
hi def link kollyxDelimiter Delimiter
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
hi def link kollyxTemplateBody String
hi def link kollyxPlaceholder Special
hi def link kollyxLineComment Comment
hi def link kollyxDocComment SpecialComment
hi def link kollyxBlockComment Comment

let b:current_syntax = "kollyx"
