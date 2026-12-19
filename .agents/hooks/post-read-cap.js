#!/usr/bin/env node
/**
 * R2 Hook: post-read-cap.js
 * Event: PostToolUse (matcher: read_file|view_file|grep_search|list_dir|find_by_name)
 *
 * Checks read/search tool output size. Silent when <=250 lines and <=12KB.
 * Emits a compact stderr warning when output exceeds either threshold.
 * Zero external dependencies. Windows-safe.
 */

import {
  extractToolOutputText,
  getFilePath,
  getSessionKey,
  getToolName,
  readSessionReads,
  readStdinJson,
  recordSkillRead,
  resolveTargetFile,
  resolveWorkspaceDir,
  writeSessionReads,
} from "./hook-utils.js";

const MAX_LINES = 250;
const MAX_BYTES = 12 * 1024;

function main() {
  const payload = readStdinJson();
  const tool = getToolName(payload) || "read/search";
  const rawPath = getFilePath(payload);
  if (rawPath && /^(read_file|view_file)$/i.test(tool)) {
    const rootDir = resolveWorkspaceDir(payload);
    const target = resolveTargetFile(rawPath, rootDir);
    const sessionKey = getSessionKey(payload);
    const state = readSessionReads(rootDir, sessionKey);
    if (recordSkillRead(state, target)) {
      writeSessionReads(rootDir, state, sessionKey);
    }
  }

  const text = extractToolOutputText(payload);

  if (text) {
    const bytes = Buffer.byteLength(text, "utf8");
    const lines = text.split(/\r?\n/).length;

    if (lines > MAX_LINES || bytes > MAX_BYTES) {
      const kb = (bytes / 1024).toFixed(1);
      process.stderr.write(
        `[R2 Read Cap] ${tool} returned ${lines} lines (${kb}KB > 250L/12KB). Use narrower StartLine/EndLine or more specific patterns next time.\n`
      );
    }
  }

  process.stdout.write("{}\n");
}

main();
