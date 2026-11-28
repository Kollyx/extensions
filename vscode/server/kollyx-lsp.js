#!/usr/bin/env node
"use strict";

/**
 * Kollyx Language Server (`kollyx lsp`)
 *
 * Implements LSP over JSON-RPC 2.0 (stdio):
 * - Autocomplete for LaTeX macros from `import "pkg:..."`, local imports, and `prelude` blocks
 * - Real-time diagnostics (syntax, delimiters, imports, references, @formal, @verify CAS)
 * - Hover for @formal theorem bindings, @verify/@check_eq CAS checks, macros, and provider URIs
 */

const fs = require("fs");
const path = require("path");
const os = require("os");

// ---------------------------------------------------------------------------
// Built-in pkg:* Macro Registry
// ---------------------------------------------------------------------------

const BUILTIN_PACKAGES = {
  algebra: {
    description: "Commutative algebra, ring theory, and homological algebra macros",
    macros: [
      { name: "Spec", args: 0, def: "\\operatorname{Spec}", doc: "Prime spectrum of a commutative ring" },
      { name: "Proj", args: 0, def: "\\operatorname{Proj}", doc: "Projective spectrum of a graded ring" },
      { name: "Hom", args: 0, def: "\\operatorname{Hom}", doc: "Set/module of homomorphisms" },
      { name: "End", args: 0, def: "\\operatorname{End}", doc: "Endomorphism ring" },
      { name: "Aut", args: 0, def: "\\operatorname{Aut}", doc: "Automorphism group" },
      { name: "Ker", args: 0, def: "\\operatorname{Ker}", doc: "Kernel of a homomorphism" },
      { name: "coker", args: 0, def: "\\operatorname{coker}", doc: "Cokernel of a morphism" },
      { name: "Frac", args: 0, def: "\\operatorname{Frac}", doc: "Field of fractions" },
      { name: "Gal", args: 0, def: "\\operatorname{Gal}", doc: "Galois group" },
      { name: "Tor", args: 0, def: "\\operatorname{Tor}", doc: "Tor derived functor" },
      { name: "Ext", args: 0, def: "\\operatorname{Ext}", doc: "Ext derived functor" },
      { name: "ann", args: 0, def: "\\operatorname{ann}", doc: "Annihilator ideal" },
      { name: "rad", args: 0, def: "\\operatorname{rad}", doc: "Radical of an ideal" },
      { name: "id", args: 0, def: "\\operatorname{id}", doc: "Identity morphism" }
    ]
  },
  analysis: {
    description: "Real, complex, and functional analysis macros",
    macros: [
      { name: "norm", args: 1, def: "\\left\\lVert #1 \\right\\rVert", doc: "Norm delimiter" },
      { name: "abs", args: 1, def: "\\left\\lvert #1 \\right\\rvert", doc: "Absolute value delimiter" },
      { name: "inner", args: 2, def: "\\left\\langle #1, #2 \\right\\rangle", doc: "Inner product" },
      { name: "dd", args: 1, def: "\\mathrm{d}#1", doc: "Differential operator" },
      { name: "dv", args: 2, def: "\\frac{\\mathrm{d}#1}{\\mathrm{d}#2}", doc: "Derivative d/dx" },
      { name: "pdv", args: 2, def: "\\frac{\\partial #1}{\\partial #2}", doc: "Partial derivative" },
      { name: "esssup", args: 0, def: "\\operatorname*{ess\\,sup}", doc: "Essential supremum" },
      { name: "supp", args: 0, def: "\\operatorname{supp}", doc: "Support of a function" },
      { name: "Res", args: 0, def: "\\operatorname{Res}", doc: "Complex residue" }
    ]
  },
  topology: {
    description: "General and algebraic topology macros",
    macros: [
      { name: "cl", args: 1, def: "\\overline{#1}", doc: "Topological closure" },
      { name: "intr", args: 1, def: "#1^{\\circ}", doc: "Topological interior" },
      { name: "bd", args: 0, def: "\\partial", doc: "Topological boundary" },
      { name: "Homeo", args: 0, def: "\\operatorname{Homeo}", doc: "Homeomorphism group" },
      { name: "Diff", args: 0, def: "\\operatorname{Diff}", doc: "Diffeomorphism group" },
      { name: "RP", args: 1, def: "\\mathbb{RP}^{#1}", doc: "Real projective space" },
      { name: "CP", args: 1, def: "\\mathbb{CP}^{#1}", doc: "Complex projective space" },
      { name: "cat", args: 0, def: "\\operatorname{cat}", doc: "Lusternik-Schnirelmann category" }
    ]
  },
  category: {
    description: "Category theory, functors, and limits",
    macros: [
      { name: "Ob", args: 0, def: "\\operatorname{Ob}", doc: "Objects of a category" },
      { name: "Mor", args: 0, def: "\\operatorname{Mor}", doc: "Morphisms of a category" },
      { name: "Nat", args: 0, def: "\\operatorname{Nat}", doc: "Natural transformations" },
      { name: "colim", args: 0, def: "\\operatorname*{colim}", doc: "Colimit" },
      { name: "holim", args: 0, def: "\\operatorname*{holim}", doc: "Homotopy limit" },
      { name: "hocolim", args: 0, def: "\\operatorname*{hocolim}", doc: "Homotopy colimit" },
      { name: "op", args: 0, def: "^{\\mathrm{op}}", doc: "Opposite category" },
      { name: "Fun", args: 0, def: "\\operatorname{Fun}", doc: "Functor category" }
    ]
  },
  "number-theory": {
    description: "Number theory, arithmetic geometry, and p-adic macros",
    macros: [
      { name: "Z", args: 0, def: "\\mathbb{Z}", doc: "Ring of integers" },
      { name: "Q", args: 0, def: "\\mathbb{Q}", doc: "Field of rational numbers" },
      { name: "R", args: 0, def: "\\mathbb{R}", doc: "Field of real numbers" },
      { name: "C", args: 0, def: "\\mathbb{C}", doc: "Field of complex numbers" },
      { name: "N", args: 0, def: "\\mathbb{N}", doc: "Natural numbers" },
      { name: "F", args: 1, def: "\\mathbb{F}_{#1}", doc: "Finite field F_q" },
      { name: "Qp", args: 0, def: "\\mathbb{Q}_p", doc: "p-adic rationals" },
      { name: "Zp", args: 0, def: "\\mathbb{Z}_p", doc: "p-adic integers" },
      { name: "ord", args: 0, def: "\\operatorname{ord}", doc: "Order / valuation" },
      { name: "lcm", args: 0, def: "\\operatorname{lcm}", doc: "Least common multiple" },
      { name: "leg", args: 2, def: "\\left(\\frac{#1}{#2}\\right)", doc: "Legendre symbol" }
    ]
  },
  logic: {
    description: "Mathematical logic, type theory, and proof theory",
    macros: [
      { name: "prov", args: 0, def: "\\vdash", doc: "Syntactic entailment / provability" },
      { name: "nprov", args: 0, def: "\\nvdash", doc: "Not provable" },
      { name: "sem", args: 0, def: "\\models", doc: "Semantic satisfaction / models" },
      { name: "liff", args: 0, def: "\\leftrightarrow", doc: "Logical biconditional" },
      { name: "denote", args: 1, def: "\\llbracket #1 \\rrbracket", doc: "Denotational semantics brackets" }
    ]
  },
  prob: {
    description: "Probability theory and statistics",
    macros: [
      { name: "Prob", args: 1, def: "\\mathbb{P}\\left(#1\\right)", doc: "Probability measure" },
      { name: "E", args: 1, def: "\\mathbb{E}\\left[#1\\right]", doc: "Expected value" },
      { name: "Var", args: 1, def: "\\operatorname{Var}\\left(#1\\right)", doc: "Variance" },
      { name: "Cov", args: 2, def: "\\operatorname{Cov}\\left(#1, #2\\right)", doc: "Covariance" },
      { name: "indep", args: 0, def: "\\perp\\!\\!\\!\\perp", doc: "Statistical independence" },
      { name: "iid", args: 0, def: "\\overset{\\text{i.i.d.}}{\\sim}", doc: "Independent and identically distributed" }
    ]
  },
  ams: {
    description: "AMS theorem & standard mathematical macros",
    macros: [
      { name: "qedhere", args: 0, def: "\\qedhere", doc: "Place QED symbol at end of equation" },
      { name: "binom", args: 2, def: "\\binom{#1}{#2}", doc: "Binomial coefficient" },
      { name: "overset", args: 2, def: "\\overset{#1}{#2}", doc: "Place symbol over another" }
    ]
  },
  abnt: {
    description: "ABNT NBR 14724 / 6023 academic formatting macros",
    macros: [
      { name: "citacao", args: 1, def: "\\begin{citacao}#1\\end{citacao}", doc: "Long direct quotation (>3 lines)" },
      { name: "apud", args: 2, def: "\\cite{#1} apud \\cite{#2}", doc: "Indirect citation (apud)" }
    ]
  },
  ieee: {
    description: "IEEEtran conference & journal macros",
    macros: [
      { name: "IEEEPARstart", args: 2, def: "\\IEEEPARstart{#1}{#2}", doc: "IEEE drop-cap paragraph start" },
      { name: "IEEEkeywords", args: 0, def: "\\begin{IEEEkeywords}", doc: "IEEE index terms environment" }
    ]
  }
};

