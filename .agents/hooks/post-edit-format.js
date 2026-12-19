#!/usr/bin/env node
/**
 * R2 Hook: post-edit-format.js
 * Event: PostToolUse (matcher: write_to_file|edit_file)
 *
 * Auto-formats the edited file if a local project formatter (Biome or Prettier)
 * is installed. Completely silent when clean or when no local formatter exists.
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { getFilePath, readStdinJson, resolveTargetFile, resolveWorkspaceDir } from "./hook-utils.js";

const FORMATTABLE_EXTS = new Set([
  ".js",
  ".mjs",
  ".cjs",
  ".jsx",
  ".ts",
  ".mts",
  ".cts",
  ".tsx",
  ".json",
  ".css",
  ".scss",
  ".html",
]);

function findProjectRoot(startDir) {
  let dir = startDir;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, "package.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return startDir;
}

function runFormatter(projectRoot, target) {
  const prettierEntry = path.join(projectRoot, "node_modules", "prettier", "bin", "prettier.cjs");
  if (fs.existsSync(prettierEntry)) {
    return spawnSync(process.execPath, [prettierEntry, "--write", target], {
      cwd: projectRoot,
      encoding: "utf8",
      timeout: 8000,
    });
  }

  const binExt = process.platform === "win32" ? ".cmd" : "";
  const biomeBin = path.join(projectRoot, "node_modules", ".bin", `biome${binExt}`);
  if (fs.existsSync(biomeBin)) {
    return spawnSync(biomeBin, ["format", "--write", target], {
      cwd: projectRoot,
      encoding: "utf8",
      timeout: 8000,
      shell: process.platform === "win32",
    });
  }

  const prettierBin = path.join(projectRoot, "node_modules", ".bin", `prettier${binExt}`);
  if (fs.existsSync(prettierBin)) {
    return spawnSync(prettierBin, ["--write", target], {
      cwd: projectRoot,
      encoding: "utf8",
      timeout: 8000,
      shell: process.platform === "win32",
    });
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

    if (FORMATTABLE_EXTS.has(ext) && fs.existsSync(target)) {
      const projectRoot = findProjectRoot(path.dirname(target));
      const res = runFormatter(projectRoot, target);
      if (res && res.status !== 0) {
        const errText = (res.stderr || res.stdout || "").trim().split(/\r?\n/).slice(0, 4).join(" | ");
        if (errText) {
          process.stderr.write(`[R2 Format Error] ${path.basename(target)}: ${errText.slice(0, 300)}\n`);
        }
      }
    }
  }

  process.stdout.write("{}\n");
}

main();
