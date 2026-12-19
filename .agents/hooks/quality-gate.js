#!/usr/bin/env node
/**
 * R2 Hook: quality-gate.js
 * Event: PostToolUse (matcher: write_to_file|edit_file)
 *
 * Records just-written file metadata in .r2/session-reads.json (for pre-read-guard.js)
 * and checks for merge conflict markers, hardcoded secret patterns, or invalid JSON.
 * Completely silent when clean. Emits compact stderr warning on issues.
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";
import {
  getFilePath,
  getSessionKey,
  isCodeFile,
  normalizePathKey,
  readSessionReads,
  readStdinJson,
  resolveTargetFile,
  resolveWorkspaceDir,
  writeSessionReads,
} from "./hook-utils.js";

const SECRET_PATTERNS = [
  { re: /\bsk-[A-Za-z0-9_-]{24,}\b/, label: "API secret key (sk-...)" },
  { re: /\bghp_[A-Za-z0-9]{30,}\b/, label: "GitHub PAT (ghp_...)" },
  { re: /\bAKIA[0-9A-Z]{16}\b/, label: "AWS access key (AKIA...)" },
  { re: /-----BEGIN (?:RSA|EC|OPENSSH|PGP) PRIVATE KEY-----/, label: "Private key block" },
];

const CONFLICT_RE = /^(?:<<<<<<<\s|=======\s*$|>>>>>>>\s)/m;

function main() {
  const payload = readStdinJson();
  const rawPath = getFilePath(payload);

  if (rawPath && !payload?.error) {
    const rootDir = resolveWorkspaceDir(payload);
    const target = resolveTargetFile(rawPath, rootDir);

    if (fs.existsSync(target)) {
      try {
        const stat = fs.statSync(target);
        if (stat.isFile()) {
          // Record just-written file in .r2/session-reads.json (scoped per session)
          const key = normalizePathKey(target, rootDir);
          const sessionKey = getSessionKey(payload);
          const state = readSessionReads(rootDir, sessionKey);
          const now = Date.now();
          state.written[key] = { mtimeMs: stat.mtimeMs, at: now };
          if (isCodeFile(target)) {
            state.lastCodeWriteAt = now;
          }
          writeSessionReads(rootDir, state, sessionKey);

          if (stat.size <= 512 * 1024) {
            const content = fs.readFileSync(target, "utf8");
            const issues = [];

            if (CONFLICT_RE.test(content)) {
              issues.push("unresolved merge conflict markers");
            }
            for (const { re, label } of SECRET_PATTERNS) {
              if (re.test(content)) {
                issues.push(`potential ${label}`);
                break;
              }
            }
            if (path.extname(target).toLowerCase() === ".json") {
              try {
                JSON.parse(content);
              } catch (err) {
                issues.push(`invalid JSON (${err.message})`);
              }
            }

            if (issues.length > 0) {
              process.stderr.write(
                `[R2 Quality Gate] ${path.basename(target)}: ${issues.join("; ")}.\n`
              );
            }
          }
        }
      } catch {
        // ignore unreadable files
      }
    }
  }

  process.stdout.write("{}\n");
}

main();