const KNOWN_PROVERS = new Set(["lean4", "coq", "rocq", "isabelle"]);
const KNOWN_TARGET_KINDS = ["paper", "extract", "anthology", "exam", "slides"];
const KNOWN_PROVIDERS = {
  arxiv: (ref) => `https://arxiv.org/abs/${ref}`,
  doi: (ref) => `https://doi.org/${ref}`,
  oeis: (ref) => `https://oeis.org/${ref}`,
  hal: (ref) => `https://hal.science/${ref}`,
  isbn: (ref) => `https://search.worldcat.org/isbn/${ref}`
};

// ---------------------------------------------------------------------------
// Document Store & Position Utilities
// ---------------------------------------------------------------------------

/** @type {Map<string, { uri: string, text: string, version: number }>} */
const documents = new Map();
let workspaceRoot = null;

function uriToPath(uri) {
  if (!uri || !uri.startsWith("file://")) return null;
  let p = decodeURIComponent(uri.replace(/^file:\/\/\/?/, ""));
  if (process.platform === "win32") {
    if (/^\/[A-Za-z]:/.test(p)) p = p.slice(1);
    p = p.replace(/\//g, "\\");
  } else {
    p = "/" + p;
  }
  return p;
}

function getLineOffsets(text) {
  const offsets = [0];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\n") offsets.push(i + 1);
  }
  return offsets;
}

function offsetToPosition(offsets, offset) {
  let low = 0;
  let high = offsets.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (offsets[mid] <= offset) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  const line = Math.max(0, high);
  return { line, character: Math.max(0, offset - offsets[line]) };
}

function positionToOffset(offsets, pos) {
  const line = Math.min(Math.max(0, pos.line), offsets.length - 1);
  return offsets[line] + pos.character;
}

function makeRange(offsets, startOffset, endOffset) {
  return {
    start: offsetToPosition(offsets, startOffset),
    end: offsetToPosition(offsets, Math.max(startOffset, endOffset))
  };
}

// ---------------------------------------------------------------------------
// LaTeX Macro Extractor (from prelude blocks & .klx/.tex/.sty files)
// ---------------------------------------------------------------------------

