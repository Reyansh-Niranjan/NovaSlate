---
trigger: always_on
---

# R2 Runtime Token Efficiency Policy

**ALWAYS-ON WORKSPACE RULE FOR CONTEXT & TOKEN OPTIMIZATION**

> [!IMPORTANT]
> **Precedence:** `r2-skill-gate.md` strictly outranks this rule. Token efficiency NEVER excuses skipping specialist `SKILL.md` reads or omitting the `SKILLS LOADED:` receipt inside a delegated `/r2:*` subagent.

## 1. Subagent-Isolated Specialist Loading
- **Turn-1 Zero-Bloat:** Specialist skills reside in `.agents/r2-specialists/<name>/SKILL.md` (outside `.agents/skills/`), so Turn 1 only indexes `/r2*` command skills.
- **Root `/r2` Delegates Immediately:** Root `/r2` loads zero specialist skills itself and delegates directly to the matching `/r2:*` subagent defined in `.agents/r2-subagents.json`.
- **Direct Full Reads:** Inside the delegated subagent, read only its Commons + mapped domain specialist `SKILL.md` files (paginating past line 800 if needed).

## 2. Context-Mode & Tool Batching
- **Batch Tool Calls:** Combine independent `read_file`, `grep_search`, and `run_command` calls in parallel turns.
- **Bounded Reads:** Use `StartLine` and `EndLine` when inspecting large source files (over 250 lines).
- **Concise Output:** Keep status updates brief and avoid repeating file contents already observed in tool outputs.
