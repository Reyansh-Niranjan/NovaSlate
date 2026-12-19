#!/usr/bin/env node
/**
 * R2 Hook: stop-verify-gate.js
 * Event: Stop
 *
 * Blocking verification gate at session stop.
 * Checks modified/written files for syntax errors, merge conflicts, invalid JSON,
 * TypeScript errors, and runs targeted/project tests + .r2/tests/checks.json when available.
 * Returns { decision: "continue", reason: "..." } when checks fail or emit project warnings/alerts
 * (capped at 3 consecutive blocks per session to prevent infinite loops), or {} when clean / no files modified.
 * Zero external dependencies. Windows-safe.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  getSessionKey,
  isCodeFile,
  readJsonSafe,
  readSessionReads,
  readStdinJson,
  resolveWorkspaceDir,
  writeJsonSafe,
} from "./hook-utils.js";

const JS_EXTS = new Set([".js", ".mjs", ".cjs"]);
const TS_EXTS = new Set([".ts", ".tsx", ".mts", ".cts"]);
const LINT_JS_TS_EXTS = new Set([...JS_EXTS, ...TS_EXTS, ".jsx"]);
const CONFLICT_RE = /^(?:<<<<<<<\s|=======\s*$|>>>>>>>\s)/m;
const MAX_CONSECUTIVE_BLOCKS = 3;
const DEFAULT_IGNORE_PATHS = ["node_modules", ".venv", "site-packages"];
const MAX_HISTORY_RUNS = 50;

function getGitModifiedFiles(rootDir) {
  if (!fs.existsSync(path.join(rootDir, ".git"))) return [];
  const files = new Set();
  for (const args of [
    ["diff", "--name-only"],
    ["diff", "--cached", "--name-only"],
    ["ls-files", "--others", "--exclude-standard"],
  ]) {
    const res = spawnSync("git", args, {
      cwd: rootDir,
      encoding: "utf8",
      timeout: 4000,
    });
    if (res.status === 0 && res.stdout) {
      for (const line of res.stdout.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (trimmed) files.add(path.resolve(rootDir, trimmed));
      }
    }
  }
  return [...files];
}

function getModifiedFiles(rootDir, sessionKey) {
  const files = new Set(getGitModifiedFiles(rootDir));
  const state = readSessionReads(rootDir, sessionKey);
  for (const key of Object.keys(state.written || {})) {
    if (key) files.add(path.resolve(key));
  }
  return [...files].filter((f) => fs.existsSync(f) && fs.statSync(f).isFile());
}

function findNearestFile(startDir, fileName) {
  let dir = startDir;
  for (let i = 0; i < 6; i++) {
    const candidate = path.join(dir, fileName);
    if (fs.existsSync(candidate)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function summarizeOutput(res) {
  const raw = (res.stderr || res.stdout || "").trim();
  if (!raw) return `exit code ${res.status}`;
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4)
    .join(" | ")
    .slice(0, 260);
}

function resolvePythonCmd(rootDir) {
  const candidates = [
    path.join(rootDir, ".venv", "Scripts", "python.exe"),
    path.join(rootDir, "venv", "Scripts", "python.exe"),
    path.join(rootDir, ".venv", "bin", "python"),
    path.join(rootDir, "venv", "bin", "python"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return process.platform === "win32" ? "python" : "python3";
}

function hasLocalBin(rootDir, pkgName, binName) {
  const binDir = path.join(rootDir, "node_modules", ".bin");
  const candidates = [
    path.join(binDir, process.platform === "win32" ? `${binName}.cmd` : binName),
    path.join(binDir, binName),
    path.join(rootDir, "node_modules", pkgName),
  ];
  return candidates.some((c) => fs.existsSync(c));
}

function runSessionJsTsLint(rootDir, targetFiles) {
  const jsTsFiles = (targetFiles || [])
    .filter((f) => LINT_JS_TS_EXTS.has(path.extname(f).toLowerCase()))
    .map((f) => {
      const rel = path.relative(rootDir, path.resolve(f)).replace(/\\/g, "/");
      return rel && !rel.startsWith("../") && !path.isAbsolute(rel) ? rel : f;
    })
    .slice(0, 30);

  if (jsTsFiles.length === 0) return [];

  const hasOxlint = hasLocalBin(rootDir, "oxlint", "oxlint");
  const hasEslint = !hasOxlint && hasLocalBin(rootDir, "eslint", "eslint");
  if (!hasOxlint && !hasEslint) return [];

  const tool = hasOxlint ? "oxlint" : "eslint";
  const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
  const res = spawnSync(npxBin, ["--no-install", tool, ...jsTsFiles], {
    cwd: rootDir,
    encoding: "utf8",
    timeout: 15000,
    shell: process.platform === "win32",
  });
  if (res.error != null) return [];

  const exitCode = typeof res.status === "number" ? res.status : 1;
  const scanned = scanCheckOutput(tool, res.stdout || "", res.stderr || "", exitCode, {
    ignorePaths: DEFAULT_IGNORE_PATHS,
    allowDepUpgrade: true,
  });
  return [...scanned.errors, ...scanned.alerts, ...scanned.projectWarnings];
}

function runChecks(rootDir, modifiedFiles, sessionWrittenFiles) {
  const failures = [];
  let projectTestSuiteRan = false;
  const pyCmd = resolvePythonCmd(rootDir);
  let hasTs = false;
  let hasPy = false;
  let firstTsFile = null;

  for (const abs of modifiedFiles.slice(0, 40)) {
    const rel = path.relative(rootDir, abs).replace(/\\/g, "/");
    const ext = path.extname(abs).toLowerCase();

    try {
      const stat = fs.statSync(abs);
      if (stat.size <= 512 * 1024) {
        const content = fs.readFileSync(abs, "utf8");
        if (CONFLICT_RE.test(content)) {
          failures.push(`${rel}: unresolved merge conflict markers`);
        }
        if (ext === ".json") {
          try {
            JSON.parse(content);
          } catch (err) {
            failures.push(`${rel}: invalid JSON (${err.message})`);
          }
        }
      }
    } catch {
      // ignore unreadable file
    }

    if (JS_EXTS.has(ext)) {
      const res = spawnSync(process.execPath, ["--check", abs], {
        cwd: rootDir,
        encoding: "utf8",
        timeout: 5000,
      });
      if (res.status !== 0) {
        failures.push(`${rel}: syntax error (${summarizeOutput(res)})`);
      }
    }

    if (TS_EXTS.has(ext)) {
      hasTs = true;
      if (!firstTsFile) firstTsFile = abs;
    }

    if (ext === ".py") {
      hasPy = true;
      const res = spawnSync(pyCmd, ["-m", "py_compile", abs], {
        cwd: rootDir,
        encoding: "utf8",
        timeout: 5000,
      });
      if (res.error == null && res.status !== 0) {
        failures.push(`${rel}: Python syntax error (${summarizeOutput(res)})`);
      }
    }
  }

  if (hasTs && firstTsFile) {
    const tsRoot = findNearestFile(path.dirname(firstTsFile), "tsconfig.json");
    if (tsRoot) {
      const tscEntry = path.join(tsRoot, "node_modules", "typescript", "bin", "tsc");
      if (fs.existsSync(tscEntry)) {
        const res = spawnSync(process.execPath, [tscEntry, "--noEmit", "--pretty", "false"], {
          cwd: tsRoot,
          encoding: "utf8",
          timeout: 12000,
        });
        if (res.status !== 0) {
          failures.push(`TypeScript tsc --noEmit failed (${summarizeOutput(res)})`);
        }
      }
    }
  }

  const lintTargetFiles =
    Array.isArray(sessionWrittenFiles) && sessionWrittenFiles.length > 0
      ? sessionWrittenFiles
      : modifiedFiles;
  failures.push(...runSessionJsTsLint(rootDir, lintTargetFiles));

  // Run project test suite only when modified files exist and a real test runner is configured
  const pkgPath = path.join(rootDir, "package.json");
  if (fs.existsSync(pkgPath)) {
    const pkg = readJsonSafe(pkgPath);
    const testScript = typeof pkg?.scripts?.test === "string" ? pkg.scripts.test.trim() : "";
    const isPlaceholder = !testScript || /no test specified/i.test(testScript);
    const hasNodeModules = fs.existsSync(path.join(rootDir, "node_modules"));
    const isBuiltInNodeTest = /\bnode\s+--test\b/.test(testScript);

    if (!isPlaceholder && (hasNodeModules || isBuiltInNodeTest)) {
      projectTestSuiteRan = true;
      const npmBin = process.platform === "win32" ? "npm.cmd" : "npm";
      const res = spawnSync(npmBin, ["test", "--silent"], {
        cwd: rootDir,
        encoding: "utf8",
        timeout: 18000,
        shell: process.platform === "win32",
      });
      if (res.status !== 0) {
        failures.push(`npm test failed (${summarizeOutput(res)})`);
      }
    }
  }

  if (hasPy && fs.existsSync(path.join(rootDir, "tests"))) {
    const hasPytest = spawnSync(pyCmd, ["-m", "pytest", "--version"], {
      cwd: rootDir,
      encoding: "utf8",
      timeout: 3000,
    });
    if (hasPytest.status === 0) {
      projectTestSuiteRan = true;
      const res = spawnSync(pyCmd, ["-m", "pytest", "-q", "--tb=short"], {
        cwd: rootDir,
        encoding: "utf8",
        timeout: 18000,
      });
      if (res.status !== 0) {
        failures.push(`pytest failed (${summarizeOutput(res)})`);
      }
    }
  }

  return { failures, projectTestSuiteRan };
}

function getGitMeta(rootDir) {
  if (!fs.existsSync(path.join(rootDir, ".git"))) {
    return { commit: "", branch: "" };
  }
  const commitRes = spawnSync("git", ["rev-parse", "--short", "HEAD"], {
    cwd: rootDir,
    encoding: "utf8",
    timeout: 3000,
  });
  const branchRes = spawnSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], {
    cwd: rootDir,
    encoding: "utf8",
    timeout: 3000,
  });
  return {
    commit: commitRes.status === 0 ? String(commitRes.stdout || "").trim() : "",
    branch: branchRes.status === 0 ? String(branchRes.stdout || "").trim() : "",
  };
}

function normalizeIgnorePaths(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return [...DEFAULT_IGNORE_PATHS];
  const cleaned = raw
    .map((p) => String(p || "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, ""))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : [...DEFAULT_IGNORE_PATHS];
}

function isIgnoredSegmentPath(rawPath, ignorePaths) {
  const norm = rawPath.replace(/\\/g, "/");
  const lower = norm.toLowerCase();
  return ignorePaths.some((seg) => {
    const s = seg.toLowerCase();
    return (
      lower === s ||
      lower.startsWith(`${s}/`) ||
      lower.includes(`/${s}/`) ||
      lower.endsWith(`/${s}`)
    );
  });
}

function extractPathTokens(line) {
  const tokens = [];
  const pathRe = /(?:[A-Za-z]:)?(?:[\\/][^\s"'`():;<>]+)+\b|(?:\.{0,2}[\\/])?(?:[\w.-]+[\\/])+[\w.-]+/g;
  let m;
  while ((m = pathRe.exec(line)) !== null) {
    const candidate = m[0].replace(/[),;:'"]+$/, "");
    if (candidate.includes("/") || candidate.includes("\\")) {
      tokens.push(candidate);
    }
  }
  return tokens;
}

function classifyLinePaths(line, ignorePaths) {
  const tokens = extractPathTokens(line);
  if (tokens.length === 0) {
    return { hasPaths: false, strictlyIgnored: false, hasRepoPath: false };
  }
  let ignoredCount = 0;
  let repoCount = 0;
  for (const tok of tokens) {
    if (isIgnoredSegmentPath(tok, ignorePaths)) {
      ignoredCount++;
    } else {
      repoCount++;
    }
  }
  return {
    hasPaths: true,
    strictlyIgnored: ignoredCount > 0 && repoCount === 0,
    hasRepoPath: repoCount > 0,
  };
}

function isStackFrameLine(line) {
  return /^\s+(?:at\s+|File\s+"|from\s+)/.test(line);
}

function inspectStackContext(lines, startIdx, ignorePaths) {
  let sawFrame = false;
  let ignoredFrames = 0;
  let repoFrames = 0;
  for (let j = startIdx + 1; j < lines.length && j <= startIdx + 8; j++) {
    const nextLine = lines[j];
    if (!nextLine.trim()) break;
    if (!isStackFrameLine(nextLine)) break;
    sawFrame = true;
    const info = classifyLinePaths(nextLine, ignorePaths);
    if (info.strictlyIgnored) ignoredFrames++;
    else if (info.hasRepoPath) repoFrames++;
  }
  if (!sawFrame) return { hasStack: false, strictlyIgnored: false, hasRepoPath: false };
  return {
    hasStack: true,
    strictlyIgnored: ignoredFrames > 0 && repoFrames === 0,
    hasRepoPath: repoFrames > 0,
  };
}

function isNodeExperimentalWarning(line) {
  return /\bExperimentalWarning\b/.test(line);
}

function isDepUpgradeNotice(line) {
  if (/\bnpm\s+warn\s+deprecated\b/i.test(line)) return true;
  if (/\bdeprecated\s+direct\s+dependency\b/i.test(line)) return true;
  if (/\bdirect\s+dependency\b.*\bdeprecated\b/i.test(line)) return true;
  if (/\b(package|module|dependency)\b.*\bdeprecated\b/i.test(line)) return true;
  if (/\bdeprecated\b.*\b(upgrade|update|no longer supported|unmaintained|eol)\b/i.test(line)) {
    return true;
  }
  return false;
}

function stripBenignZeroCounts(line) {
  return line
    .replace(/\b0\s+(?:errors?|warnings?|alerts?|failed|failures?|vulnerabilities)\b/gi, "")
    .replace(/\bno\s+(?:errors?|warnings?|alerts?|failures?)\b/gi, "");
}

function scanCheckOutput(checkLabel, stdout, stderr, exitCode, options) {
  const { ignorePaths, allowDepUpgrade } = options;
  const combined = [stdout || "", stderr || ""].filter(Boolean).join("\n");
  const lines = combined.split(/\r?\n/);

  const errors = [];
  const alerts = [];
  const projectWarnings = [];
  let ignoredTransitive = 0;

  const errorRe = /\b(?:error|failed|exception|traceback|fatal|panic)\b|ERR!/i;
  const alertRe = /\balert\b/i;
  const warnRe = /\b(?:warning|warn|DeprecationWarning|FutureWarning|deprecated)\b/i;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (isNodeExperimentalWarning(trimmed)) continue;
    if (isStackFrameLine(rawLine) && !errorRe.test(trimmed) && !alertRe.test(trimmed) && !warnRe.test(trimmed)) {
      continue;
    }

    const sanitized = stripBenignZeroCounts(trimmed);
    const isErr = errorRe.test(sanitized);
    const isAlert = !isErr && alertRe.test(sanitized);
    const isWarn = !isErr && !isAlert && warnRe.test(sanitized);

    if (!isErr && !isAlert && !isWarn) continue;

    const linePathInfo = classifyLinePaths(trimmed, ignorePaths);
    const stackInfo = inspectStackContext(lines, i, ignorePaths);

    const strictlyIgnored =
      linePathInfo.strictlyIgnored || (!linePathInfo.hasPaths && stackInfo.strictlyIgnored);
    if (strictlyIgnored) {
      ignoredTransitive++;
      continue;
    }

    const hasRepoPath = linePathInfo.hasRepoPath || stackInfo.hasRepoPath;
    if (!hasRepoPath && isDepUpgradeNotice(trimmed)) {
      if (!allowDepUpgrade) {
        continue;
      }
      projectWarnings.push(`[${checkLabel}] ${trimmed.slice(0, 240)}`);
      continue;
    }

    const entry = `[${checkLabel}] ${trimmed.slice(0, 240)}`;
    if (isErr) errors.push(entry);
    else if (isAlert) alerts.push(entry);
    else projectWarnings.push(entry);
  }

  if (exitCode !== 0 && errors.length === 0) {
    errors.push(`[${checkLabel}] exited with status ${exitCode}`);
  }

  return { errors, alerts, projectWarnings, ignoredTransitive };
}

function runConfiguredChecks(rootDir) {
  const checksPath = path.join(rootDir, ".r2", "tests", "checks.json");
  if (!fs.existsSync(checksPath)) {
    return null;
  }

  const config = readJsonSafe(checksPath);
  if (!config || !Array.isArray(config.checks)) {
    return {
      allowDepUpgrade: true,
      ignorePaths: [...DEFAULT_IGNORE_PATHS],
      checkResults: [],
      errors: [".r2/tests/checks.json is invalid JSON or missing 'checks' array"],
      alerts: [],
      projectWarnings: [],
      ignoredTransitive: 0,
      projectTestSuiteRan: false,
    };
  }

  const allowDepUpgrade = config.allowDepUpgrade !== false;
  const ignorePaths = normalizeIgnorePaths(config.ignorePaths);
  const checkResults = [];
  const allErrors = [];
  const allAlerts = [];
  const allWarnings = [];
  let totalIgnoredTransitive = 0;
  let projectTestSuiteRan = false;

  for (const check of config.checks) {
    if (!check || check.enabled === false) continue;
    const cmd = typeof check.command === "string" ? check.command.trim() : "";
    if (!cmd) continue;

    const id = String(check.id || check.name || cmd).slice(0, 80);
    const name = String(check.name || check.id || cmd);
    const category = String(check.category || "custom");
    const timeoutMs = Number(check.timeoutMs) > 0 ? Number(check.timeoutMs) : 30000;

    if (category === "tests" || /\b(test|pytest|vitest|jest|mocha)\b/i.test(`${id} ${name} ${cmd}`)) {
      projectTestSuiteRan = true;
    }

    const started = Date.now();
    const res = spawnSync(cmd, {
      cwd: rootDir,
      encoding: "utf8",
      timeout: timeoutMs,
      shell: true,
    });
    const durationMs = Date.now() - started;
    const exitCode = typeof res.status === "number" ? res.status : 1;
    const spawnErr = res.error ? String(res.error.message || res.error) : "";
    const stderr = [res.stderr || "", spawnErr].filter(Boolean).join("\n");

    const scanned = scanCheckOutput(name, res.stdout || "", stderr, exitCode, {
      ignorePaths,
      allowDepUpgrade,
    });

    const status =
      scanned.errors.length > 0
        ? "failed"
        : scanned.alerts.length > 0 || scanned.projectWarnings.length > 0
          ? "warned"
          : "passed";

    checkResults.push({
      id,
      name,
      category,
      command: cmd,
      status,
      exitCode,
      durationMs,
      errors: scanned.errors,
      alerts: scanned.alerts,
      projectWarnings: scanned.projectWarnings,
      ignoredTransitive: scanned.ignoredTransitive,
    });

    allErrors.push(...scanned.errors);
    allAlerts.push(...scanned.alerts);
    allWarnings.push(...scanned.projectWarnings);
    totalIgnoredTransitive += scanned.ignoredTransitive;
  }

  return {
    allowDepUpgrade,
    ignorePaths,
    checkResults,
    errors: allErrors,
    alerts: allAlerts,
    projectWarnings: allWarnings,
    ignoredTransitive: totalIgnoredTransitive,
    projectTestSuiteRan,
  };
}

function appendTestHistory(rootDir, runRecord) {
  const testsDir = path.join(rootDir, ".r2", "tests");
  try {
    fs.mkdirSync(testsDir, { recursive: true });
    const historyPath = path.join(testsDir, "history.json");
    const existing = readJsonSafe(historyPath);
    const runs = Array.isArray(existing?.runs) ? [...existing.runs] : [];
    runs.push(runRecord);
    const capped = runs.slice(-MAX_HISTORY_RUNS);
    writeJsonSafe(historyPath, { runs: capped });
  } catch {
    // ignore history write errors
  }
}

function checkDeletionGuard(rootDir) {
  if (!fs.existsSync(path.join(rootDir, ".git"))) return [];
  let res = spawnSync("git", ["diff", "HEAD", "-U0"], {
    cwd: rootDir,
    encoding: "utf8",
    timeout: 4000,
  });
  if (res.status !== 0) {
    res = spawnSync("git", ["diff", "-U0"], {
      cwd: rootDir,
      encoding: "utf8",
      timeout: 4000,
    });
  }
  if (res.status !== 0 || !res.stdout) return [];

  const removed = [];
  const added = [];
  for (const line of res.stdout.split(/\r?\n/)) {
    if (line.startsWith("-") && !line.startsWith("---")) removed.push(line.slice(1));
    else if (line.startsWith("+") && !line.startsWith("+++")) added.push(line.slice(1));
  }
  const removedText = removed.join("\n");
  const addedText = added.join("\n");
  const deleted = [];

  if (/@font-face\b/i.test(removedText) && !/@font-face\b/i.test(addedText)) {
    deleted.push("@font-face");
  }
  if (/font-display\b/i.test(removedText) && !/font-display\b/i.test(addedText)) {
    deleted.push("font-display");
  }
  const errRe = /\bcatch\s*\(|\.catch\s*\(|\bonError\b|\berrorHandler\b/i;
  if (errRe.test(removedText) && !errRe.test(addedText)) {
    deleted.push("error/catch handler");
  }
  return deleted;
}

const SLOP_REDUNDANT_COMMENT_RE = /^\s*(?:\/\/|#)\s*(?:Returns?\s+(?:the\s+)?(?:result|value|response|output)|Initializes?\s+(?:the\s+)?variables?|Loop(?:s|ing)?\s+through\s+|Check(?:s|ing)?\s+if\s+|End\s+of\s+(?:function|file|class|loop|if)|Helper\s+function\s+to\b)/i;
const SLOP_EMPTY_CATCH_RE = /\bcatch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\/[^\r\n]*)?\s*(?:return\s*(?:null|undefined|false|true|\[\]|\{\})?\s*;?|console\.log\([^)]*\)\s*;?)?\s*\}/;
const SLOP_PY_EXCEPT_PASS_RE = /^\s*except(?:\s+(?:Exception|BaseException))?\s*:\s*pass\b/;
const SLOP_AS_ANY_RE = /\bas\s+any\b/;

function scanLinesForSlop(lines, relPath, issues) {
  const ext = path.extname(relPath).toLowerCase();
  const isTs = TS_EXTS.has(ext);
  let hasAsAny = false;
  let hasEmptyCatch = false;
  let hasRedundantComment = false;

  for (const line of lines) {
    if (isTs && !hasAsAny && SLOP_AS_ANY_RE.test(line)) {
      hasAsAny = true;
      issues.push(`${relPath}: new 'as any' cast`);
    }
    if (!hasEmptyCatch && (SLOP_EMPTY_CATCH_RE.test(line) || (ext === ".py" && SLOP_PY_EXCEPT_PASS_RE.test(line)))) {
      hasEmptyCatch = true;
      issues.push(`${relPath}: abnormal empty/generic catch`);
    }
    if (!hasRedundantComment && SLOP_REDUNDANT_COMMENT_RE.test(line)) {
      hasRedundantComment = true;
      issues.push(`${relPath}: redundant AI comment`);
    }
    if (issues.length >= 6) return;
  }
}

function checkDeslopDiff(rootDir, modifiedFiles) {
  const codeFiles = (modifiedFiles || []).filter((f) => isCodeFile(f)).slice(0, 30);
  if (codeFiles.length === 0) return [];

  const normPath = (p) => {
    const resolved = path.resolve(p);
    return process.platform === "win32" ? resolved.toLowerCase() : resolved;
  };
  const issues = [];
  const diffFilesSeen = new Set();
  const allowedFiles = new Set(codeFiles.map((f) => normPath(f)));
  const relFiles = codeFiles
    .map((f) => path.relative(rootDir, path.resolve(f)).replace(/\\/g, "/"))
    .filter((rel) => rel && !rel.startsWith("../") && !path.isAbsolute(rel));

  if (relFiles.length > 0 && fs.existsSync(path.join(rootDir, ".git"))) {
    let res = spawnSync("git", ["diff", "HEAD", "-U0", "--", ...relFiles], {
      cwd: rootDir,
      encoding: "utf8",
      timeout: 4000,
    });
    if (res.status !== 0) {
      res = spawnSync("git", ["diff", "-U0", "--", ...relFiles], {
        cwd: rootDir,
        encoding: "utf8",
        timeout: 4000,
      });
    }
    if (res.status === 0 && res.stdout) {
      let currentFile = "";
      let currentLines = [];
      const flush = () => {
        if (currentFile && currentLines.length > 0 && isCodeFile(currentFile)) {
          const resolved = normPath(path.resolve(rootDir, currentFile));
          if (allowedFiles.has(resolved)) {
            diffFilesSeen.add(resolved);
            scanLinesForSlop(currentLines, currentFile, issues);
          }
        }
        currentLines = [];
      };
      for (const rawLine of res.stdout.split(/\r?\n/)) {
        if (rawLine.startsWith("+++ b/")) {
          flush();
          currentFile = rawLine.slice(6).trim();
        } else if (rawLine.startsWith("+") && !rawLine.startsWith("+++")) {
          currentLines.push(rawLine.slice(1));
        }
      }
      flush();
    }
  }

  for (const abs of codeFiles) {
    if (issues.length >= 6) break;
    if (diffFilesSeen.has(normPath(abs))) continue;
    try {
      const stat = fs.statSync(abs);
      if (stat.size > 256 * 1024) continue;
      const rel = path.relative(rootDir, abs).replace(/\\/g, "/");
      const lines = fs.readFileSync(abs, "utf8").split(/\r?\n/);
      scanLinesForSlop(lines, rel, issues);
    } catch {
      // ignore unreadable file
    }
  }

  return issues;
}

function getSessionGateState(rootDir, sessionKey) {
  const statePath = path.join(rootDir, ".r2", "stop-gate.json");
  const data = readJsonSafe(statePath);
  const s = data?.sessions?.[sessionKey];
  return {
    blocks: Number(s?.blocks || 0),
    lastFailureSummary: typeof s?.lastFailureSummary === "string" ? s.lastFailureSummary : "",
    deletionGuardWarned: Boolean(s?.deletionGuardWarned),
    postEditExecWarned: Boolean(s?.postEditExecWarned),
    tokenEfficiencyWarned: Boolean(s?.tokenEfficiencyWarned),
  };
}

function setSessionGateState(rootDir, sessionKey, patch) {
  const r2Dir = path.join(rootDir, ".r2");
  if (!fs.existsSync(r2Dir)) return;
  const statePath = path.join(r2Dir, "stop-gate.json");
  const data = readJsonSafe(statePath) || {};
  const sessions = typeof data.sessions === "object" && data.sessions ? { ...data.sessions } : {};
  const prev = typeof sessions[sessionKey] === "object" && sessions[sessionKey] ? sessions[sessionKey] : {};
  sessions[sessionKey] = { ...prev, ...patch, updatedAt: Date.now() };
  writeJsonSafe(statePath, { sessions });
}

function appendLearnedGuardrail(rootDir, failureSummary) {
  const r2Dir = path.join(rootDir, ".r2");
  if (!fs.existsSync(r2Dir) || !failureSummary) return;
  const reviewPath = path.join(r2Dir, "REVIEW.md");
  const cleanSummary = failureSummary.replace(/\s+/g, " ").trim().slice(0, 220);
  const line = `- Guardrail: Resolve verification failures before finishing (${cleanSummary}).`;
  try {
    const existing = fs.existsSync(reviewPath) ? fs.readFileSync(reviewPath, "utf8") : "";
    if (existing.includes(line)) return;
    const prefix = existing
      ? existing.endsWith("\n")
        ? ""
        : "\n"
      : "# R2 Learned Guardrails\n\n";
    fs.appendFileSync(reviewPath, `${prefix}${line}\n`, "utf8");
  } catch {
    // ignore write errors
  }
}

function updateGraphifyIfPresent(rootDir) {
  const graphifyDir = path.join(rootDir, "graphify-out");
  try {
    if (!fs.existsSync(graphifyDir) || !fs.statSync(graphifyDir).isDirectory()) return;
    spawnSync("graphify", ["update", "."], {
      cwd: rootDir,
      encoding: "utf8",
      timeout: 15000,
      shell: process.platform === "win32",
    });
  } catch {
    // Ignore errors gracefully if graphify is not installed or update fails
  }
}

function main() {
  const payload = readStdinJson();
  const terminationReason = String(payload?.terminationReason || "");
  if (terminationReason && terminationReason !== "NO_TOOL_CALL") {
    process.stdout.write("{}\n");
    return;
  }

  const rootDir = resolveWorkspaceDir(payload);
  const sessionKey = getSessionKey(payload);

  const modifiedFiles = getModifiedFiles(rootDir, sessionKey);
  if (modifiedFiles.length === 0) {
    process.stdout.write("{}\n");
    return;
  }

  const gateState = getSessionGateState(rootDir, sessionKey);
  const hasCodeFiles = modifiedFiles.some((f) => isCodeFile(f));
  const hasR2Files = modifiedFiles.some((f) => {
    const rel = path.relative(rootDir, f).replace(/\\/g, "/");
    return rel === ".r2" || rel.startsWith(".r2/");
  });
  const sessionState = hasCodeFiles || hasR2Files ? readSessionReads(rootDir, sessionKey) : null;
  const sessionWrittenFiles = Object.keys(sessionState?.written || {})
    .map((key) => path.resolve(key))
    .filter((f) => fs.existsSync(f) && fs.statSync(f).isFile());
  const { failures: builtInFailures, projectTestSuiteRan: builtInTestSuiteRan } = runChecks(
    rootDir,
    modifiedFiles,
    sessionWrittenFiles
  );
  const configured = runConfiguredChecks(rootDir);
  const projectTestSuiteRan = builtInTestSuiteRan || Boolean(configured?.projectTestSuiteRan);
  const deletedConstructs = checkDeletionGuard(rootDir);
  let triggeredDeletionGuard = false;
  let triggeredPostEditExec = false;
  let triggeredTokenEfficiency = false;

  if (deletedConstructs.length > 0 && !gateState.deletionGuardWarned) {
    builtInFailures.push(
      `Deletion guard: git diff deleted ${deletedConstructs.join(", ")} without replacement; verify intentionality`
    );
    triggeredDeletionGuard = true;
  }

  const deslopFiles = sessionWrittenFiles.length > 0 ? sessionWrittenFiles : modifiedFiles;

  if (hasCodeFiles) {
    const slopIssues = checkDeslopDiff(rootDir, deslopFiles);
    if (slopIssues.length > 0) {
      builtInFailures.push(
        `Deslop gate: git diff introduces AI slop (${slopIssues.slice(0, 3).join("; ")}). Strip redundant comments, abnormal empty/generic catch blocks, and new 'as any' casts before stopping`
      );
    }
  }

  if (hasCodeFiles && !projectTestSuiteRan && !gateState.postEditExecWarned) {
    const { lastCodeWriteAt, lastRunCommandAt } = sessionState || {};
    if (!lastRunCommandAt || lastRunCommandAt < lastCodeWriteAt) {
      builtInFailures.push(
        "Post-edit execution required: no project test suite ran and no command ran after the last code edit. Execute a post-edit verification or inline reproduction script (testing normal, empty, and malformed/unclosed edge cases) before stopping"
      );
      triggeredPostEditExec = true;
    }
  }

  const tokenEffRulePath = path.join(rootDir, ".agents", "rules", "r2-token-efficiency.md");
  if ((hasCodeFiles || hasR2Files) && fs.existsSync(tokenEffRulePath) && !gateState.tokenEfficiencyWarned) {
    const skillsRead = Array.isArray(sessionState?.skillsRead) ? sessionState.skillsRead : [];
    if (!skillsRead.includes("r2-token-efficiency.md")) {
      builtInFailures.push(
        "Rule read required: read .agents/rules/r2-token-efficiency.md before finishing"
      );
      triggeredTokenEfficiency = true;
    }
  }

  const errors = [...builtInFailures, ...(configured?.errors || [])];
  const alerts = [...(configured?.alerts || [])];
  const projectWarnings = [...(configured?.projectWarnings || [])];
  const failures = [...errors, ...alerts, ...projectWarnings];

  if (configured) {
    const { commit, branch } = getGitMeta(rootDir);
    appendTestHistory(rootDir, {
      timestamp: new Date().toISOString(),
      commit,
      branch,
      checks: configured.checkResults,
      errors,
      alerts,
      projectWarnings,
      ignoredTransitive: configured.ignoredTransitive,
      passed: failures.length === 0,
    });
  }

  if (failures.length === 0) {
    if (gateState.lastFailureSummary) {
      appendLearnedGuardrail(rootDir, gateState.lastFailureSummary);
    }
    setSessionGateState(rootDir, sessionKey, {
      blocks: 0,
      lastFailureSummary: "",
      deletionGuardWarned: gateState.deletionGuardWarned && deletedConstructs.length > 0,
      postEditExecWarned: gateState.postEditExecWarned,
      tokenEfficiencyWarned: gateState.tokenEfficiencyWarned,
    });
    updateGraphifyIfPresent(rootDir);
    process.stdout.write("{}\n");
    return;
  }

  const blocks = gateState.blocks;
  if (blocks >= MAX_CONSECUTIVE_BLOCKS) {
    process.stderr.write(
      `[R2 Stop Verification Gate] Allowing stop after ${blocks} consecutive blocks. Remaining issues: ${failures.join(" | ")}\n`
    );
    setSessionGateState(rootDir, sessionKey, {
      blocks: 0,
      lastFailureSummary: "",
      deletionGuardWarned: gateState.deletionGuardWarned || triggeredDeletionGuard,
      postEditExecWarned: gateState.postEditExecWarned || triggeredPostEditExec,
      tokenEfficiencyWarned: gateState.tokenEfficiencyWarned || triggeredTokenEfficiency,
    });
    process.stdout.write("{}\n");
    return;
  }

  const failureSummary = failures.slice(0, 3).join(" | ").slice(0, 300);
  setSessionGateState(rootDir, sessionKey, {
    blocks: blocks + 1,
    lastFailureSummary: failureSummary,
    deletionGuardWarned: gateState.deletionGuardWarned || triggeredDeletionGuard,
    postEditExecWarned: gateState.postEditExecWarned || triggeredPostEditExec,
    tokenEfficiencyWarned: gateState.tokenEfficiencyWarned || triggeredTokenEfficiency,
  });
  process.stdout.write(
    JSON.stringify({
      decision: "continue",
      reason: `[R2 Stop Verification Gate] Fix the following before finishing: ${failures.join(" | ")}`,
    }) + "\n"
  );
}

export { checkDeslopDiff };

const entryPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
const selfPath = path.resolve(fileURLToPath(import.meta.url));
const isMain =
  Boolean(entryPath) &&
  (process.platform === "win32"
    ? entryPath.toLowerCase() === selfPath.toLowerCase()
    : entryPath === selfPath);
if (isMain) {
  main();
}