function extractMacrosFromTex(texContent, sourceLabel) {
  const macros = [];
  const seen = new Set();

  // \newcommand{\foo}[2]{...} or \renewcommand / \providecommand
  const cmdRegex = /\\(?:newcommand|renewcommand|providecommand)\*?\{\\([A-Za-z@]+)\}(?:\[(\d+)\])?(?:\[[^\]]*\])?\{([^\n}]*)\}(?:\s*%\s*(.+))?/g;
  let m;
  while ((m = cmdRegex.exec(texContent)) !== null) {
    const name = m[1];
    if (seen.has(name)) continue;
    seen.add(name);
    macros.push({
      name,
      args: m[2] ? parseInt(m[2], 10) : 0,
      def: m[3].trim(),
      doc: m[4] ? m[4].trim() : `Defined in ${sourceLabel}`,
      source: sourceLabel
    });
  }

  // \DeclarePairedDelimiter{\norm}{\lVert}{\rVert}
  const delimRegex = /\\DeclarePairedDelimiter\*?\{\\([A-Za-z@]+)\}\{([^}]*)\}\{([^}]*)\}(?:\s*%\s*(.+))?/g;
  while ((m = delimRegex.exec(texContent)) !== null) {
    const name = m[1];
    if (seen.has(name)) continue;
    seen.add(name);
    macros.push({
      name,
      args: 1,
      def: `${m[2]} #1 ${m[3]}`,
      doc: m[4] ? m[4].trim() : `Paired delimiter from ${sourceLabel}`,
      source: sourceLabel
    });
  }

  // \DeclareMathOperator{\Spec}{Spec}
  const opRegex = /\\DeclareMathOperator\*?\{\\([A-Za-z@]+)\}\{([^}]*)\}(?:\s*%\s*(.+))?/g;
  while ((m = opRegex.exec(texContent)) !== null) {
    const name = m[1];
    if (seen.has(name)) continue;
    seen.add(name);
    macros.push({
      name,
      args: 0,
      def: `\\operatorname{${m[2]}}`,
      doc: m[3] ? m[3].trim() : `Math operator from ${sourceLabel}`,
      source: sourceLabel
    });
  }

  // \def\foo{...}
  const defRegex = /\\def\\([A-Za-z@]+)\{([^\n}]*)\}(?:\s*%\s*(.+))?/g;
  while ((m = defRegex.exec(texContent)) !== null) {
    const name = m[1];
    if (seen.has(name)) continue;
    seen.add(name);
    macros.push({
      name,
      args: 0,
      def: m[2].trim(),
      doc: m[3] ? m[3].trim() : `Macro from ${sourceLabel}`,
      source: sourceLabel
    });
  }

  return macros;
}

// ---------------------------------------------------------------------------
// Kollyx Document Analyzer
// ---------------------------------------------------------------------------

function resolvePkgFromDisk(pkgName, docDir) {
  const candidates = [];
  if (docDir) {
    candidates.push(path.join(docDir, "kollyx_packages", pkgName));
    candidates.push(path.join(docDir, ".kollyx", "packages", pkgName));
  }
  if (workspaceRoot) {
    candidates.push(path.join(workspaceRoot, "kollyx_packages", pkgName));
    candidates.push(path.join(workspaceRoot, ".kollyx", "packages", pkgName));
  }
  candidates.push(path.join(os.homedir(), ".kollyx", "packages", pkgName));

  for (const dir of candidates) {
    if (!fs.existsSync(dir)) continue;
    const files = ["index.klx", "macros.klx", `${pkgName}.klx`, "macros.tex", `${pkgName}.sty`];
    for (const f of files) {
      const full = path.join(dir, f);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        return full;
      }
    }
  }
  return null;
}

