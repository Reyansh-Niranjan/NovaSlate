#!/usr/bin/env node
/**
 * R2 Hook: pre-bash-tmux-reminder.js
 * Event: PreToolUse (matcher: run_command)
 *
 * Windows-safe hint when launching long-running dev servers or file watchers:
 * advises using Antigravity's IsDaemon: true / background task or a separate
 * Windows Terminal tab instead of blocking the shell.
 * Zero external dependencies. Windows-safe.
 */

import { getCommandLine, readStdinJson } from "./hook-utils.js";

const LONG_RUNNING_RE =
  /(?:^|[;&|]\s*|\|\|\s*|&&\s*)(?:(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:dev|start|preview|watch)|(?:npx\s+)?(?:next|nuxt|astro|remix)\s+dev|(?:npx\s+)?vite(?:\s|$)|uvicorn\b|flask\s+run\b|python(?:\d)?\s+-m\s+http\.server\b|python(?:\d)?\s+manage\.py\s+runserver\b|cargo\s+watch\b|nodemon\b|tsx\s+watch\b|ts-node-dev\b)/i;

function main() {
  const payload = readStdinJson();
  const cmd = getCommandLine(payload);

  const isDockerUp =
    /\bdocker(?:\s+compose|-compose)\s+up\b/i.test(cmd) && !/\s(?:-d|--detach)\b/.test(cmd);

  if (cmd && (LONG_RUNNING_RE.test(cmd) || isDockerUp)) {
    const preview = cmd.length > 60 ? cmd.slice(0, 57) + "..." : cmd;
    process.stderr.write(
      `[R2 Server Hint] "${preview}" is a long-running process. On Windows/Antigravity, run with IsDaemon: true (WaitMsBeforeAsync: 500) or in a separate Windows Terminal tab so the shell does not hang.\n`
    );
  }

  process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
}

main();
