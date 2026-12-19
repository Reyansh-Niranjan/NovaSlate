#!/usr/bin/env node
/**
 * R2 Hook: pre-read-guard.js
 * Event: PreToolUse (matcher: read_file|view_file|grep_search|list_dir|find_by_name)
 *
 * Read-optimization gate:
 * - Blocks junk directories (node_modules, .git/objects, dist, build, .next, coverage, __pycache__)
 * - Blocks lockfiles & minified/source-map files
 * - Blocks re-reading the exact same line slice or a just-written file via .r2/session-reads.json
 * - Requires line ranges (StartLine/EndLine) on files >250 lines
 *
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";
import {
  getFilePath,
  getSessionKey,
  getToolArgs,
  getToolName,
  normalizePathKey,
  readSessionReads,
  readStdinJson,
  recordSkillRead,
  resolveTargetFile,
  resolveWorkspaceDir,
  writeSessionReads,
} from "./hook-utils.js";

const MAX_FULL_READ_LINES = 250;
const MAX_STAT_READ_BYTES = 2 * 1024 * 1024; // 2MB

const LOCKFILE_NAMES = new Set([
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lockb",
  "bun.lock",
  "cargo.lock",
  "poetry.lock",
  "composer.lock",
  "gemfile.lock",
  "go.sum",
  "flake.lock",
]);

const JUNK_DIR_SEGMENTS = [
  "/node_modules/",
  "/.git/",
  "/dist/",
  "/build/",
  "/.next/",
  "/coverage/",
  "/__pycache__/",
  "/.venv/",
  "/venv/",
  "/.turbo/",
  "/target/",
];

function allow() {
  process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
}

function deny(reason) {
  process.stdout.write(JSON.stringify({ decision: "deny", reason }) + "\n");
}

function isJunkPath(filePath) {
  const norm = filePath.replace(/\\/g, "/").toLowerCase();
  const base = path.posix.basename(norm);
  if (LOCKFILE_NAMES.has(base)) {
    return `Lockfile "${base}" is blocked to save context tokens. Check package.json or manifest files instead.`;
  }
  if (base.endsWith(".min.js") || base.endsWith(".min.css") || base.endsWith(".map") || base.endsWith(".bundle.js")) {
    return `Generated/minified asset "${base}" is blocked to save context tokens.`;
  }
  const padded = norm.endsWith("/") ? norm : norm + "/";
  for (const seg of JUNK_DIR_SEGMENTS) {
    if (padded.includes(seg)) {
      return `Junk/vendor directory "${seg.replace(/\//g, "")}" is blocked. Target source files directly.`;
    }
  }
  return null;
}

function countLinesFast(filePath) {
  const fd = fs.openSync(filePath, "r");
  try {
    const buf = Buffer.allocUnsafe(65536);
    let lines = 1;
    let bytesRead;
    let totalBytes = 0;
    while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      totalBytes += bytesRead;
      for (let i = 0; i < bytesRead; i++) {
        if (buf[i] === 10) lines++;
      }
      if (lines > MAX_FULL_READ_LINES) {
        return { lines, exceeded: true, totalBytes };
      }
    }
    return { lines, exceeded: false, totalBytes };
  } finally {
    fs.closeSync(fd);
  }
}

function main() {
  const payload = readStdinJson();
  const toolName = getToolName(payload);
  const rawPath = getFilePath(payload);

  if (!rawPath) {
    allow();
    return;
  }

  const rootDir = resolveWorkspaceDir(payload);
  const target = resolveTargetFile(rawPath, rootDir);
  const junkReason = isJunkPath(target);
  if (junkReason) {
    deny(`[R2 Read Guard] ${junkReason}`);
    return;
  }

  // For directory/search tools, junk path check is sufficient
  if (toolName && !/^(read_file|view_file)$/i.test(toolName)) {
    allow();
    return;
  }

  let stat;
  try {
    if (!fs.existsSync(target)) {
      allow();
      return;
    }
    stat = fs.statSync(target);
    if (!stat.isFile()) {
      allow();
      return;
    }
  } catch {
    allow();
    return;
  }

  const args = getToolArgs(payload);
  const startLine = args.StartLine ?? args.start_line ?? args.startLine ?? null;
  const endLine = args.EndLine ?? args.end_line ?? args.endLine ?? null;
  const hasByteOffset = args.ByteOffset !== undefined || args.offset !== undefined || args.limit !== undefined;
  const hasRange = startLine !== null || endLine !== null || hasByteOffset;
  const sliceKey = startLine !== null || endLine !== null
    ? `${startLine ?? 1}:${endLine ?? "EOF"}`
    : hasByteOffset
      ? `offset:${args.ByteOffset ?? args.offset ?? 0}:${args.limit ?? ""}`
      : "FULL";

  const key = normalizePathKey(target, rootDir);
  const sessionKey = getSessionKey(payload);
  const state = readSessionReads(rootDir, sessionKey);

  const writtenEntry = state.written[key];
  const wasWrittenInSession = Boolean(writtenEntry);
  const readEntry = state.reads[key];

  // 1. Soft-warn only when repeating an identical full-file read with no edits in between.
  // Never hard-deny when edited/written in session or when StartLine/EndLine (or range) is specified.
  const editedSinceLastRead =
    wasWrittenInSession && (!readEntry || (writtenEntry.at || 0) > (readEntry.at || 0));
  if (
    !hasRange &&
    !editedSinceLastRead &&
    readEntry &&
    Math.abs((readEntry.mtimeMs || 0) - stat.mtimeMs) < 1000 &&
    Array.isArray(readEntry.slices) &&
    readEntry.slices.includes(sliceKey)
  ) {
    process.stderr.write(
      `[R2 Read Guard] Warning: repeating identical full-file read of "${path.basename(target)}" with no edits in between.\n`
    );
  }

  // 2. Require line ranges on unedited files >250 lines
  if (!hasRange && !wasWrittenInSession) {
    if (stat.size > MAX_STAT_READ_BYTES) {
      deny(
        `[R2 Read Guard] "${path.basename(target)}" is ${(stat.size / 1024).toFixed(0)}KB. Specify StartLine/EndLine (e.g. 1-150) instead of reading the whole file.`
      );
      return;
    }
    try {
      const { lines, exceeded } = countLinesFast(target);
      if (exceeded || lines > MAX_FULL_READ_LINES) {
        deny(
          `[R2 Read Guard] "${path.basename(target)}" has >${MAX_FULL_READ_LINES} lines. Specify StartLine and EndLine to read a targeted slice.`
        );
        return;
      }
    } catch {
      // If unreadable, let the tool handle it
    }
  }

  // Record this read slice
  const prevSlices =
    readEntry && Math.abs((readEntry.mtimeMs || 0) - stat.mtimeMs) < 1000 && Array.isArray(readEntry.slices)
      ? readEntry.slices
      : [];
  if (!prevSlices.includes(sliceKey)) {
    prevSlices.push(sliceKey);
  }
  state.reads[key] = {
    slices: prevSlices.slice(-20),
    mtimeMs: stat.mtimeMs,
    at: Date.now(),
  };
  recordSkillRead(state, target);
  writeSessionReads(rootDir, state, sessionKey);

  allow();
}

main();
