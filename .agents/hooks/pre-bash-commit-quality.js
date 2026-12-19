#!/usr/bin/env node
/**
 * R2 Hook: pre-bash-commit-quality.js
 * Event: PreToolUse (matcher: run_command)
 *
 * Checks `git commit` commands for message quality and risky flags (--no-verify).
 * Zero external dependencies. Windows-safe. Reads JSON from stdin, writes JSON to stdout.
 */

import fs from "node:fs";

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

function extractCommitMessage(cmd) {
  // Match -m "..." or -m '...' or --message="..." or --message='...'
  const patterns = [
    /(?:^|\s)(?:-m|--message)\s+"((?:[^"\\]|\\.)*)"/,
    /(?:^|\s)(?:-m|--message)\s+'((?:[^'\\]|\\.)*)'/,
    /(?:^|\s)--message="((?:[^"\\]|\\.)*)"/,
    /(?:^|\s)--message='((?:[^'\\]|\\.)*)'/,
    /(?:^|\s)(?:-m|--message)=([^\s"']+)/,
    /(?:^|\s)-m([^\s"']+)/,
  ];
  for (const re of patterns) {
    const m = cmd.match(re);
    if (m) return m[1];
  }
  return null;
}

function isTrivialMessage(msg) {
  const normalized = msg.trim().toLowerCase();
  if (normalized.length < 5) return true;
  const trivial = new Set([
    "wip",
    "fix",
    "fixes",
    "fixed",
    "test",
    "tests",
    "update",
    "updates",
    "updated",
    "changes",
    "change",
    "misc",
    "asdf",
    "temp",
    "tmp",
    "commit",
    "stuff",
    "minor",
    "cleanup",
    "done",
    "ok",
  ]);
  return trivial.has(normalized);
}

function main() {
  const payload = readStdinJson();
  const cmd = getCommandLine(payload);

  // Only inspect commands that invoke `git commit`
  if (!/(?:^|[;&|]\s*|\|\|\s*|&&\s*)git\s+commit\b/i.test(cmd)) {
    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
    return;
  }

  // Warn on --no-verify / -n bypass
  if (/\s(--no-verify|-n)(?:\s|$)/.test(cmd)) {
    process.stdout.write(
      JSON.stringify({
        decision: "ask",
        reason:
          "[R2 Commit Quality] Detected `--no-verify` / `-n`, which skips git pre-commit hooks. Confirm you intend to bypass local checks.",
      }) + "\n"
    );
    return;
  }

  // Allow --amend --no-edit or -F / --file without inline -m
  if (/\s--no-edit\b/.test(cmd) || /\s(?:-F|--file)(?:\s|=)/.test(cmd)) {
    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
    return;
  }

  const msg = extractCommitMessage(cmd);
  if (msg === null) {
    // Interactive commit or flag combination without inline -m
    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
    return;
  }

  const trimmed = msg.trim();
  if (!trimmed || isTrivialMessage(trimmed)) {
    process.stdout.write(
      JSON.stringify({
        decision: "deny",
        reason:
          `[R2 Commit Quality] Commit message "${trimmed}" is too vague or short. Use a clear, descriptive message (e.g., "feat: add user session timeout").`,
      }) + "\n"
    );
    return;
  }

  const firstLine = trimmed.split(/\r?\n/)[0];
  if (firstLine.length > 100) {
    process.stdout.write(
      JSON.stringify({
        decision: "ask",
        reason:
          `[R2 Commit Quality] Commit subject is ${firstLine.length} chars (recommended <= 72). Proceed anyway?`,
      }) + "\n"
    );
    return;
  }

  process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
}

main();