function parseKollyxDocument(text, uri) {
  const offsets = getLineOffsets(text);
  const filePath = uriToPath(uri);
  const docDir = filePath ? path.dirname(filePath) : workspaceRoot;

  const imports = [];
  const preludes = [];
  const variables = [];
  const sources = [];
  const formalBlocks = [];
  const verifyBlocks = [];
  const targets = [];
  const macros = [];

  // 1. Parse imports: import "..." [as alias];
  const importRegex = /\bimport\s+"([^"\n]*)"(?:\s+as\s+([A-Za-z_][A-Za-z0-9_-]*))?\s*(;?)/g;
  let m;
  while ((m = importRegex.exec(text)) !== null) {
    const rawPath = m[1];
    const alias = m[2] || null;
    const hasSemicolon = m[3] === ";";
    const startOffset = m.index;
    const endOffset = m.index + m[0].length;
    const imp = { rawPath, alias, hasSemicolon, startOffset, endOffset, isPkg: rawPath.startsWith("pkg:") };
    imports.push(imp);

    if (imp.isPkg) {
      const pkgName = rawPath.slice(4).trim();
      const label = alias ? `pkg:${pkgName} (as ${alias})` : `pkg:${pkgName}`;
      const diskFile = pkgName ? resolvePkgFromDisk(pkgName, docDir) : null;
      if (diskFile) {
        try {
          const content = fs.readFileSync(diskFile, "utf8");
          macros.push(...extractMacrosFromTex(content, label));
        } catch (_) {
          // ignore read error
        }
      }
      if (BUILTIN_PACKAGES[pkgName]) {
        for (const mac of BUILTIN_PACKAGES[pkgName].macros) {
          macros.push({ ...mac, source: label });
        }
      }
    } else if (docDir && rawPath) {
      const resolved = path.resolve(docDir, rawPath);
      imp.resolvedPath = resolved;
      imp.exists = fs.existsSync(resolved);
      if (imp.exists && fs.statSync(resolved).isFile()) {
        try {
          const content = fs.readFileSync(resolved, "utf8");
          const label = alias ? `${rawPath} (as ${alias})` : rawPath;
          macros.push(...extractMacrosFromTex(content, label));
          // Extract prelude names from imported .klx
          const pRegex = /\bprelude(?:\s+([A-Za-z_][A-Za-z0-9_-]*))?\s*```/g;
          let pm;
          while ((pm = pRegex.exec(content)) !== null) {
            const pName = pm[1] || "global";
            preludes.push({
              name: alias ? `${alias}.${pName}` : pName,
              rawName: pName,
              importedFrom: rawPath,
              startOffset: -1,
              endOffset: -1
            });
          }
        } catch (_) {
          // ignore
        }
      }
    }
  }

  // 2. Parse prelude blocks in current file
  const preludeRegex = /\bprelude(?:\s+([A-Za-z_][A-Za-z0-9_-]*))?\s*```(?:tex|latex)?\r?\n([\s\S]*?)```/g;
  while ((m = preludeRegex.exec(text)) !== null) {
    const name = m[1] || "global";
    preludes.push({
      name,
      rawName: name,
      importedFrom: null,
      startOffset: m.index,
      endOffset: m.index + m[0].length
    });
    macros.push(...extractMacrosFromTex(m[2], `prelude ${name}`));
  }

  // 3. Parse @variable = ...;
  const varRegex = /^[^\S\r\n]*(@[A-Za-z_][A-Za-z0-9_-]*)\s*=\s*([^;\n]*)(;?)/gm;
  while ((m = varRegex.exec(text)) !== null) {
    variables.push({
      name: m[1],
      value: m[2].trim(),
      hasSemicolon: m[3] === ";",
      startOffset: m.index + m[0].indexOf(m[1]),
      endOffset: m.index + m[0].length
    });
  }

  // 4. Parse sources blocks
  const sourcesRegex = /\bsources(?:\s+([A-Za-z_][A-Za-z0-9_-]*))?\s*\{/g;
  while ((m = sourcesRegex.exec(text)) !== null) {
    const name = m[1] || "default";
    const block = extractBracedBlock(text, m.index + m[0].length - 1);
    sources.push({
      name,
      startOffset: m.index,
      endOffset: block ? block.endOffset : m.index + m[0].length,
      body: block ? block.body : ""
    });
  }

  // 5. Parse @formal blocks and theorem bindings
  const formalRegex = /@formal\s+([A-Za-z_][A-Za-z0-9_-]*)\s*\{/g;
  while ((m = formalRegex.exec(text)) !== null) {
    const name = m[1];
    const block = extractBracedBlock(text, m.index + m[0].length - 1);
    const body = block ? block.body : "";
    const bodyStart = block ? block.startOffset + 1 : m.index + m[0].length;

    const prover = extractKvValue(body, "prover");
    const toolchain = extractKvValue(body, "toolchain");
    const repo = extractKvValue(body, "repo");
    const rev = extractKvValue(body, "rev");

    const bindings = [];
    const bindingsMatch = /\bbindings\s*:\s*\{/.exec(body);
    if (bindingsMatch) {
      const bBlock = extractBracedBlock(body, bindingsMatch.index + bindingsMatch[0].length - 1);
      if (bBlock) {
        const entryRegex = /"([^"]+)"\s*:\s*\{/g;
        let em;
        while ((em = entryRegex.exec(bBlock.body)) !== null) {
          const thmId = em[1];
          const thmBlock = extractBracedBlock(bBlock.body, em.index + em[0].length - 1);
          const thmBody = thmBlock ? thmBlock.body : "";
          const absStart = bodyStart + bBlock.startOffset + 1 + em.index;
          const absEnd = thmBlock ? bodyStart + bBlock.startOffset + 1 + thmBlock.endOffset : absStart + em[0].length;
          bindings.push({
            id: thmId,
            decl: extractKvValue(thmBody, "decl"),
            prover: extractKvValue(thmBody, "prover") || prover,
            status: extractKvValue(thmBody, "status"),
            toolchain,
            repo,
            rev,
            formalBlock: name,
            startOffset: absStart,
            endOffset: absEnd
          });
        }
      }
    }

    formalBlocks.push({
      name,
      prover,
      toolchain,
      repo,
      rev,
      bindings,
      startOffset: m.index,
      endOffset: block ? block.endOffset : m.index + m[0].length
    });
  }

  // 6. Parse @verify / @check_eq blocks
  const verifyRegex = /(@verify|@check_eq)(?:\s+([A-Za-z_][A-Za-z0-9_-]*))?\s*\{/g;
  while ((m = verifyRegex.exec(text)) !== null) {
    const directive = m[1];
    const name = m[2] || "anonymous";
    const block = extractBracedBlock(text, m.index + m[0].length - 1);
    const body = block ? block.body : "";
    const bodyStart = block ? block.startOffset + 1 : m.index + m[0].length;

    const checks = [];
    const checkRegex = /\b(identity|series|matrix|units)\s+([A-Za-z_][A-Za-z0-9_-]*)\s*\{/g;
    let cm;
    while ((cm = checkRegex.exec(body)) !== null) {
      const kind = cm[1];
      const checkName = cm[2];
      const cBlock = extractBracedBlock(body, cm.index + cm[0].length - 1);
      const cBody = cBlock ? cBlock.body : "";
      checks.push({
        kind,
        name: checkName,
        lhs: extractKvValue(cBody, "lhs"),
        rhs: extractKvValue(cBody, "rhs"),
        vars: extractKvValue(cBody, "vars"),
        domain: extractKvValue(cBody, "domain"),
        formula: extractKvValue(cBody, "formula"),
        varName: extractKvValue(cBody, "var"),
        oeis: extractKvValue(cBody, "oeis"),
        terms: extractKvValue(cBody, "terms"),
        verifyBlock: name,
        startOffset: bodyStart + cm.index,
        endOffset: cBlock ? bodyStart + cBlock.endOffset : bodyStart + cm.index + cm[0].length
      });
    }

    verifyBlocks.push({
      directive,
      name,
      checks,
      startOffset: m.index,
      endOffset: block ? block.endOffset : m.index + m[0].length
    });
  }

  // 7. Parse target blocks: paper, extract, anthology, exam, slides
  const targetRegex = /\b(paper|extract|anthology|exam|slides)\s+([A-Za-z_][A-Za-z0-9_-]*)\s*\{/g;
  while ((m = targetRegex.exec(text)) !== null) {
    const kind = m[1];
    const name = m[2];
    const block = extractBracedBlock(text, m.index + m[0].length - 1);
    const body = block ? block.body : "";
    targets.push({
      kind,
      name,
      body,
      bodyStart: block ? block.startOffset + 1 : m.index + m[0].length,
      startOffset: m.index,
      endOffset: block ? block.endOffset : m.index + m[0].length
    });
  }

  return {
    offsets,
    imports,
    preludes,
    variables,
    sources,
    formalBlocks,
    verifyBlocks,
    targets,
    macros
  };
}

function extractBracedBlock(text, openBraceIdx) {
  if (openBraceIdx < 0 || text[openBraceIdx] !== "{") return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = openBraceIdx; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return {
          startOffset: openBraceIdx,
          endOffset: i + 1,
          body: text.slice(openBraceIdx + 1, i)
        };
      }
    }
  }
  return {
    startOffset: openBraceIdx,
    endOffset: text.length,
    body: text.slice(openBraceIdx + 1),
    unclosed: true
  };
}

function extractKvValue(body, key) {
  const re = new RegExp(`\\b${key}\\s*:\\s*([^;\\n]+)\\s*;?`);
  const m = re.exec(body);
  if (!m) return null;
  return m[1].trim().replace(/^"(.*)"$/, "$1");
}

// ---------------------------------------------------------------------------
// Diagnostics Engine
// ---------------------------------------------------------------------------

function computeDiagnostics(text, uri, parsed) {
  const diags = [];
  const { offsets, imports, preludes, variables, sources, formalBlocks, verifyBlocks, targets } = parsed;

  const pushDiag = (startOffset, endOffset, severity, message, code) => {
    diags.push({
      range: makeRange(offsets, startOffset, endOffset),
      severity, // 1=Error, 2=Warning, 3=Info, 4=Hint
      source: "kollyx-lsp",
      code,
      message
    });
  };

  // 1. Check delimiter balance (braces, brackets, parens, ``` blocks, /* */ comments)
  const stack = [];
  let inString = false;
  let inLineComment = false;
  let blockCommentDepth = 0;
  let inRawTex = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1] || "";

    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      continue;
    }

    if (inRawTex) {
      if (text.slice(i, i + 3) === "```") {
        inRawTex = false;
        i += 2;
      }
      continue;
    }

    if (blockCommentDepth > 0) {
      if (ch === "/" && next === "*") {
        blockCommentDepth++;
        i++;
      } else if (ch === "*" && next === "/") {
        blockCommentDepth--;
        i++;
      }
      continue;
    }

    if (inString) {
      if (ch === "\\") {
        i++;
      } else if (ch === '"') {
        inString = false;
      } else if (ch === "\n") {
        pushDiag(i, i + 1, 1, "Unterminated string literal", "KLX001");
        inString = false;
      }
      continue;
    }

    if (text.slice(i, i + 3) === "```") {
      inRawTex = true;
      i += 2;
      continue;
    }

    if ((ch === "/" && next === "/") || ch === "#" || ch === "%") {
      inLineComment = true;
      continue;
    }

    if (ch === "/" && next === "*") {
      blockCommentDepth++;
      i++;
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === "{" || ch === "[" || ch === "(") {
      stack.push({ ch, offset: i });
    } else if (ch === "}" || ch === "]" || ch === ")") {
      const expected = ch === "}" ? "{" : ch === "]" ? "[" : "(";
      if (stack.length === 0 || stack[stack.length - 1].ch !== expected) {
        pushDiag(i, i + 1, 1, `Unmatched closing '${ch}'`, "KLX002");
      } else {
        stack.pop();
      }
    }
  }

  if (inRawTex) {
    pushDiag(Math.max(0, text.length - 3), text.length, 1, "Unclosed raw TeX block (missing closing ```)", "KLX003");
  }
  if (blockCommentDepth > 0) {
    pushDiag(Math.max(0, text.length - 2), text.length, 1, "Unclosed block comment (missing */)", "KLX004");
  }
  for (const unclosed of stack) {
    pushDiag(unclosed.offset, unclosed.offset + 1, 1, `Unclosed '${unclosed.ch}'`, "KLX005");
  }

  // 2. Import checks
  for (const imp of imports) {
    if (!imp.hasSemicolon) {
      pushDiag(imp.startOffset, imp.endOffset, 1, "Expected ';' at end of import statement", "KLX010");
    }
    if (imp.isPkg) {
      const pkgName = imp.rawPath.slice(4).trim();
      if (!pkgName) {
        pushDiag(imp.startOffset, imp.endOffset, 1, 'Empty package name in import "pkg:..."', "KLX011");
      }
    } else if (imp.resolvedPath && !imp.exists) {
      pushDiag(imp.startOffset, imp.endOffset, 2, `Imported file not found: "${imp.rawPath}"`, "KLX012");
    }
  }

  // 3. Variable checks
  const seenVars = new Set();
  for (const v of variables) {
    if (!v.hasSemicolon) {
      pushDiag(v.startOffset, v.endOffset, 1, `Expected ';' after variable assignment ${v.name}`, "KLX013");
    }
    if (seenVars.has(v.name)) {
      pushDiag(v.startOffset, v.startOffset + v.name.length, 2, `Duplicate variable declaration '${v.name}'`, "KLX014");
    }
    seenVars.add(v.name);
  }

  // 4. @formal validation
  const formalNames = new Set();
  for (const fb of formalBlocks) {
    if (formalNames.has(fb.name)) {
      pushDiag(fb.startOffset, fb.startOffset + 8 + fb.name.length, 2, `Duplicate @formal block '${fb.name}'`, "KLX020");
    }
    formalNames.add(fb.name);

    if (fb.prover && !KNOWN_PROVERS.has(fb.prover)) {
      pushDiag(
        fb.startOffset,
        fb.startOffset + 8 + fb.name.length,
        2,
        `Unknown prover '${fb.prover}'. Expected one of: lean4, coq, rocq, isabelle`,
        "KLX021"
      );
    }

    for (const b of fb.bindings) {
      if (!b.decl) {
        pushDiag(b.startOffset, b.endOffset, 1, `Theorem binding "${b.id}" is missing required 'decl' field`, "KLX022");
      }
      if (b.status && /sorry|Admitted/i.test(b.status)) {
        pushDiag(b.startOffset, b.endOffset, 2, `Formal binding "${b.id}" has incomplete proof (${b.status})`, "KLX023");
      } else if (b.status === "axiom-dependent") {
        pushDiag(b.startOffset, b.endOffset, 3, `Formal binding "${b.id}" depends on additional axioms`, "KLX024");
      }
    }
  }

  // 5. @verify / @check_eq CAS validation
  for (const vb of verifyBlocks) {
    for (const c of vb.checks) {
      if (c.kind === "identity") {
        if (!c.lhs || !c.rhs) {
          pushDiag(c.startOffset, c.endOffset, 1, `CAS identity '${c.name}' must define both 'lhs' and 'rhs'`, "KLX030");
        } else {
          if (!hasBalancedParens(c.lhs)) {
            pushDiag(c.startOffset, c.endOffset, 1, `Unbalanced parentheses in CAS lhs: "${c.lhs}"`, "KLX031");
          }
          if (!hasBalancedParens(c.rhs)) {
            pushDiag(c.startOffset, c.endOffset, 1, `Unbalanced parentheses in CAS rhs: "${c.rhs}"`, "KLX032");
          }
        }
        if (c.domain) {
          const dm = /^(-?\d+)\s*\.\.=?\s*(-?\d+)$/.exec(c.domain);
          if (dm && parseInt(dm[1], 10) > parseInt(dm[2], 10)) {
            pushDiag(c.startOffset, c.endOffset, 2, `Inverted CAS domain range '${c.domain}'`, "KLX033");
          }
        }
      } else if (c.kind === "series") {
        if (!c.formula) {
          pushDiag(c.startOffset, c.endOffset, 1, `CAS series '${c.name}' is missing 'formula'`, "KLX034");
        }
        if (c.oeis && !/^oeis:A\d{6}$/.test(c.oeis)) {
          pushDiag(c.startOffset, c.endOffset, 2, `Invalid OEIS identifier '${c.oeis}' (expected format oeis:A000108)`, "KLX035");
        }
      }
    }
  }

  // 6. Target cross-reference validation (prelude, bibliography, formal, from)
  const preludeNames = new Set(preludes.map((p) => p.name));
  const sourceNames = new Set(sources.map((s) => s.name));
  const targetNames = new Set();

  for (const t of targets) {
    if (targetNames.has(t.name)) {
      pushDiag(t.startOffset, t.startOffset + t.kind.length + 1 + t.name.length, 2, `Duplicate target '${t.name}'`, "KLX040");
    }
    targetNames.add(t.name);

    const bib = extractKvValue(t.body, "bibliography");
    if (bib && !sourceNames.has(bib)) {
      const idx = t.body.indexOf(bib);
      if (idx >= 0) {
        pushDiag(t.bodyStart + idx, t.bodyStart + idx + bib.length, 2, `Undefined sources block '${bib}'`, "KLX041");
      }
    }

    const formalRef = extractKvValue(t.body, "formal");
    if (formalRef && !formalNames.has(formalRef)) {
      const idx = t.body.indexOf(formalRef);
      if (idx >= 0) {
        pushDiag(t.bodyStart + idx, t.bodyStart + idx + formalRef.length, 2, `Undefined @formal block '${formalRef}'`, "KLX042");
      }
    }

    const preludeListMatch = /\bprelude\s*:\s*\[([^\]]*)\]/.exec(t.body);
    if (preludeListMatch) {
      const items = preludeListMatch[1].split(",").map((s) => s.trim()).filter(Boolean);
      for (const item of items) {
        if (!preludeNames.has(item)) {
          const idx = t.body.indexOf(item, preludeListMatch.index);
          if (idx >= 0) {
            pushDiag(t.bodyStart + idx, t.bodyStart + idx + item.length, 2, `Undefined prelude '${item}'`, "KLX043");
          }
        }
      }
    }
  }

  return diags;
}

