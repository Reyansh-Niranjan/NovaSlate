# R2 Antigravity Lifecycle Hooks

Windows-safe, zero-dependency Node.js hooks adapted to Antigravity's `.agents/hooks.json` schema (`SessionStart`, `PreToolUse`, `PostToolUse`, `Stop`).

## Registered Hooks (`.agents/hooks.json`)

### SessionStart
| Hook Name | Event | Matcher | Script | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `r2-session-start` | `SessionStart` | _(flat)_ | `session-start.js` | Detects package manager (`npm`/`pnpm`/`yarn`/`bun`), stack fingerprint, git branch, and capped `.r2/` state |

### PreToolUse
| Hook Name | Event | Matcher | Script | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `r2-read-guard` | `PreToolUse` | `read_file\|view_file\|grep_search\|list_dir\|find_by_name` | `pre-read-guard.js` | Blocks lockfiles/junk dirs, blocks re-reading unchanged slices or just-written files via `.r2/session-reads.json`, requires line ranges on files >250 lines |
| `r2-suggest-compact` | `PreToolUse` | `edit_file\|write_to_file\|run_command\|read_file\|view_file` | `suggest-compact.js` | Emits a non-blocking `/compact` nudge every 20 tool calls |
| `r2-doc-file-warning` | `PreToolUse` | `write_to_file\|edit_file` | `doc-file-warning.js` | Soft warning when creating/editing `.md`/`.txt` outside `docs/`, `skills/`, `README*`, or `AGENTS*` |
| `r2-commit-quality` | `PreToolUse` | `run_command` | `pre-bash-commit-quality.js` | Denies trivial/empty `git commit -m` messages; asks on `--no-verify` or >100-char subjects |
| `r2-git-push-reminder` | `PreToolUse` | `run_command` | `pre-bash-git-push-reminder.js` | Prompts review checklist before `git push`; `force_ask` on `--force` / `-f` |
| `r2-gateguard-force` | `PreToolUse` | `run_command` | `gateguard-fact-force.js` | Guards destructive shell ops (`rm -rf`, `git reset --hard`, `git clean -f`, `Remove-Item -Recurse -Force`, `DROP TABLE`) |
| `r2-server-hint` | `PreToolUse` | `run_command` | `pre-bash-tmux-reminder.js` | Windows-safe hint for long-running servers/watchers (`IsDaemon: true` / background task) |

### PostToolUse (Silent on Clean/Pass)
| Hook Name | Event | Matcher | Script | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `r2-read-cap` | `PostToolUse` | `read_file\|view_file\|grep_search\|list_dir\|find_by_name` | `post-read-cap.js` | Silent when <=250 lines and <=12KB; warns on stderr when read/search output exceeds cap |
| `r2-post-edit-format` | `PostToolUse` | `write_to_file\|edit_file` | `post-edit-format.js` | Runs local Prettier/Biome if installed; silent when clean or absent |
| `r2-post-edit-typecheck` | `PostToolUse` | `write_to_file\|edit_file` | `post-edit-typecheck.js` | Runs local `tsc --noEmit` on `.ts`/`.tsx` edits if `tsconfig.json` exists; silent when passing |
| `r2-post-edit-console-warn` | `PostToolUse` | `write_to_file\|edit_file` | `post-edit-console-warn.js` | Silent when clean; warns on stderr if `console.log(` is present in edited JS/TS |
| `r2-quality-gate` | `PostToolUse` | `write_to_file\|edit_file` | `quality-gate.js` | Tracks just-written files in `.r2/session-reads.json`; silent when clean; warns on merge markers, secret patterns, or invalid JSON |
| `r2-pr-created` | `PostToolUse` | `run_command` | `post-bash-pr-created.js` | Extracts GitHub PR URL after `gh pr create` and prints review hint to stderr |
| `r2-build-complete` | `PostToolUse` | `run_command` | `post-bash-build-complete.js` | Silent when build/test passes; emits compact error summary on failure |

### Stop
| Hook Name | Event | Matcher | Script | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `r2-stop-console-check` | `Stop` | _(flat)_ | `check-console-log.js` | Audits git-modified JS/TS files for leftover `console.log(`; silent when clean |
| `r2-session-end` | `Stop` | _(flat)_ | `session-end.js` | Saves capped `.r2/session-state.json` snapshot for next `session-start.js` |
| `r2-desktop-notify` | `Stop` | _(flat)_ | `desktop-notify.js` | Non-blocking Windows toast notification (clean no-op if headless/CI/`R2_NO_NOTIFY=1`) |

## Shared Utilities & Unwired Hook

- `hook-utils.js`: Shared zero-dependency helpers (stdin JSON parsing, Windows-safe path normalization, `.r2/session-reads.json` management).
- `pre-compact.js` is **intentionally not wired** in `.agents/hooks.json` because Antigravity's `hooks.json` schema only accepts `SessionStart`, `PreToolUse`, `PostToolUse`, `PreInvocation`, `PostInvocation`, and `Stop`.
