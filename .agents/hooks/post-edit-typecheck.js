#!/usr/bin/env node
/**
 * R2 Hook: post-edit-typecheck.js
 * Event: PostToolUse (matcher: write_to_file|edit_file)
 *
 * Runs local `tsc --noEmit` when editing TypeScript files in a project with
 * tsconfig.json and local typescript installed. Silent when passing or not a TS project.
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { getFilePath, readStdinJson, resolveTargetFile, resolveWorkspaceDir } from "./hook-utils.js";

const TS_EXTS = new Set([".ts", ".tsx", ".mts", ".cts"]);

function findTsRoot(startDir) {
  let dir = startDir;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, "tsconfig.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function main() {
  const payload = readStdinJson();
  const rawPath = getFilePath(payload);

  if (rawPath && !payload?.error) {
    const rootDir = resolveWorkspaceDir(payload);
    const target = resolveTargetFile(rawPath, rootDir);
    const ext = path.extname(target).toLowerCase();

    if (TS_EXTS.has(ext) && fs.existsSync(target)) {
      const tsRoot = findTsRoot(path.dirname(target));
      if (tsRoot) {
        const tscEntry = path.join(tsRoot, "node_modules", "typescript", "bin", "tsc");
        if (fs.existsSync(tscEntry)) {
          const res = spawnSync(process.execPath, [tscEntry, "--noEmit", "--pretty", "false"], {
            cwd: tsRoot,
            encoding: "utf8",
            timeout: 12000,
          });
          if (res.status !== 0) {
            const output = (res.stdout || res.stderr || "").trim();
            const rel = path.relative(tsRoot, target).replace(/\\/g, "/");
            const allLines = output.split(/\r?\n/).filter(Boolean);
            const fileLines = allLines.filter((l) => l.replace(/\\/g, "/").includes(rel));
            const shown = (fileLines.length > 0 ? fileLines : allLines).slice(0, 5);
            if (shown.length > 0) {
              process.stderr.write(`[R2 TypeCheck] ${shown.join("\n").slice(0, 800)}\n`);
            }
          }
        }
      }
    }
  }

  process.stdout.write("{}\n");
}

main();
