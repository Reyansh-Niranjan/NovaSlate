#!/usr/bin/env node
/**
 * R2 Hook: gateguard-fact-force.js
 * Event: PreToolUse (matcher: run_command)
 *
 * Guards destructive shell operations (rm -rf, git reset --hard, git clean -fd,
 * Remove-Item -Recurse -Force, DROP TABLE, etc.) with deny or force_ask.
 * Zero external dependencies. Windows-safe.
 */

import { getCommandLine, readStdinJson } from "./hook-utils.js";

const CATASTROPHIC_PATTERNS = [
  /(?:^|\s)rm\s+-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*\s+(?:\/(?:\s|$|\*)|~(?:\s|$|\/)|[A-Za-z]:\\(?:\s|$|\*))/i,
  /(?:^|\s)rm\s+-[a-zA-Z]*f[a-zA-Z]*r[a-zA-Z]*\s+(?:\/(?:\s|$|\*)|~(?:\s|$|\/)|[A-Za-z]:\\(?:\s|$|\*))/i,
  /\bRemove-Item\b[^\r\n]*-Recurse[^\r\n]*\s+[A-Za-z]:\\(?:\s|$|\*)/i,
  /(?:^|[;&|]\s*)(?:mkfs(?:\.[a-z0-9]+)?|format\s+[A-Za-z]:)\b/i,
];

const DESTRUCTIVE_PATTERNS = [
  {
    re: /(?:^|[;&|]\s*|\|\|\s*|&&\s*)rm\s+(?:-[a-zA-Z]*(?:r[a-zA-Z]*f|f[a-zA-Z]*r)[a-zA-Z]*|--recursive[^\r\n]*--force|--force[^\r\n]*--recursive)\b/i,
    label: "rm -rf",
  },
  {
    re: /\bRemove-Item\b[^\r\n]*(?:-Recurse[^\r\n]*-Force|-Force[^\r\n]*-Recurse)/i,
    label: "Remove-Item -Recurse -Force",
  },
  {
    re: /(?:^|[;&|]\s*)(?:rmdir|rd)\s+\/s\s+\/q\b|(?:^|[;&|]\s*)del\s+\/[a-zA-Z]*s[a-zA-Z]*\s+\/[a-zA-Z]*q/i,
    label: "recursive forced Windows delete",
  },
  {
    re: /\bgit\s+reset\s+--hard\b/i,
    label: "git reset --hard",
  },
  {
    re: /\bgit\s+clean\s+-[a-zA-Z]*f/i,
    label: "git clean -f",
  },
  {
    re: /\bgit\s+(?:checkout\s+--\s+\.|restore\s+\.)(?:\s|$)/i,
    label: "git discard all working tree changes",
  },
  {
    re: /\bgit\s+branch\s+-D\b/,
    label: "git branch -D",
  },
  {
    re: /\b(?:DROP\s+(?:TABLE|DATABASE|SCHEMA)|TRUNCATE\s+TABLE)\b/i,
    label: "destructive SQL statement",
  },
];

function main() {
  const payload = readStdinJson();
  const cmd = getCommandLine(payload);

  if (!cmd) {
    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
    return;
  }

  for (const re of CATASTROPHIC_PATTERNS) {
    if (re.test(cmd)) {
      process.stdout.write(
        JSON.stringify({
          decision: "deny",
          reason: "[R2 GateGuard] Catastrophic root/drive deletion command blocked.",
        }) + "\n"
      );
      return;
    }
  }

  for (const { re, label } of DESTRUCTIVE_PATTERNS) {
    if (re.test(cmd)) {
      process.stdout.write(
        JSON.stringify({
          decision: "force_ask",
          reason: `[R2 GateGuard] Destructive operation detected (${label}). Confirm target path/scope and that no uncommitted work will be lost.`,
        }) + "\n"
      );
      return;
    }
  }

  process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
}

main();
