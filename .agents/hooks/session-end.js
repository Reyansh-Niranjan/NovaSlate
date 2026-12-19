#!/usr/bin/env node
/**
 * R2 Hook: session-end.js
 * Event: Stop
 *
 * Saves a lightweight `.r2/session-state.json` snapshot at session stop
 * (metadata only — never stores user prompts or prior-session notes).
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";
import {
  detectGitBranch,
  getSessionKey,
  readSessionReads,
  readStdinJson,
  resolveWorkspaceDir,
  writeJsonSafe,
} from "./hook-utils.js";

function main() {
  const payload = readStdinJson();
  const rootDir = resolveWorkspaceDir(payload);
  const r2Dir = path.join(rootDir, ".r2");

  try {
    if (fs.existsSync(r2Dir)) {
      const readsState = readSessionReads(rootDir, getSessionKey(payload));
      const snapshot = {
        updatedAt: new Date().toISOString(),
        conversationId: payload?.conversationId || null,
        modelName: payload?.modelName || null,
        branch: detectGitBranch(rootDir),
        toolCalls: readsState.toolCalls || 0,
      };
      writeJsonSafe(path.join(r2Dir, "session-state.json"), snapshot);
    }
  } catch {
    // Non-fatal: never block Stop
  }

  process.stdout.write("{}\n");
}

main();
