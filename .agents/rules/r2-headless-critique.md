---
trigger: always_on
---

# R2 Headless Critique & Verification

When executing a coding, debugging, or config task without `/r2:plan` or `/r2:judge`, enforce these checks:

1. **Read Before Editing:** Read every target file and relevant sibling/handler files first. Never assume runtime, retry, error, or caching behavior from memory or filenames.
2. **Preserve Existing Rules & Handlers:** Do not delete existing rules, `@font-face` / CSS blocks, or error/`catch` handlers as a shortcut around missing assets.
3. **Verify Requirements & Boundary Cases:** Check every explicit prompt requirement and edge case (normal, empty, unclosed/malformed inputs) against the actual diff before finishing.
4. **Run Verification After Final Edit:** Run existing tests or a quick inline reproduction check (`python -c` / `node -e`) after your final edit and confirm all checks pass.
5. **Deslop Diff Check (3-Line Rule):**
   - Strip extra comments that are unnecessary or inconsistent with local style.
   - Remove abnormal defensive checks / `try/catch` blocks on trusted paths and `as any` casts used to bypass types.
   - Flatten deeply nested control flow with early returns while keeping behavior unchanged.