function hasBalancedParens(expr) {
  let depth = 0;
  for (const ch of expr) {
    if (ch === "(") depth++;
    else if (ch === ")") {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

// ---------------------------------------------------------------------------
// Autocomplete Engine
// ---------------------------------------------------------------------------

function computeCompletions(text, position, parsed) {
  const lineText = text.split(/\r?\n/)[position.line] || "";
  const prefix = lineText.slice(0, position.character);
  const items = [];

  // 1. Inside `import "pkg:..."` -> suggest built-in pkg:* packages
  if (/\bimport\s+"pkg:[^"]*$/.test(prefix)) {
    for (const [pkgName, info] of Object.entries(BUILTIN_PACKAGES)) {
      items.push({
        label: `pkg:${pkgName}`,
        kind: 9, // Module
        detail: `Kollyx package (${info.macros.length} macros)`,
        documentation: { kind: "markdown", value: `${info.description}\n\nIncludes: ${info.macros.map((m) => `\`\\${m.name}\``).join(", ")}` },
        insertText: pkgName
      });
    }
    return items;
  }

  // 2. After `\` -> suggest macros from imported pkg:*, local imports, and preludes
  const backslashMatch = /\\([A-Za-z@]*)$/.exec(prefix);
  if (backslashMatch) {
    const seen = new Set();
    for (const mac of parsed.macros) {
      if (seen.has(mac.name)) continue;
      seen.add(mac.name);
      const argsSnippet =
        mac.args > 0
          ? Array.from({ length: mac.args }, (_, i) => `{\${${i + 1}:arg${i + 1}}}`).join("")
          : "";
      items.push({
        label: `\\${mac.name}`,
        kind: 3, // Function
        detail: `macro from ${mac.source}`,
        documentation: {
          kind: "markdown",
          value: `${mac.doc}\n\n\`\`\`latex\n\\${mac.name} := ${mac.def}\n\`\`\``
        },
        insertText: `${mac.name}${argsSnippet}`,
        insertTextFormat: mac.args > 0 ? 2 : 1 // Snippet if has args
      });
    }
    return items;
  }

  // 3. Inside `prelude: [ ... ]` -> suggest available preludes (local + imported)
  if (/\bprelude\s*:\s*\[[^\]]*$/.test(prefix)) {
    const seen = new Set();
    for (const p of parsed.preludes) {
      if (seen.has(p.name)) continue;
      seen.add(p.name);
      items.push({
        label: p.name,
        kind: 9, // Module
        detail: p.importedFrom ? `prelude from ${p.importedFrom}` : "local prelude block"
      });
    }
    return items;
  }

  // 4. Typing `@` -> suggest @variables and @formal / @verify / @check_eq
  if (/@[A-Za-z0-9_-]*$/.test(prefix)) {
    for (const v of parsed.variables) {
      items.push({
        label: v.name,
        kind: 6, // Variable
        detail: `= ${v.value}`
      });
    }
    for (const dir of ["@formal", "@verify", "@check_eq"]) {
      items.push({
        label: dir,
        kind: 14, // Keyword
        detail: "Kollyx verification directive"
      });
    }
    return items;
  }

  // 5. General context: also include imported macros (with leading `\`), keywords, and blocks
  const seen = new Set();
  for (const mac of parsed.macros) {
    if (seen.has(mac.name)) continue;
    seen.add(mac.name);
    items.push({
      label: `\\${mac.name}`,
      kind: 3,
      detail: `macro from ${mac.source}`,
      documentation: {
        kind: "markdown",
        value: `${mac.doc}\n\n\`\`\`latex\n${mac.def}\n\`\`\``
      },
      insertText: `\\${mac.name}`
    });
  }

  for (const kw of ["import", "prelude", "sources", ...KNOWN_TARGET_KINDS, "for", "if", "else", "identity", "series", "matrix", "units"]) {
    items.push({ label: kw, kind: 14, detail: "Kollyx keyword" });
  }

  return items;
}

