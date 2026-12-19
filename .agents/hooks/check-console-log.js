#!/usr/bin/env node
/**
 * R2 Hook: check-console-log.js
 * Event: Stop
 *
 * Audits git-modified JS/TS files at session stop for leftover `console.log(`.
 * Silent when clean or outside a git repo.
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { readStdinJson, resolveWorkspaceDir } from "./hook-utils.js";

const JS_TS_EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".mts", ".cts", ".tsx"]);

function getModifiedFiles(rootDir) {
  const files = new Set();
  for (const args of [["diff", "--name-only"], ["diff", "--cached", "--name-only"]]) {
    const res = spawnSync("git", args, {
      cwd: rootDir,
      encoding: "utf8",
      timeout: 4000,
    });
    if (res.status === 0 && res.stdout) {
      for (const line of res.stdout.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed) files.add(trimmed);
      }
    }
  }
  return [...files];
}

function main() {
  const payload = readStdinJson();
  const rootDir = resolveWorkspaceDir(payload);

  if (fs.existsSync(path.join(rootDir, ".git"))) {
    const modified = getModifiedFiles(rootDir);
    const flagged = [];

    for (const rel of modified.slice(0, 50)) {
      const ext = path.extname(rel).toLowerCase();
      if (!JS_TS_EXTS.has(ext)) continue;
      const abs = path.join(rootDir, rel);
      if (!fs.existsSync(abs)) continue;
      try {
        const stat = fs.statSync(abs);
        if (!stat.isFile() || stat.size > 512 * 1024) continue;
        const lines = fs.readFileSync(abs, "utf8").split(/\r?\n/);
        const hasLog = lines.some((l) => !/^\s*\/\//.test(l) && /\bconsole\.log\s*\(/.test(l));
        if (hasLog) flagged.push(rel.replace(/\\/g, "/"));
      } catch {
        // ignore unreadable file
      }
    }

    if (flagged.length > 0) {
      process.stderr.write(
        `[R2 Stop Check] console.log() left in modified files: ${flagged.slice(0, 5).join(", ")}${flagged.length > 5 ? ` (+${flagged.length - 5} more)` : ""}.\n`
      );
    }
  }

  process.stdout.write("{}\n");
}

main();
