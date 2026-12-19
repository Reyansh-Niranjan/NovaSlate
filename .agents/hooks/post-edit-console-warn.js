#!/usr/bin/env node
/**
 * R2 Hook: post-edit-console-warn.js
 * Event: PostToolUse (matcher: write_to_file|edit_file)
 *
 * Checks edited JS/TS files for leftover `console.log(` calls.
 * Completely silent when clean. Emits compact stderr warning if found.
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";
import { getFilePath, readStdinJson, resolveTargetFile, resolveWorkspaceDir } from "./hook-utils.js";

const JS_TS_EXTS = new Set([".js", ".mjs", ".cjs", ".jsx", ".ts", ".mts", ".cts", ".tsx"]);

function main() {
  const payload = readStdinJson();
  const rawPath = getFilePath(payload);

  if (rawPath && !payload?.error) {
    const rootDir = resolveWorkspaceDir(payload);
    const target = resolveTargetFile(rawPath, rootDir);
    const ext = path.extname(target).toLowerCase();

    if (JS_TS_EXTS.has(ext) && fs.existsSync(target)) {
      try {
        const content = fs.readFileSync(target, "utf8");
        const lines = content.split(/\r?\n/);
        const hits = [];
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (/^\s*\/\//.test(line)) continue;
          if (/\bconsole\.log\s*\(/.test(line)) {
            hits.push(i + 1);
            if (hits.length >= 6) break;
          }
        }
        if (hits.length > 0) {
          process.stderr.write(
            `[R2 Console Warn] console.log() in ${path.basename(target)} (lines: ${hits.join(", ")}). Remove before commit.\n`
          );
        }
      } catch {
        // ignore unreadable files
      }
    }
  }

  process.stdout.write("{}\n");
}

main();