// ---------------------------------------------------------------------------
// Hover Engine (Theorems, @verify CAS, Macros, Provider URIs)
// ---------------------------------------------------------------------------

function computeHover(text, position, parsed) {
  const offset = positionToOffset(parsed.offsets, position);
  const lineText = text.split(/\r?\n/)[position.line] || "";

  // 1. Check @formal theorem bindings (by cursor inside binding or matching theorem ID / decl)
  const wordMatch = getWordAt(lineText, position.character);
  const quotedMatch = getQuotedStringAt(lineText, position.character);

  for (const fb of parsed.formalBlocks) {
    for (const b of fb.bindings) {
      const hitByRange = offset >= b.startOffset && offset <= b.endOffset;
      const hitById = quotedMatch && quotedMatch === b.id;
      const hitByDecl = wordMatch && b.decl && b.decl.includes(wordMatch);
      if (hitByRange || hitById || hitByDecl) {
        const statusIcon =
          b.status === "verified" ? "✅ verified" : /sorry|Admitted/i.test(b.status || "") ? "❌ incomplete" : `⚠️ ${b.status || "unknown"}`;
        const lines = [
          `### Formal Theorem \`${b.id}\``,
          "",
          `- **Prover**: \`${b.prover || "unknown"}\`${b.toolchain ? ` (\`${b.toolchain}\`)` : ""}`,
          `- **Status**: ${statusIcon}`,
          b.decl ? `- **Declaration**: \`${b.decl}\`` : null,
          b.repo ? `- **Repository**: ${b.repo}${b.rev ? ` (\`${b.rev}\`)` : ""}` : null,
          `- **Block**: \`@formal ${b.formalBlock}\``
        ].filter(Boolean);
        return { contents: { kind: "markdown", value: lines.join("\n") } };
      }
    }
  }

  // 2. Check @verify / @check_eq CAS checks
  for (const vb of parsed.verifyBlocks) {
    for (const c of vb.checks) {
      const hitByRange = offset >= c.startOffset && offset <= c.endOffset;
      const hitByName = wordMatch && wordMatch === c.name;
      if (hitByRange || hitByName) {
        const lines = [`### CAS Verification: \`${c.name}\` (\`${c.kind}\`)`, ""];
        if (c.kind === "identity") {
          lines.push(`- **LHS**: \`${c.lhs || "?"}\``);
          lines.push(`- **RHS**: \`${c.rhs || "?"}\``);
          if (c.vars) lines.push(`- **Variables**: \`${c.vars}\``);
          if (c.domain) lines.push(`- **Domain**: \`${c.domain}\``);
          const evalNote = tryEvaluateIdentityPreview(c.lhs, c.rhs);
          if (evalNote) lines.push(`- **Preview**: ${evalNote}`);
        } else if (c.kind === "series") {
          lines.push(`- **Formula**: \`${c.formula || "?"}\``);
          if (c.varName) lines.push(`- **Variable**: \`${c.varName}\``);
          if (c.oeis) lines.push(`- **OEIS**: [${c.oeis}](https://oeis.org/${c.oeis.replace(/^oeis:/, "")})`);
          if (c.terms) lines.push(`- **Terms**: \`${c.terms}\``);
          const seqPreview = tryEvaluateSeriesPreview(c.formula, c.varName || "n");
          if (seqPreview) lines.push(`- **First terms**: \`${seqPreview}\``);
        } else {
          lines.push(`- **Block**: \`${vb.directive} ${vb.name}\``);
        }
        return { contents: { kind: "markdown", value: lines.join("\n") } };
      }
    }
  }

  // 3. Check LaTeX macro hover (\MacroName)
  const macroAtCursor = getMacroAt(lineText, position.character);
  if (macroAtCursor) {
    const found = parsed.macros.find((m) => m.name === macroAtCursor);
    if (found) {
      return {
        contents: {
          kind: "markdown",
          value: `### Macro \`\\${found.name}\`\n\n${found.doc}\n\n- **Source**: \`${found.source}\`\n- **Definition**: \`${found.def}\``
        }
      };
    }
  }

  // 4. Check scientific provider URI hover (arxiv:..., doi:..., oeis:...)
  const uriAtCursor = getProviderUriAt(lineText, position.character);
  if (uriAtCursor) {
    const [scheme, ref] = uriAtCursor.split(":", 2);
    const urlBuilder = KNOWN_PROVIDERS[scheme];
    if (urlBuilder && ref) {
      return {
        contents: {
          kind: "markdown",
          value: `**${scheme.toUpperCase()} Reference**: \`${uriAtCursor}\`\n\n[Open in browser](${urlBuilder(ref)})`
        }
      };
    }
  }

  // 5. Check @formal / @verify / sources / target block name hover
  if (wordMatch) {
    const fb = parsed.formalBlocks.find((f) => f.name === wordMatch);
    if (fb) {
      return {
        contents: {
          kind: "markdown",
          value: `### \`@formal ${fb.name}\`\n\n- **Prover**: \`${fb.prover || "unspecified"}\`\n- **Bindings**: ${fb.bindings.length} theorem(s)`
        }
      };
    }
    const vb = parsed.verifyBlocks.find((v) => v.name === wordMatch);
    if (vb) {
      return {
        contents: {
          kind: "markdown",
          value: `### \`${vb.directive} ${vb.name}\`\n\n- **CAS Checks**: ${vb.checks.length}`
        }
      };
    }
  }

  return null;
}

