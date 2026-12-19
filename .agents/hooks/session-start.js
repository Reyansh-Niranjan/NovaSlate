#!/usr/bin/env node
/**
 * R2 Hook: session-start.js
 * Event: SessionStart
 *
 * Detects package manager (npm/pnpm/yarn/bun), workspace stack fingerprint,
 * and git branch, injecting a concise 1-line systemMessage at session startup.
 * Cache-safe prefix invariant: NEVER include dynamic timestamps, session IDs,
 * or changing counters in the injected systemMessage so prompt caching stays intact.
 * Never injects prior session notes or old prompts.
 * Zero external dependencies. Windows-safe. Reads JSON from stdin, writes JSON to stdout.
 */

import fs from "node:fs";
import path from "node:path";

const MAX_MESSAGE_CHARS = 500;

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function resolveWorkspaceDir(payload) {
  if (typeof payload?.cwd === "string" && payload.cwd && fs.existsSync(payload.cwd)) {
    return payload.cwd;
  }
  if (Array.isArray(payload?.workspacePaths) && payload.workspacePaths[0] && fs.existsSync(payload.workspacePaths[0])) {
    return payload.workspacePaths[0];
  }
  return process.cwd();
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function detectPackageManager(rootDir, pkg) {
  if (fs.existsSync(path.join(rootDir, "bun.lockb")) || fs.existsSync(path.join(rootDir, "bun.lock"))) {
    return "bun";
  }
  if (fs.existsSync(path.join(rootDir, "pnpm-lock.yaml"))) {
    return "pnpm";
  }
  if (fs.existsSync(path.join(rootDir, "yarn.lock"))) {
    return "yarn";
  }
  if (fs.existsSync(path.join(rootDir, "package-lock.json"))) {
    return "npm";
  }
  if (typeof pkg?.packageManager === "string") {
    const pm = pkg.packageManager.split("@")[0].trim();
    if (["npm", "pnpm", "yarn", "bun"].includes(pm)) return pm;
  }
  if (pkg) return "npm (no lockfile)";
  return "none";
}

function detectStack(rootDir, pkg) {
  const stack = [];
  if (pkg) stack.push("Node.js");
  if (fs.existsSync(path.join(rootDir, "tsconfig.json"))) stack.push("TypeScript");
  if (fs.existsSync(path.join(rootDir, "pyproject.toml")) || fs.existsSync(path.join(rootDir, "requirements.txt"))) {
    stack.push("Python");
  }
  if (fs.existsSync(path.join(rootDir, "Cargo.toml"))) stack.push("Rust");
  if (fs.existsSync(path.join(rootDir, "go.mod"))) stack.push("Go");

  const deps = { ...(pkg?.dependencies || {}), ...(pkg?.devDependencies || {}) };
  const frameworks = [
    ["next", "Next.js"],
    ["react", "React"],
    ["vue", "Vue"],
    ["svelte", "Svelte"],
    ["vite", "Vite"],
    ["tailwindcss", "Tailwind"],
    ["express", "Express"],
    ["fastify", "Fastify"],
    ["vitest", "Vitest"],
    ["jest", "Jest"],
    ["playwright", "Playwright"],
  ];
  for (const [dep, label] of frameworks) {
    if (deps[dep]) stack.push(label);
  }

  return stack.length > 0 ? stack.join(", ") : "Generic";
}

function detectGitBranch(rootDir) {
  try {
    const headPath = path.join(rootDir, ".git", "HEAD");
    if (!fs.existsSync(headPath)) return null;
    const head = fs.readFileSync(headPath, "utf8").trim();
    if (head.startsWith("ref: ")) {
      return head.slice(5).replace(/^refs\/heads\//, "");
    }
    return head.slice(0, 8);
  } catch {
    return null;
  }
}

function main() {
  const payload = readStdinJson();
  const rootDir = resolveWorkspaceDir(payload);
  const pkg = readJsonSafe(path.join(rootDir, "package.json"));

  const pm = detectPackageManager(rootDir, pkg);
  const stack = detectStack(rootDir, pkg);
  const branch = detectGitBranch(rootDir);

  let message = `[R2 Session Context] Workspace: ${path.basename(rootDir)} | Package Manager: ${pm} | Stack: ${stack}${branch ? ` | Git Branch: ${branch}` : ""}`;
  if (message.length > MAX_MESSAGE_CHARS) {
    message = message.slice(0, MAX_MESSAGE_CHARS - 3) + "...";
  }

  process.stdout.write(
    JSON.stringify({
      injectSteps: [
        {
          systemMessage: {
            systemMessage: message,
          },
        },
      ],
    }) + "\n"
  );
}

main();
