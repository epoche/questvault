---
name: questvault-delivery
description: Standard end-to-end engineering, progressive-disclosure domain checklists, 4-layer QA (verify:gate + independent white-box audit + verify:dist/4-viewport E2E + visual screenshot check), and GitHub Pages deployment SOP for QuestVault (epoche/questvault). Use whenever building features, fixing bugs, expanding curricula, generating storybook WebP art, or updating CI/security/sync in QuestVault.
---

# QuestVault Delivery & 4-Layer QA SOP (`questvault-delivery`)

Follow this end-to-end workflow for every code, curriculum, artwork, sync, or CI change in QuestVault, in strict alignment with `AGENTS.md` and `DESIGN.md`. Communicate with the user exclusively in **繁體中文（台灣用語）**.

---

## Progressive Disclosure — Load Only the References You Need

Before implementing, read ONLY the reference files matching the directories/systems you will touch (keeping context tight and attention focused):

| Files / Systems You Are Changing | Required Reference to Read |
| :--- | :--- |
| `src/core/repository.ts`, `stateMerge.ts`, `cloudSync*`, `weeklyReport*`, `economy*`, `externalCourses*`, `AppErrorBoundary`, IndexedDB stores, `PlayerState` | [`./references/security-and-state.md`](./references/security-and-state.md) |
| `src/ui/**`, `src/index.css`, SVG artwork, Motion animations, Web Audio, Canvas 2D export, iPad Safari, `e2e/smoke.py` | [`./references/ui-svg-ipad-e2e.md`](./references/ui-svg-ipad-e2e.md) |
| `public/art/**`, `generate_image`, `scripts/optimize_art.py`, `CritterRoomArt`, `CollectibleArt`, `packFoilDetails`, Storybook packs/decors | [`./references/art-webp-pipeline.md`](./references/art-webp-pipeline.md) |
| `src/subjects/**`, `src/core/exam/**`, `src/core/analytics.ts`, G2–G6 English / Spelling / Math / Chinese / Explore / Logic | [`./references/curriculum-moe.md`](./references/curriculum-moe.md) |
| Layer 2 independent `research` subagent audit (required for EVERY core/UI/content change) | [`./references/whitebox-audit.md`](./references/whitebox-audit.md) |

---

## Step 0 — Think Beyond Scope & Align Before Coding

Activate global skill **`proactive-thinking-partner`** before writing code for any new feature, architectural change, multi-module integration, or refactor (skip only for pure Q&A, already-approved `/plan` execution, or unambiguous single-cause small fixes):
1. Inspect live source files and surface blind spots, cross-module side effects, simplification opportunities, and whether a rule should be mechanically enforced in tests/scripts instead of prose.
2. Challenge awkward existing abstractions when a cleaner structural upgrade is justified.
3. Propose options and align via concise `ask_question` choices (recommended first, Taiwan TC) before editing.

---

## Step 1 — Implement with Domain Guardrails

1. Read the applicable `./references/*.md` file(s) from the routing table above.
2. Prefer **single-source, mechanical enforcement** over copy-pasting prose:
   - Reuse `useSafeTimers`, `useMasteryQueue`, `useDialogA11y`, `PlacementShell`, `playerActions`, `SessionRouter`, and `PACK_RENDERER_BY_PACK_ID` `Map`.
   - Keep `vite.config.ts` leaf chunks clean (all JS chunks `< 500 kB`, `shared-core < 80 kB`, `index < 380 kB`, `0` circular chunks; never pull `analytics.ts` or heavy subject catalogs into `shared-core` or Home `index`).
   - If global catalog counts change, update `tests/catalogInvariants.test.ts` (Single Source of Truth) and keep `DESIGN.md` / `GLOSSARY.md` synced.

---

## Step 2 — Layer 1: Tests, Fuzz & Mechanical Gate

1. Add/update unit tests (edge cases, tampered JSON sanitization, `mergePlayerStates` deep-clone isolation, v1/v2 roundtrip, sandboxed Apps Script `doPost`, math fuzz). Always use `getMasteryKey(word, subjectId)` from `src/core/mastery.ts` — never hardcode key prefixes.
2. Add `happy-dom` React Testing Library coverage in `tests/ui/`:
   - For Motion components (`<App />`, `PlacementShell`, `PackOpeningModal`), set `MotionGlobalConfig.skipAnimations = true` in `beforeAll` and restore in `afterAll` (prevents WAAPI `AbortError` unhandled rejections on unmount).
   - For reduced-motion tests, wrap in `<MotionConfig reducedMotion="always">` and assert BOTH immediate reveal AND suppressed decorative effects.
   - For new/modified SVGs, test concurrent dual instances for zero duplicate `<defs>` IDs and valid `url(#...)` refs.