function getWordAt(line, col) {
  let start = col;
  let end = col;
  while (start > 0 && /[A-Za-z0-9_.-]/.test(line[start - 1])) start--;
  while (end < line.length && /[A-Za-z0-9_.-]/.test(line[end])) end++;
  return line.slice(start, end) || null;
}

function getQuotedStringAt(line, col) {
  const before = line.slice(0, col);
  const after = line.slice(col);
  const openIdx = before.lastIndexOf('"');
  const closeRel = after.indexOf('"');
  if (openIdx >= 0 && closeRel >= 0) {
    return line.slice(openIdx + 1, col + closeRel);
  }
  return null;
}

function getMacroAt(line, col) {
  let start = col;
  while (start > 0 && /[A-Za-z@]/.test(line[start - 1])) start--;
  if (start > 0 && line[start - 1] === "\\") {
    let end = col;
    while (end < line.length && /[A-Za-z@]/.test(line[end])) end++;
    return line.slice(start, end) || null;
  }
  return null;
}

function getProviderUriAt(line, col) {
  let start = col;
  let end = col;
  while (start > 0 && /[A-Za-z0-9./_():-]/.test(line[start - 1])) start--;
  while (end < line.length && /[A-Za-z0-9./_():-]/.test(line[end])) end++;
  const token = line.slice(start, end);
  if (/^(arxiv|doi|isbn|hal|oeis):.+/.test(token)) return token;
  return null;
}

