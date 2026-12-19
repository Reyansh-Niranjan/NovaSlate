#!/usr/bin/env node
/**
 * R2 Hook: doc-file-warning.js
 * Event: PreToolUse (matcher: write_to_file|edit_file)
 *
 * Emits a soft, non-blocking warning when creating/editing random .md or .txt
 * files outside docs/, skills/, README*, or AGENTS*.
 * Zero external dependencies. Windows-safe.
 */

import path from "node:path";
import { getFilePath, readStdinJson, resolveTargetFile, resolveWorkspaceDir } from "./hook-utils.js";

const ALLOWED_BASENAME_RE = /^(readme|agents|claude|changelog|contributing|license|skill)(\..*)?$/i;
const ALLOWED_DIR_RE = /(?:^|\/)(docs|skills|\.agents|commands|specialists|engine\/rules|references)(?:\/|$)/i;

function main() {
  const payload = readStdinJson();
  const rawPath = getFilePath(payload);

  if (rawPath) {
    const rootDir = resolveWorkspaceDir(payload);
    const target = resolveTargetFile(rawPath, rootDir);
    const ext = path.extname(target).toLowerCase();

    if (ext === ".md" || ext === ".txt") {
      const rel = path.relative(rootDir, target).replace(/\\/g, "/");
      const base = path.basename(target);
      const isAllowedName = ALLOWED_BASENAME_RE.test(base);
      const isAllowedDir = ALLOWED_DIR_RE.test(rel);

      if (!isAllowedName && !isAllowedDir) {
        process.stderr.write(
          `[R2 Doc Warning] Writing "${rel || base}" outside docs/ or skills/. Prefer docs/ or in-chat responses to avoid stray markdown/text files.\n`
        );
      }
    }
  }

  process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
}

main();
