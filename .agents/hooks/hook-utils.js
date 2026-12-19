/**
 * Shared zero-dependency, Windows-safe utilities for R2 Antigravity hooks.
 */

import fs from "node:fs";
import path from "node:path";

const MAX_READ_ENTRIES = 150;
const MAX_WRITTEN_ENTRIES = 100;
const MAX_SKILLS_READ = 50;
const MAX_SESSIONS = 20;

export const UI_EXTS = new Set([".html", ".css", ".jsx", ".tsx", ".vue", ".svelte"]);

export function isUiFile(filePath) {
  if (!filePath) return false;
  const norm = String(filePath).replace(/\\/g, "/");
  if (/(?:^|\/)screens\//i.test(norm)) return true;
  return UI_EXTS.has(path.extname(norm).toLowerCase());
}

export function extractSkillNameFromPath(filePath) {
  if (!filePath) return null;
  const norm = String(filePath).replace(/\\/g, "/");
  const base = path.posix.basename(norm);
  const dirName = path.posix.basename(path.posix.dirname(norm));
  if (dirName.toLowerCase() === "rules" && base.toLowerCase().endsWith(".md")) {
    return base.toLowerCase();
  }
  if (base.toUpperCase() !== "SKILL.MD") return null;
  return dirName ? dirName.toLowerCase() : null;
}

export function recordSkillRead(state, filePath) {
  const skillName = extractSkillNameFromPath(filePath);
  if (!skillName || !state) return false;
  if (!Array.isArray(state.skillsRead)) state.skillsRead = [];
  if (!state.skillsRead.includes(skillName)) {
    state.skillsRead.push(skillName);
    if (state.skillsRead.length > MAX_SKILLS_READ) {
      state.skillsRead = state.skillsRead.slice(-MAX_SKILLS_READ);
    }
    return true;
  }
  return false;
}

export const CODE_EXTS = new Set([
  ".py",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".jsx",
  ".mts",
  ".cts",
  ".java",
  ".go",
  ".rs",
  ".c",
  ".cpp",
  ".cc",
  ".h",
  ".hpp",
  ".cs",
  ".rb",
  ".php",
  ".swift",
  ".kt",
  ".scala",
  ".sh",
]);

export function isCodeFile(filePath) {
  if (!filePath) return false;
  return CODE_EXTS.has(path.extname(filePath).toLowerCase());
}

export function getSessionKey(payload) {
  const raw =
    payload?.session_id ||
    payload?.sessionId ||
    payload?.transcript_path ||
    payload?.transcriptPath ||
    payload?.conversationId ||
    "";
  const trimmed = String(raw).trim();
  return trimmed || "default";
}

export function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, "utf8").trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function resolveWorkspaceDir(payload) {
  if (typeof payload?.cwd === "string" && payload.cwd && fs.existsSync(payload.cwd)) {
    return payload.cwd;
  }
  if (
    Array.isArray(payload?.workspacePaths) &&
    payload.workspacePaths[0] &&
    fs.existsSync(payload.workspacePaths[0])
  ) {
    return payload.workspacePaths[0];
  }
  return process.cwd();
}

export function getToolName(payload) {
  return String(payload?.toolCall?.name || payload?.toolName || payload?.tool_name || "");
}

export function getToolArgs(payload) {
  return payload?.toolCall?.args || payload?.tool_input || payload?.args || {};
}

export function getCommandLine(payload) {
  const args = getToolArgs(payload);
  return String(args.CommandLine || args.commandLine || args.command || "");
}

export function getFilePath(payload) {
  const args = getToolArgs(payload);
  return String(
    args.Path ||
      args.path ||
      args.TargetFile ||
      args.target_file ||
      args.file_path ||
      args.AbsolutePath ||
      args.SearchPath ||
      args.DirectoryPath ||
      ""
  );
}

export function normalizePathKey(filePath, rootDir) {
  if (!filePath) return "";
  const resolved = path.isAbsolute(filePath)
    ? path.resolve(filePath)
    : path.resolve(rootDir || process.cwd(), filePath);
  const forward = resolved.replace(/\\/g, "/");
  return process.platform === "win32" ? forward.toLowerCase() : forward;
}

export function resolveTargetFile(filePath, rootDir) {
  if (!filePath) return "";
  return path.isAbsolute(filePath)
    ? path.resolve(filePath)
    : path.resolve(rootDir || process.cwd(), filePath);
}

export function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

export function writeJsonSafe(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
    return true;
  } catch {
    return false;
  }
}

function pruneMapByAt(mapObj, maxEntries) {
  const entries = Object.entries(mapObj || {});
  if (entries.length <= maxEntries) return mapObj || {};
  entries.sort((a, b) => (a[1]?.at || 0) - (b[1]?.at || 0));
  const kept = entries.slice(entries.length - maxEntries);
  return Object.fromEntries(kept);
}

