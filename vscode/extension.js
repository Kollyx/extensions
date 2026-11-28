"use strict";

const vscode = require("vscode");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

let client = null;
let diagnosticCollection = null;
let outputChannel = null;
let statusBarItem = null;

class KollyxLspClient {
  constructor(command, args, options, channel) {
    this.command = command;
    this.args = args;
    this.options = options;
    this.channel = channel;
    this.proc = null;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = Buffer.alloc(0);
    this.onDiagnostics = null;
    this.initialized = false;
  }

  start(rootUri) {
    return new Promise((resolve, reject) => {
      this.channel.appendLine(`[Kollyx LSP] Starting: ${this.command} ${this.args.join(" ")}`);
      this.proc = spawn(this.command, this.args, {
        ...this.options,
        stdio: ["pipe", "pipe", "pipe"]
      });

      this.proc.on("error", (err) => {
        this.channel.appendLine(`[Kollyx LSP] Process error: ${err.message}`);
        reject(err);
      });

      this.proc.stderr.on("data", (data) => {
        this.channel.appendLine(`[Kollyx LSP stderr] ${data.toString("utf8").trim()}`);
      });

      this.proc.stdout.on("data", (chunk) => this._onData(chunk));

      this.proc.on("exit", (code, signal) => {
        this.channel.appendLine(`[Kollyx LSP] Exited (code=${code}, signal=${signal})`);
        for (const [, entry] of this.pending) {
          entry.reject(new Error("LSP server exited"));
        }
        this.pending.clear();
        this.initialized = false;
      });

      this.sendRequest("initialize", {
        processId: process.pid,
        rootUri: rootUri || null,
        capabilities: {
          textDocument: {
            completion: {
              completionItem: { snippetSupport: true }
            },
            hover: {
              contentFormat: ["markdown", "plaintext"]
            },
            publishDiagnostics: {}
          }
        },
        clientInfo: {
          name: "vscode-kollyx",
          version: "0.1.0"
        }
      })
        .then((res) => {
          this.initialized = true;
          this.sendNotification("initialized", {});
          resolve(res);
        })
        .catch(reject);
    });
  }

  stop() {
    if (!this.proc) return;
    try {
      this.sendRequest("shutdown", null).catch(() => {});
      this.sendNotification("exit", null);
    } catch (_) {
      // ignore
    }
    setTimeout(() => {
      if (this.proc && !this.proc.killed) {
        this.proc.kill();
      }
      this.proc = null;
    }, 200);
  }

  sendRequest(method, params) {
    if (!this.proc || !this.proc.stdin.writable) {
      return Promise.reject(new Error("LSP process not running"));
    }
    const id = this.nextId++;
    const payload = { jsonrpc: "2.0", id, method, params };
    this._writeMessage(payload);
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }

  sendNotification(method, params) {
    if (!this.proc || !this.proc.stdin.writable) return;
    this._writeMessage({ jsonrpc: "2.0", method, params });
  }

  _writeMessage(msg) {
    const json = JSON.stringify(msg);
    const len = Buffer.byteLength(json, "utf8");
    this.proc.stdin.write(`Content-Length: ${len}\r\n\r\n${json}`);
  }

  _onData(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (true) {
      const headerEnd = this.buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) break;

      const header = this.buffer.slice(0, headerEnd).toString("ascii");
      const m = /Content-Length:\s*(\d+)/i.exec(header);
      if (!m) {
        this.buffer = this.buffer.slice(headerEnd + 4);
        continue;
      }

      const len = parseInt(m[1], 10);
      const bodyStart = headerEnd + 4;
      if (this.buffer.length < bodyStart + len) break;

      const body = this.buffer.slice(bodyStart, bodyStart + len).toString("utf8");
      this.buffer = this.buffer.slice(bodyStart + len);

      try {
        const msg = JSON.parse(body);
        this._handleMessage(msg);
      } catch (err) {
        this.channel.appendLine(`[Kollyx LSP] JSON parse error: ${err.message}`);
      }
    }
  }

  _handleMessage(msg) {
    if (msg.id !== undefined && this.pending.has(msg.id)) {
      const { resolve, reject } = this.pending.get(msg.id);
      this.pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message || "LSP error"));
      else resolve(msg.result);
      return;
    }

    if (msg.method === "textDocument/publishDiagnostics" && this.onDiagnostics) {
      this.onDiagnostics(msg.params);
    }
  }
}

