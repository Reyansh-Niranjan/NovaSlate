---
trigger: always_on
---

# R2 Mandatory Specialist Skill Proof-of-Read Gate

**ALWAYS-ON WORKSPACE RULE FOR ALL `/r2:*` SUBAGENT INVOCATIONS**

Soft instructions inside `SKILL.md` files are frequently bypassed under context pressure. This workspace rule enforces the **Subagent-Isolated Proof-of-Read Gate** across all R2 commands (`/r2`, `/r2:init`, `/r2:plan`, `/r2:code`, `/r2:judge`, `/r2:web`, `/r2:cad`).

> [!IMPORTANT]
> **Inline-First & Zero-Skill Delegation Rules:**
> - **Inline-First Mode (`<= 3` files, single-surface tasks):** When a task touches `<= 3` files on a single surface and is NOT an explicit `/r2:*` subagent call, execute **inline in the warm session** with **ONLY the 2–3 relevant specialists** from `.agents/r2-specialists/<name>/SKILL.md` (plus `SKILLS LOADED:` receipt) instead of spawning multiple cold subagents.
> - **Subagent Pipeline (`> 3` files or explicit `/r2:*`):** Reserve full multi-subagent pipelines (`/r2:plan -> builder -> /r2:judge` via `.agents/agents/r2-*.md`) for large/multi-file builds (`> 3` files) or explicit `/r2:*` subagent calls. When delegating, root `/r2` activates **ZERO** specialist skills itself.
> - **Turn-1 Isolation:** The 30 specialist skills live in `.agents/r2-specialists/<name>/SKILL.md` (OUTSIDE the auto-discovered `.agents/skills/` pool) so Turn 1 only sees `/r2*` command skills and `.agents/agents/r2-*.md` native subagents.
> - **Strict Rule Precedence:** `r2-skill-gate.md` strictly outranks `r2-token-efficiency.md`. Token-efficiency rules **NEVER** excuse skipping specialist `SKILL.md` reads or omitting the `SKILLS LOADED:` receipt inside a delegated `/r2:*` subagent or inline-first execution.

---

## 1. Subagent Specialist Mapping & Least-Privilege Policy

Each `/r2:*` subagent is configured in `.agents/r2-subagents.json` (`mode: subagent`, `model: gemini-4-hydrogen-medium`, `effort: medium`) and loads **Commons** (`context-mode`, `be-ambitious`, `headroom-skill`, `token-efficiency`, `token-diet`) plus its mapped domain specialists from `.agents/r2-specialists/<name>/SKILL.md`:

| Subagent | Tools / Least-Privilege | `max_retries` | Reference Prompt | Domain Specialists (+ Commons) |
| :--- | :--- | :---: | :--- | :--- |
| `/r2:init` | Read / Write / Bash | `2` | *None* | `graphify`, `grill-me`, `impeccable` (init), `setup-matt-pocock-skills` |
| `/r2:plan` | **Read-Only** (except `plan.md`) | `2` | `claude-opus-5.5.md` | `grill-me`, `research` (+ dynamic task-matched) |
| `/r2:code` | Read / Write / Bash | `3` | `claude-opus-5.5.md` | `codebase-design`, `context7`, `karpathy-guidelines`, `ponytail`, `superpowers`, `humanizer` |
| `/r2:judge` | **Read-Only** | `1` | Conditional (`fable` if web, `opus` if code) | **If web:** `jury`, `humanizer`, `persona-critique`, `impeccable` (critique), `review-animations`, `find-animation-opportunities`<br>**If code:** `diagnosing-bugs`, `grim-prompter` |
| `/r2:web` | Read / Write / Bash | `3` | `claude-fable-5.2.md` | `animate`, `awwwards`, `jury`, `emil-design-eng`, `humanizer`, `mobile-native`, `motion` |
| `/r2:cad` | Read / Write / Bash | `3` | `claude-opus-5.5.md` | `cadquery-modeling`, `3d-print-skill`, `cad-skill` |

---

## 2. Hard Blocking Gate (Inside Delegated `/r2:*` Subagent)

Before reading workspace source code, creating/editing workspace files, or running implementation commands, the delegated `/r2:*` subagent MUST:

1. **Read Subagent Config:** Verify its permissions, `max_retries`, and specialist list in `.agents/r2-subagents.json`.
2. **Direct Full Tool-Trace Reads (`read_file` / `view_file`):**
   - Read the Commons + mapped domain specialist `SKILL.md` files from `.agents/r2-specialists/<skill-name>/SKILL.md`.
   - **Mandatory Pagination Rule:** If any `SKILL.md` or reference file read stops at line 800, immediately call `read_file` / `view_file` with `StartLine: 801` (continuing until EOF) before proceeding.
   - **Zero Recall Policy:** Never assume, paraphrase, or reconstruct a specialist skill's rules from memory.
3. **Load Scoped Reasoning Prompt (Single Prompt Only, If Configured):**
   - Load ONLY the matching prompt in `.agents/skills/r2/references/` as specified in the table above (never both).

---

## 3. Mandatory `SKILLS LOADED` Proof-of-Read Receipt

Before making the first workspace code read, file write, or file edit, the `/r2:*` subagent **MUST** emit a `SKILLS LOADED:` receipt pairing each loaded `.agents/r2-specialists/<name>/SKILL.md` path with **one verbatim quote** from that file:

```text
SKILLS LOADED:
- .agents/r2-specialists/<skill-1>/SKILL.md :: "<exact verbatim quote from file>"
- .agents/r2-specialists/<skill-2>/SKILL.md :: "<exact verbatim quote from file>"
```

### Enforcement Invariant
- **No `SKILLS LOADED:` receipt = NO workspace file reads, writes, or edits allowed.**
- **Least-Privilege Lock:** `/r2:judge` is strictly Read-Only; `/r2:plan` is strictly Read-Only except writing/editing `plan.md`.
- **No root-level specialist loading (when delegating):** When delegating to `.agents/agents/r2-*.md`, root `/r2` MUST NOT read or activate any specialist `SKILL.md` files itself.
- **Inline-First Scope:** For `<= 3` file single-surface tasks executed inline, read ONLY the 2–3 relevant specialists and emit `SKILLS LOADED:` before editing.