function normalizeSessionState(rawState) {
  return {
    reads: rawState && typeof rawState.reads === "object" && rawState.reads ? rawState.reads : {},
    written: rawState && typeof rawState.written === "object" && rawState.written ? rawState.written : {},
    skillsRead: Array.isArray(rawState?.skillsRead)
      ? [...new Set(rawState.skillsRead.map((s) => String(s).trim().toLowerCase()).filter(Boolean))].slice(-MAX_SKILLS_READ)
      : [],
    toolCalls: typeof rawState?.toolCalls === "number" ? rawState.toolCalls : 0,
    lastCodeWriteAt: typeof rawState?.lastCodeWriteAt === "number" ? rawState.lastCodeWriteAt : 0,
    lastRunCommandAt: typeof rawState?.lastRunCommandAt === "number" ? rawState.lastRunCommandAt : 0,
  };
}

function pruneSessions(sessionsObj) {
  const entries = Object.entries(sessionsObj || {});
  if (entries.length <= MAX_SESSIONS) return sessionsObj || {};
  entries.sort((a, b) => (a[1]?.updatedAt || 0) - (b[1]?.updatedAt || 0));
  return Object.fromEntries(entries.slice(entries.length - MAX_SESSIONS));
}

export function readSessionReads(rootDir, sessionKey = "default") {
  const filePath = path.join(rootDir, ".r2", "session-reads.json");
  const data = readJsonSafe(filePath);
  const key = String(sessionKey || "").trim() || "default";

  if (data && typeof data.sessions === "object" && data.sessions) {
    return normalizeSessionState(data.sessions[key]);
  }

  // Backward-compatible read for legacy flat .r2/session-reads.json (scoped to 'default')
  if (data && key === "default" && (data.reads || data.written || typeof data.toolCalls === "number")) {
    return normalizeSessionState(data);
  }

  return normalizeSessionState(null);
}

export function writeSessionReads(rootDir, state, sessionKey = "default") {
  const r2Dir = path.join(rootDir, ".r2");
  if (!fs.existsSync(r2Dir)) return false;

  const filePath = path.join(r2Dir, "session-reads.json");
  const existing = readJsonSafe(filePath);
  const key = String(sessionKey || "").trim() || "default";

  let sessions = {};
  if (existing && typeof existing.sessions === "object" && existing.sessions) {
    sessions = { ...existing.sessions };
  } else if (
    existing &&
    (existing.reads || existing.written || typeof existing.toolCalls === "number") &&
    key !== "default"
  ) {
    sessions.default = {
      reads: pruneMapByAt(existing.reads, MAX_READ_ENTRIES),
      written: pruneMapByAt(existing.written, MAX_WRITTEN_ENTRIES),
      skillsRead: Array.isArray(existing.skillsRead) ? existing.skillsRead.slice(-MAX_SKILLS_READ) : [],
      toolCalls: typeof existing.toolCalls === "number" ? existing.toolCalls : 0,
      lastCodeWriteAt: typeof existing.lastCodeWriteAt === "number" ? existing.lastCodeWriteAt : 0,
      lastRunCommandAt: typeof existing.lastRunCommandAt === "number" ? existing.lastRunCommandAt : 0,
      updatedAt: Date.now(),
    };
  }

  sessions[key] = {
    reads: pruneMapByAt(state?.reads, MAX_READ_ENTRIES),
    written: pruneMapByAt(state?.written, MAX_WRITTEN_ENTRIES),
    skillsRead: Array.isArray(state?.skillsRead)
      ? [...new Set(state.skillsRead.map((s) => String(s).trim().toLowerCase()).filter(Boolean))].slice(-MAX_SKILLS_READ)
      : [],
    toolCalls: typeof state?.toolCalls === "number" ? state.toolCalls : 0,
    lastCodeWriteAt: typeof state?.lastCodeWriteAt === "number" ? state.lastCodeWriteAt : 0,
    lastRunCommandAt: typeof state?.lastRunCommandAt === "number" ? state.lastRunCommandAt : 0,
    updatedAt: Date.now(),
  };

  return writeJsonSafe(filePath, { sessions: pruneSessions(sessions) });
}

export function detectGitBranch(rootDir) {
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

export function extractToolOutputText(payload) {
  const candidates = [
    payload?.toolOutput,
    payload?.output,
    payload?.result,
    payload?.stdout,
    payload?.toolResult,
  ];
  for (const c of candidates) {
    if (typeof c === "string") return c;
    if (c && typeof c === "object") {
      if (typeof c.output === "string") return c.output;
      if (typeof c.content === "string") return c.content;
      if (typeof c.text === "string") return c.text;
      try {
        return JSON.stringify(c);
      } catch {
        return "";
      }
    }
  }
  return "";
}