function hasKollyxLspBinary(command) {
  try {
    const res = spawnSync(command, ["--version"], {
      stdio: "ignore",
      timeout: 1500,
      shell: process.platform === "win32"
    });
    return res.status === 0;
  } catch (_) {
    return false;
  }
}

function toVscodeSeverity(sev) {
  switch (sev) {
    case 1:
      return vscode.DiagnosticSeverity.Error;
    case 2:
      return vscode.DiagnosticSeverity.Warning;
    case 3:
      return vscode.DiagnosticSeverity.Information;
    case 4:
      return vscode.DiagnosticSeverity.Hint;
    default:
      return vscode.DiagnosticSeverity.Warning;
  }
}

function toVscodeCompletionKind(kind) {
  switch (kind) {
    case 3:
      return vscode.CompletionItemKind.Function;
    case 6:
      return vscode.CompletionItemKind.Variable;
    case 9:
      return vscode.CompletionItemKind.Module;
    case 14:
      return vscode.CompletionItemKind.Keyword;
    default:
      return vscode.CompletionItemKind.Text;
  }
}

async function startClient(context) {
  const config = vscode.workspace.getConfiguration("kollyx");
  if (!config.get("lsp.enabled", true)) {
    statusBarItem.text = "$(circle-slash) Kollyx LSP: off";
    return;
  }

  const configuredCmd = config.get("lsp.command", "kollyx");
  const configuredArgs = config.get("lsp.args", ["lsp"]);
  const useFallback = config.get("lsp.useBundledFallback", true);

  let cmd = configuredCmd;
  let args = configuredArgs;
  let spawnOpts = {};

  if (!hasKollyxLspBinary(configuredCmd)) {
    if (!useFallback) {
      outputChannel.appendLine(`[Kollyx LSP] '${configuredCmd}' not found and bundled fallback is disabled.`);
      statusBarItem.text = "$(warning) Kollyx LSP: missing";
      return;
    }
    const bundledServer = path.join(context.extensionPath, "server", "kollyx-lsp.js");
    cmd = process.execPath;
    args = [bundledServer, "--stdio"];
    spawnOpts = { env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" } };
    outputChannel.appendLine(`[Kollyx LSP] '${configuredCmd}' not in PATH; using bundled server.`);
  }

  const folders = vscode.workspace.workspaceFolders;
  const rootUri = folders && folders.length > 0 ? folders[0].uri.toString() : null;

  client = new KollyxLspClient(cmd, args, spawnOpts, outputChannel);
  client.onDiagnostics = (params) => {
    if (!params || !params.uri) return;
    const uri = vscode.Uri.parse(params.uri);
    const diags = (params.diagnostics || []).map((d) => {
      const range = new vscode.Range(
        new vscode.Position(d.range.start.line, d.range.start.character),
        new vscode.Position(d.range.end.line, d.range.end.character)
      );
      const diag = new vscode.Diagnostic(range, d.message, toVscodeSeverity(d.severity));
      diag.source = d.source || "kollyx-lsp";
      if (d.code !== undefined) diag.code = d.code;
      return diag;
    });
    diagnosticCollection.set(uri, diags);
  };

  try {
    await client.start(rootUri);
    statusBarItem.text = "$(check) Kollyx LSP";
    // Sync any already-open .klx documents
    for (const doc of vscode.workspace.textDocuments) {
      if (doc.languageId === "kollyx") {
        client.sendNotification("textDocument/didOpen", {
          textDocument: {
            uri: doc.uri.toString(),
            languageId: "kollyx",
            version: doc.version,
            text: doc.getText()
          }
        });
      }
    }
  } catch (err) {
    statusBarItem.text = "$(error) Kollyx LSP";
    outputChannel.appendLine(`[Kollyx LSP] Failed to start: ${err.message}`);
  }
}

function activate(context) {
  outputChannel = vscode.window.createOutputChannel("Kollyx LSP");
  diagnosticCollection = vscode.languages.createDiagnosticCollection("kollyx");
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBarItem.command = "kollyx.restartLsp";
  statusBarItem.tooltip = "Kollyx Language Server (click to restart)";
  statusBarItem.show();

  context.subscriptions.push(outputChannel, diagnosticCollection, statusBarItem);

  // Document lifecycle sync
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((doc) => {
      if (client && client.initialized && doc.languageId === "kollyx") {
        client.sendNotification("textDocument/didOpen", {
          textDocument: {
            uri: doc.uri.toString(),
            languageId: "kollyx",
            version: doc.version,
            text: doc.getText()
          }
        });
      }
    }),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (client && client.initialized && e.document.languageId === "kollyx") {
        client.sendNotification("textDocument/didChange", {
          textDocument: {
            uri: e.document.uri.toString(),
            version: e.document.version
          },
          contentChanges: [{ text: e.document.getText() }]
        });
      }
    }),
    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (client && client.initialized && doc.languageId === "kollyx") {
        client.sendNotification("textDocument/didSave", {
          textDocument: { uri: doc.uri.toString() },
          text: doc.getText()
        });
      }
    }),
    vscode.workspace.onDidCloseTextDocument((doc) => {
      if (client && client.initialized && doc.languageId === "kollyx") {
        client.sendNotification("textDocument/didClose", {
          textDocument: { uri: doc.uri.toString() }
        });
      }
    })
  );

  // Completion Provider
  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      { language: "kollyx" },
      {
        async provideCompletionItems(document, position) {
          if (!client || !client.initialized) return [];
          const res = await client.sendRequest("textDocument/completion", {
            textDocument: { uri: document.uri.toString() },
            position: { line: position.line, character: position.character }
          });
          const list = Array.isArray(res) ? res : (res && res.items) || [];
          return list.map((item) => {
            const ci = new vscode.CompletionItem(item.label, toVscodeCompletionKind(item.kind));
            if (item.detail) ci.detail = item.detail;
            if (item.documentation) {
              ci.documentation =
                typeof item.documentation === "string"
                  ? item.documentation
                  : new vscode.MarkdownString(item.documentation.value || "");
            }
            if (item.insertText) {
              ci.insertText =
                item.insertTextFormat === 2
                  ? new vscode.SnippetString(item.insertText)
                  : item.insertText;
            }
            return ci;
          });
        }
      },
      "\\",
      ":",
      ".",
      '"',
      "@"
    )
  );

  // Hover Provider
  context.subscriptions.push(
    vscode.languages.registerHoverProvider(
      { language: "kollyx" },
      {
        async provideHover(document, position) {
          if (!client || !client.initialized) return null;
          const res = await client.sendRequest("textDocument/hover", {
            textDocument: { uri: document.uri.toString() },
            position: { line: position.line, character: position.character }
          });
          if (!res || !res.contents) return null;
          const md =
            typeof res.contents === "string"
              ? new vscode.MarkdownString(res.contents)
              : new vscode.MarkdownString(res.contents.value || "");
          md.isTrusted = true;
          return new vscode.Hover(md);
        }
      }
    )
  );

  // Restart command
  context.subscriptions.push(
    vscode.commands.registerCommand("kollyx.restartLsp", async () => {
      if (client) {
        client.stop();
        client = null;
      }
      diagnosticCollection.clear();
      await startClient(context);
    })
  );

  startClient(context);
}

function deactivate() {
  if (client) {
    client.stop();
    client = null;
  }
}

module.exports = { activate, deactivate };
