#!/usr/bin/env node
/**
 * R2 Hook: pre-compact.js
 * Event: PreCompact (NOT wired in .agents/hooks.json)
 *
 * NOTE: Antigravity's `.agents/hooks.json` schema currently supports only:
 *   SessionStart, PreToolUse, PostToolUse, PreInvocation, PostInvocation, Stop.
 * `PreCompact` is NOT a valid event key in Antigravity's hooks.json schema and
 * would fail validation if registered there.
 *
 * This script is provided as a standalone/future-ready hook: when invoked with
 * stdin JSON, it persists a capped session snapshot to `.r2/session-state.json`
 * (read by `session-start.js`) and emits `{}` on stdout.
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function resolveWorkspaceDir(payload) {
  if (typeof payload?.cwd === "string" && payload.cwd && fs.existsSync(payload.cwd)) {
    return payload.cwd;
  }
  if (Array.isArray(payload?.workspacePaths) && payload.workspacePaths[0] && fs.existsSync(payload.workspacePaths[0])) {
    return payload.workspacePaths[0];
  }
  return process.cwd();
}

function detectGitBranch(rootDir) {
  try {
    const headPath = path.join(rootDir, ".git", "HEAD");
    if (!fs.existsSync(headPath)) return null;
    const head = fs.readFileSync(headPath, "utf8").trim();
    if (head.startsWith("ref: ")) {
      return head.slice(5).replace(/^refs\/heads\//, "");
    }
    return head.slice(0, 8);
  } catch {
    return null;
  }
}

function main() {
  const payload = readStdinJson();
  const rootDir = resolveWorkspaceDir(payload);
  const r2Dir = path.join(rootDir, ".r2");

  try {
    if (fs.existsSync(r2Dir)) {
      const snapshot = {
        updatedAt: new Date().toISOString(),
        conversationId: payload?.conversationId || null,
        modelName: payload?.modelName || null,
        branch: detectGitBranch(rootDir),
        summary: typeof payload?.lastUserInput === "string" ? payload.lastUserInput.slice(0, 200) : null,
      };
      fs.writeFileSync(path.join(r2Dir, "session-state.json"), JSON.stringify(snapshot, null, 2) + "\n", "utf8");
    }
  } catch {
    // Non-fatal: never block compaction
  }

  process.stdout.write("{}\n");
}

main();
