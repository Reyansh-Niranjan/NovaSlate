#!/usr/bin/env node
/**
 * R2 Hook: post-bash-build-complete.js
 * Event: PostToolUse (matcher: run_command)
 *
 * Inspects build/test/lint commands. Completely silent when passing/clean.
 * Emits a compact error summary to stderr only when a build/test fails.
 * Zero external dependencies. Windows-safe.
 */

import {
  extractToolOutputText,
  getCommandLine,
  getSessionKey,
  readSessionReads,
  readStdinJson,
  resolveWorkspaceDir,
  writeSessionReads,
} from "./hook-utils.js";

const BUILD_TEST_RE =
  /(?:^|[;&|]\s*|\|\|\s*|&&\s*)(?:(?:npm|pnpm|yarn|bun)\s+(?:run\s+)?(?:build|test|lint|typecheck|check)|(?:npx\s+)?(?:tsc|vite\s+build|next\s+build|vitest|jest|playwright\s+test)|cargo\s+(?:build|test|check)|go\s+(?:build|test)|pytest\b)/i;

function main() {
  const payload = readStdinJson();
  const rootDir = resolveWorkspaceDir(payload);
  const sessionKey = getSessionKey(payload);
  const state = readSessionReads(rootDir, sessionKey);
  state.lastRunCommandAt = Date.now();
  writeSessionReads(rootDir, state, sessionKey);

  const cmd = getCommandLine(payload);

  if (cmd && BUILD_TEST_RE.test(cmd)) {
    const exitCode = payload?.exitCode ?? payload?.exit_code ?? payload?.toolResult?.exitCode ?? null;
    const hasError = Boolean(payload?.error) || (typeof exitCode === "number" && exitCode !== 0);

    if (hasError) {
      const output = extractToolOutputText(payload);
      const errLines = output
        .split(/\r?\n/)
        .filter((l) => /error|fail|exception|fatal/i.test(l))
        .slice(0, 5);
      const summary =
        errLines.length > 0
          ? errLines.join(" | ").slice(0, 400)
          : String(payload?.error || `exit code ${exitCode}`);
      process.stderr.write(`[R2 Build/Test Failed] ${summary}\n`);
    }
  }

  process.stdout.write("{}\n");
}

main();