3. Extend `e2e/smoke.py` for newly added interactive flows, Canvas pointer actions, mobile `390px` card geometry, or new WebP art.
4. Run the unified Layer 1 mechanical gate (`tsc --noEmit` + full Vitest including `engineeringGuard`, `designSystemGuard`, `storybookPacks`, `contentQualityGuard`, `catalogInvariants`):
   ```bash
   npm run verify:gate
   ```

---

## Step 3 — Layer 2: Independent White-Box Audit (Mandatory Zero-Bug Gate)

1. Invoke an independent `research` subagent (`invoke_subagent`, `TypeName: "research"`, `Model: "inherit"`) using the file-routed rubric in [`./references/whitebox-audit.md`](./references/whitebox-audit.md), passing the exact list of modified files.
2. **Hard Gate**: Fix EVERY reported objective bug, add regression tests guarding against each bug, and run Pass-2 verification until the auditor explicitly returns **`0 Objective Bugs — PASS`**.

---

## Step 4 — Layer 3 & Final Gate: Production Build, Dist Budgets, E2E & Visual QA

1. Run the production build, single-source dist verifier (`JS chunks + public↔dist WebP parity & budgets + dist/sw.js precache`), and 4-viewport Playwright E2E gate (`390×844`, `768×1024`, `1024×768`, `1280×800`, fresh + lived-in stressed fixture):
   ```bash
   npm run build && npm run verify:dist && python3 e2e/smoke.py --dist dist
   ```
2. **Visual Checks (mandatory when touching UI, layout, SVG, or WebP assets)**:
   - Transparent WebP cutouts (`decor/*.webp`, `figurines/*.webp`): inspect split **Dark Indigo (`#1E1B4B`) + Warm Wood** QA contact sheet via `view_file` (see [`./references/art-webp-pipeline.md`](./references/art-webp-pipeline.md)).
   - UI / layout / SVG changes: capture real Playwright screenshots into `<artifact_dir>/scratch/` at `1024×768 @2x`, `390×844 @2x`, and `1280×800 @2x` (including lived-in stressed state & open drawers/menus when relevant; seed `version: 1` and call `window.scrollTo(0, 0)` before `full_page=True`), inspect EVERY PNG via `view_file`, and re-run `npm run verify:all && python3 e2e/smoke.py --dist dist` after any polish.

---

## Step 5 — Rebase, Push & Verified Live Deployment

1. Inspect `git status -s` and `git diff --stat` to confirm zero untracked scratch/temp files.
2. **Multi-Session Rebase Discipline**: Run `git fetch origin`. If `origin/main` advanced, run `git rebase origin/main` and re-run **`npm run verify:all && python3 e2e/smoke.py --dist dist`** on the rebased tree before pushing.
3. Commit with a conventional commit message and push:
   ```bash
   git add -A && git commit -m "feat(...): ..." && git push origin main
   SHA=$(git rev-parse HEAD)
   ```
4. Track the exact GitHub Actions workflow run matching `headSha == $SHA` (never trust `--limit 1` blindly), confirm BOTH `build` and `deploy` succeed, and verify `HTTP/2 200` on the live URL (plus any new `/art/.../*.webp` paths):
   ```bash
   RUN_ID=""
   for i in $(seq 1 15); do
     RUN_ID=$(gh run list --workflow=deploy-pages.yml --limit 10 --json databaseId,headSha --jq ".[] | select(.headSha == \"$SHA\") | .databaseId" | head -n 1)
     if [ -n "$RUN_ID" ]; then break; fi
     sleep 2
   done
   gh run watch "$RUN_ID" --exit-status
   gh run view "$RUN_ID" --json status,conclusion,jobs --jq '{status, conclusion, jobs: [.jobs[] | {name, conclusion}]}'
   curl -sI https://epoche.github.io/questvault/ | head -n 5
   ```
5. Report results concisely in **繁體中文（台灣用語）** with test counts, white-box PASS, dist/WebP/E2E verification, commit SHA, Actions Run ID, live URL, and clickable `file://` links.
