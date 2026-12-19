#!/usr/bin/env node
/**
 * R2 Hook: pre-bash-git-push-reminder.js
 * Event: PreToolUse (matcher: run_command)
 *
 * Prompts a pre-push review reminder before `git push` executes,
 * and escalates to `force_ask` on destructive `--force` / `-f` pushes.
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

function main() {
  const payload = readStdinJson();
  const cmd = getCommandLine(payload);

  if (!/(?:^|[;&|]\s*|\|\|\s*|&&\s*)git\s+push\b/i.test(cmd)) {
    process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
    return;
  }

  const isForce = /\s(--force|-f)(?:\s|$)/.test(cmd) && !/\s--force-with-lease\b/.test(cmd);
  if (isForce) {
    process.stdout.write(
      JSON.stringify({
        decision: "force_ask",
        reason:
          "[R2 Push Guard] Destructive `git push --force` detected. Prefer `--force-with-lease`, and verify target branch, diff, and that no shared history is overwritten.",
      }) + "\n"
    );
    return;
  }

  process.stdout.write(
    JSON.stringify({
      decision: "ask",
      reason:
        "[R2 Push Reminder] Before pushing: verify `git status`/`git diff` are clean, tests/build passed, and no secrets or unintended files are included.",
    }) + "\n"
  );
}

main();