function tryEvaluateIdentityPreview(lhs, rhs) {
  if (!lhs || !rhs) return null;
  if (lhs.replace(/\s+/g, "") === rhs.replace(/\s+/g, "")) {
    return "Syntactically identical";
  }
  return `Symbolic equality check: \`${lhs} == ${rhs}\``;
}

function tryEvaluateSeriesPreview(formula, varName) {
  if (!formula) return null;
  // Support Catalan-like binomial(2*n, n) / (n + 1) or simple polynomial expressions
  if (!/^[A-Za-z0-9_+\-*/^()\s,]+$/.test(formula)) return null;
  const binomial = (n, k) => {
    if (k < 0 || k > n) return 0;
    let res = 1;
    for (let i = 1; i <= k; i++) res = (res * (n - i + 1)) / i;
    return Math.round(res);
  };
  try {
    const jsExpr = formula.replace(/\^/g, "**");
    const fn = new Function(varName, "binomial", `return (${jsExpr});`);
    const terms = [];
    for (let i = 0; i < 6; i++) {
      const val = fn(i, binomial);
      if (typeof val !== "number" || !Number.isFinite(val)) return null;
      terms.push(val);
    }
    return terms.join(", ") + ", ...";
  } catch (_) {
    return null;
  }
}

// ---------------------------------------------------------------------------
// JSON-RPC 2.0 Transport (Content-Length stdio framing)
// ---------------------------------------------------------------------------

function sendMessage(msg) {
  const json = JSON.stringify(msg);
  const byteLength = Buffer.byteLength(json, "utf8");
  process.stdout.write(`Content-Length: ${byteLength}\r\n\r\n${json}`);
}

function sendResponse(id, result) {
  sendMessage({ jsonrpc: "2.0", id, result });
}

function sendNotification(method, params) {
  sendMessage({ jsonrpc: "2.0", method, params });
}

function publishDiagnosticsFor(doc) {
  const parsed = parseKollyxDocument(doc.text, doc.uri);
  const diagnostics = computeDiagnostics(doc.text, doc.uri, parsed);
  sendNotification("textDocument/publishDiagnostics", {
    uri: doc.uri,
    version: doc.version,
    diagnostics
  });
}

function handleMessage(msg) {
  if (!msg || typeof msg !== "object") return;

  if (msg.method === "initialize") {
    const params = msg.params || {};
    if (params.rootUri) {
      workspaceRoot = uriToPath(params.rootUri);
    } else if (params.rootPath) {
      workspaceRoot = params.rootPath;
    }
    sendResponse(msg.id, {
      capabilities: {
        textDocumentSync: 1, // Full document sync
        completionProvider: {
          resolveProvider: false,
          triggerCharacters: ["\\", ":", ".", '"', "@"]
        },
        hoverProvider: true
      },
      serverInfo: {
        name: "kollyx-lsp",
        version: "0.1.0"
      }
    });
    return;
  }

  if (msg.method === "initialized") {
    return;
  }

  if (msg.method === "shutdown") {
    sendResponse(msg.id, null);
    return;
  }

  if (msg.method === "exit") {
    process.exit(0);
  }

  if (msg.method === "textDocument/didOpen") {
    const td = msg.params.textDocument;
    const doc = { uri: td.uri, text: td.text, version: td.version || 0 };
    documents.set(td.uri, doc);
    publishDiagnosticsFor(doc);
    return;
  }

  if (msg.method === "textDocument/didChange") {
    const td = msg.params.textDocument;
    const changes = msg.params.contentChanges || [];
    const existing = documents.get(td.uri);
    if (existing && changes.length > 0) {
      existing.text = changes[changes.length - 1].text;
      existing.version = td.version ?? existing.version + 1;
      publishDiagnosticsFor(existing);
    }
    return;
  }

  if (msg.method === "textDocument/didSave") {
    const td = msg.params.textDocument;
    const existing = documents.get(td.uri);
    if (existing) {
      if (typeof msg.params.text === "string") {
        existing.text = msg.params.text;
      }
      publishDiagnosticsFor(existing);
    }
    return;
  }

  if (msg.method === "textDocument/didClose") {
    const td = msg.params.textDocument;
    documents.delete(td.uri);
    sendNotification("textDocument/publishDiagnostics", { uri: td.uri, diagnostics: [] });
    return;
  }

  if (msg.method === "textDocument/completion") {
    const td = msg.params.textDocument;
    const doc = documents.get(td.uri);
    if (!doc) {
      sendResponse(msg.id, []);
      return;
    }
    const parsed = parseKollyxDocument(doc.text, doc.uri);
    const items = computeCompletions(doc.text, msg.params.position, parsed);
    sendResponse(msg.id, items);
    return;
  }

  if (msg.method === "textDocument/hover") {
    const td = msg.params.textDocument;
    const doc = documents.get(td.uri);
    if (!doc) {
      sendResponse(msg.id, null);
      return;
    }
    const parsed = parseKollyxDocument(doc.text, doc.uri);
    const hover = computeHover(doc.text, msg.params.position, parsed);
    sendResponse(msg.id, hover);
    return;
  }

  if (msg.id !== undefined) {
    sendMessage({
      jsonrpc: "2.0",
      id: msg.id,
      error: { code: -32601, message: `Method not found: ${msg.method}` }
    });
  }
}

// ---------------------------------------------------------------------------
// Stdio Stream Parser
// ---------------------------------------------------------------------------

if (require.main === module) {
  let buffer = Buffer.alloc(0);

  process.stdin.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);

    while (true) {
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) break;

      const headerStr = buffer.slice(0, headerEnd).toString("ascii");
      const match = /Content-Length:\s*(\d+)/i.exec(headerStr);
      if (!match) {
        buffer = buffer.slice(headerEnd + 4);
        continue;
      }

      const contentLength = parseInt(match[1], 10);
      const bodyStart = headerEnd + 4;
      if (buffer.length < bodyStart + contentLength) break;

      const bodyStr = buffer.slice(bodyStart, bodyStart + contentLength).toString("utf8");
      buffer = buffer.slice(bodyStart + contentLength);

      try {
        const msg = JSON.parse(bodyStr);
        handleMessage(msg);
      } catch (_) {
        // ignore malformed JSON
      }
    }
  });

  process.stdin.on("end", () => process.exit(0));
}

module.exports = {
  BUILTIN_PACKAGES,
  extractMacrosFromTex,
  parseKollyxDocument,
  computeDiagnostics,
  computeCompletions,
  computeHover
};
