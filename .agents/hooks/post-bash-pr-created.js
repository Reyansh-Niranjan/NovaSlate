#!/usr/bin/env node
/**
 * R2 Hook: post-bash-pr-created.js
 * Event: PostToolUse (matcher: run_command)
 *
 * Detects `gh pr create` commands, extracts any GitHub PR URL from available
 * output/transcript context, and prints a concise review hint to stderr while
 * returning valid `{}` JSON on stdout (preserving original tool output).
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";

const PR_URL_RE = /https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+/;

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function getCommandLine(payload) {
  const args = payload?.toolCall?.args || payload?.tool_input || {};
  return String(args.CommandLine || args.commandLine || args.command || "");
}

function extractPrUrlFromPayload(payload) {
  const candidates = [
    payload?.toolOutput,
    payload?.output,
    payload?.result,
    payload?.stdout,
    payload?.toolResult,
  ];
  for (const c of candidates) {
    if (typeof c === "string") {
      const m = c.match(PR_URL_RE);
      if (m) return m[0];
    } else if (c && typeof c === "object") {
      const m = JSON.stringify(c).match(PR_URL_RE);
      if (m) return m[0];
    }
  }

  // Fallback: inspect tail of transcriptPath if provided
  const transcriptPath = payload?.transcriptPath;
  if (typeof transcriptPath === "string" && transcriptPath && fs.existsSync(transcriptPath)) {
    try {
      const stat = fs.statSync(transcriptPath);
      const readSize = Math.min(stat.size, 16384);
      const fd = fs.openSync(transcriptPath, "r");
      const buf = Buffer.alloc(readSize);
      fs.readSync(fd, buf, 0, readSize, Math.max(0, stat.size - readSize));
      fs.closeSync(fd);
      const m = buf.toString("utf8").match(PR_URL_RE);
      if (m) return m[0];
    } catch {
      // ignore unreadable transcript
    }
  }

  return null;
}

function main() {
  const payload = readStdinJson();
  const cmd = getCommandLine(payload);

  if (/(?:^|[;&|]\s*|\|\|\s*|&&\s*)gh\s+pr\s+create\b/i.test(cmd) && !payload?.error) {
    const prUrl = extractPrUrlFromPayload(payload);
    if (prUrl) {
      process.stderr.write(
        `[R2 PR Hook] PR created: ${prUrl}\n` +
          `[R2 PR Hook] Review hint: Run \`gh pr view --web\` or \`gh pr checks --watch\` to verify CI and diff.\n`
      );
    } else {
      process.stderr.write(
        `[R2 PR Hook] \`gh pr create\` completed.\n` +
          `[R2 PR Hook] Review hint: Run \`gh pr view\` to inspect the PR URL, CI checks, and diff.\n`
      );
    }
  }

  process.stdout.write("{}\n");
}

main();
