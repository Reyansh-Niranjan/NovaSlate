#!/usr/bin/env node
/**
 * R2 Hook: suggest-compact.js
 * Event: PreToolUse (matcher: edit_file|write_to_file|run_command|read_file|view_file)
 *
 * Counts tool calls in .r2/session-reads.json (or temp fallback) and emits a
 * non-blocking /compact reminder every 20 calls.
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import {
  getSessionKey,
  readJsonSafe,
  readSessionReads,
  readStdinJson,
  resolveWorkspaceDir,
  writeJsonSafe,
  writeSessionReads,
} from "./hook-utils.js";

const COMPACT_INTERVAL = 20;

function incrementCounter(rootDir, payload) {
  const r2Dir = path.join(rootDir, ".r2");
  const sessionKey = getSessionKey(payload);
  if (fs.existsSync(r2Dir)) {
    const state = readSessionReads(rootDir, sessionKey);
    state.toolCalls = (state.toolCalls || 0) + 1;
    writeSessionReads(rootDir, state, sessionKey);
    return state.toolCalls;
  }

  const key = sessionKey !== "default" ? sessionKey : rootDir;
  const hash = crypto.createHash("sha1").update(String(key)).digest("hex").slice(0, 12);
  const tmpFile = path.join(os.tmpdir(), `r2-compact-${hash}.json`);
  const data = readJsonSafe(tmpFile) || { toolCalls: 0 };
  data.toolCalls = (data.toolCalls || 0) + 1;
  writeJsonSafe(tmpFile, data);
  return data.toolCalls;
}

function main() {
  const payload = readStdinJson();
  const rootDir = resolveWorkspaceDir(payload);
  const count = incrementCounter(rootDir, payload);

  if (count > 0 && count % COMPACT_INTERVAL === 0) {
    process.stderr.write(
      `[R2 Compact Hint] ${count} tool calls reached in this session. Consider running /compact if context is growing large.\n`
    );
  }

  process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
}

main();
