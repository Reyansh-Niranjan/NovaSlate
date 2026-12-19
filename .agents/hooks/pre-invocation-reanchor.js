#!/usr/bin/env node
/**
 * R2 Hook: pre-invocation-reanchor.js
 * Event: PreInvocation
 *
 * Hashes .r2/rules.md and .r2/project-profile.json and injects them
 * ONLY when their hash changes (never repeating static text every turn).
 * Zero external dependencies. Windows-safe.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  getSessionKey,
  readJsonSafe,
  readStdinJson,
  resolveWorkspaceDir,
  writeJsonSafe,
} from "./hook-utils.js";

const MAX_RULES_CHARS = 2000;
const MAX_PROFILE_CHARS = 1500;
const MAX_SESSIONS = 20;

function sha256(text) {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

function readTextSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8").trim();
    return raw || null;
  } catch {
    return null;
  }
}

function truncateText(text, maxChars) {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars - 15) + "\n...[truncated]";
}

function pruneSessions(sessionsObj) {
  const entries = Object.entries(sessionsObj || {});
  if (entries.length <= MAX_SESSIONS) return sessionsObj || {};
  entries.sort((a, b) => (a[1]?.updatedAt || 0) - (b[1]?.updatedAt || 0));
  return Object.fromEntries(entries.slice(entries.length - MAX_SESSIONS));
}

function main() {
  const payload = readStdinJson();
  const rootDir = resolveWorkspaceDir(payload);
  const r2Dir = path.join(rootDir, ".r2");
  const hasR2 = fs.existsSync(r2Dir);
  const sessionKey = getSessionKey(payload);

  const rulesText = hasR2 ? readTextSafe(path.join(r2Dir, "rules.md")) : null;
  const profileText = hasR2 ? readTextSafe(path.join(r2Dir, "project-profile.json")) : null;

  const statePath = path.join(r2Dir, "reanchor-state.json");
  const stateData = hasR2 ? readJsonSafe(statePath) || {} : {};
  const sessions = typeof stateData.sessions === "object" && stateData.sessions ? { ...stateData.sessions } : {};
  const prev = sessions[sessionKey] || {};

  const rulesHash = rulesText ? sha256(rulesText) : null;
  const profileHash = profileText ? sha256(profileText) : null;

  const sections = [];
  if (rulesHash && rulesHash !== prev.rulesHash) {
    sections.push(`[.r2/rules.md]\n${truncateText(rulesText, MAX_RULES_CHARS)}`);
  }
  if (profileHash && profileHash !== prev.profileHash) {
    sections.push(`[.r2/project-profile.json]\n${truncateText(profileText, MAX_PROFILE_CHARS)}`);
  }

  if (sections.length === 0) {
    process.stdout.write("{}\n");
    return;
  }

  if (hasR2 && ((rulesHash && rulesHash !== prev.rulesHash) || (profileHash && profileHash !== prev.profileHash))) {
    sessions[sessionKey] = {
      rulesHash: rulesHash || prev.rulesHash || null,
      profileHash: profileHash || prev.profileHash || null,
      updatedAt: Date.now(),
    };
    writeJsonSafe(statePath, { sessions: pruneSessions(sessions) });
  }

  const message = `[R2 Requirement Re-Anchor]\n${sections.join("\n\n")}`;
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
