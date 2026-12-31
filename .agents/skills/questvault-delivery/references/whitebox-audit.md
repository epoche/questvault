# Layer 2 Independent White-Box Audit Rubric (`research` Subagent)

Invoke an independent `research` subagent (`invoke_subagent`, `TypeName: "research"`, `Model: "inherit"`) after Layer 1 (`npm run verify:gate`) passes. Supply the exact modified file list and select ONLY the audit sections below matching those files so the audit is razor-sharp with zero noise.

---

## Mandatory Output Contract

Instruct the `research` subagent to report **strictly OBJECTIVE BUGS** (not stylistic opinions):
- For every bug found, report: **`Severity (P0/P1/P2)` + `file:line` + concrete trigger/exploit path + minimal fix**.
- If zero objective bugs exist across all inspected files, explicitly conclude with: **`0 Objective Bugs — PASS`**.
- **Hard Gate**: Fix EVERY reported objective bug, add regression test(s), and run a Pass-2 verification until the auditor returns **`0 Objective Bugs — PASS`**.

---

## File-Routed Audit Checklists

### Domain A — Core State, Sync, Security & Economy (`src/core/**`, `AppErrorBoundary.tsx`)
- [ ] **Write-Read Loop Completeness**: Every newly persisted field or IndexedDB asset (`voiceMemoStore`, `handwritingMemoStore`, etc.) has a working UI read/play/export path and test coverage.
- [ ] **All-Path Secret Scrubbing**: `parentPinHash`, `parentRecoveryHash`, `webhookUrl`, `webhookSecret` are stripped in `repository.ts` AND `AppErrorBoundary.tsx` (`scrubLocalSecretsFromRawJson`, including corrupt JSON), preserved via `mergePreservedLocalSecurity`, and never leak into backups/QV1/URLs.
- [ ] **ADR-0009 Cloud Sync Security**: Credentials stay strictly in `questvault.cloudSync.v1` outside `PlayerState`; URLs strictly locked to `script.google.com` & `docs.google.com`; GAS enforces `LockService` + mandatory `baseRev` (zero `force` bypass) + `mutationId` idempotency + minimal OAuth scopes; secret input masked by default; `#qv-pair=` stripped from history; recovery calls `resetCloudSyncBaselineAfterRecovery`; PN-Counter deltas prevent token refund inflation and deleted item resurrection.
- [ ] **`PlayerState` Dual-Point Sync**: Every new field is optional, sanitized & deep-cloned in BOTH `repository.ts` and `stateMerge.ts`; monotonic merge on daily/weekly claim stamps; explicit `Boolean(...)` for optional toggles in saved snapshots; no in-place array mutations.
- [ ] **Anti-Farming & Zero-Pollution**: Synchronous ref locks on reward/answer/care paths; `priorCompleted`/`skipped` writes no fake `completedAt` and never overwrites real completions; `canClaimChest` requires `realDoneTodayCount > 0`; pity & daily caps reachable and unexploitable.
- [ ] **Dynamic Counter Parity**: `analytics.ts` and `ParentView.tsx` compute denominators dynamically and whitelist-deduplicate built-in IDs identically (`0 <= completed <= total`).

### Domain B — UI, Hooks, Accessibility, iPad Safari & E2E (`src/ui/**`, `src/index.css`, `e2e/smoke.py`)
- [ ] **React Purity & Hook Lifecycle**: Zero side effects inside `setState((prev) => ...)` updaters; no mutable options in unmount-cleanup `useEffect` deps; same-tick stateful hooks pair `stateRef` + pure transitions; persistent root modals key internal state to `entry === activeEntry` + `resetKey`; timers/speech cleaned via `useSafeTimers`.
- [ ] **Modals & iPad Ergonomics**: `useDialogA11y` + `role="dialog"` + `aria-modal="true"`; form modals read strictly from live drafts (never ghost fallback to erased `saved*`); expandable drawers bounded with `max-h-[58vh] overflow-y-auto`; mid-quiz nav protected by `isProtectedQuizSession`.
- [ ] **Audio, Canvas & Reduced Motion**: Zero bare `speechSynthesis` in `src/ui/`; looping Web Audio handles `'suspended'` + `'interrupted'` + `sessionToken` + `osc.onended`; Canvas 2D export preserves aspect ratio (`meet`), scopes SVG selector, and bounds text with `maxWidth`; `Boolean(useReducedMotionConfig())` everywhere; `<MotionConfig reducedMotion="always">` tests assert both reveal and suppressed effects; CSS `display: none` scoped to decorative-only classes; Taiwan TC font stack free of JIS fonts ahead of `PingFang TC`; no unscoped `font-size: 16px !important`.
- [ ] **Geometry & Zero-Flake E2E**: No `min-w-0` + `shrink-0` sibling collision under lived-in worst-case data (4-digit tokens, red achievement badge, long name, EN + `zh-TW`, open menus) with `>= 16px` desktop / `>= 6px` mobile cross-OS buffer; zero `wait_for_timeout` animation races; seed includes `version: 1`.

### Domain C — SVG Artwork, Storybook WebPs & Room Layout (`src/ui/artwork/**`, `public/art/**`, `CritterRoom*`)
- [ ] **SVG Safety**: `React.useId()` on every `<defs>` ID (zero static `id=` or `data-testid=` in `src/ui/artwork/`); zero broken `url(#...)`; Warm Cocoa outlines only (inline, variable, object prop, default param); `gradientUnits="userSpaceOnUse"` on axis-aligned `<line>` gradients; SVG `transform` separated from CSS animation `<g>` with grounded shadows outside animated `<g>`.
- [ ] **WebP & Subpath Safety**: Only relative `./art/...` paths (zero `/art/...`); `pointer-events-none` on decorative backdrops/scrims; `800×450` room bounds and pairwise decor non-overlap; `public/art/` matches live TS catalogs (exact filenames, dimensions, Alpha flags, budgets, zero orphans).

### Domain D — Curriculum, MOE & Pedagogy (`src/subjects/**`, `src/core/exam/**`, `externalCourseTemplates.ts`)
- [ ] **Language & MOE**: Zero Simplified Chinese or Mainland idioms; exact 1:1 MOE Zhuyin alignment & polyphone accuracy; `臺→台` pairing normalization; original kid-friendly English definitions with `___` non-spoiler masking and accurate `a/an`.
- [ ] **Accuracy & Anti-Spoiler**: Exact math arithmetic (no IEEE-754 float drift) and unique non-equivalent distractors; `revealed === false` hides all answer cues on visual diagrams; new curriculum fields visibly rendered in UI (anti-Dead-Feature).

### Domain E — Build, Bundles, SW & CI (`vite.config.ts`, `scripts/**`, `.github/workflows/**`, `package.json`, `AGENTS.md`, `.agents/**`)
- [ ] **Bundles & Offline Cache**: Zero circular imports; no eager pull of `analytics.ts` or heavy subject catalogs into `shared-core` (`< 80 kB`) or `index` (`< 380 kB`); all JS chunks `< 500 kB`; `scripts/verify_dist.mjs` enforces `public/art/ ↔ dist/art/ ↔ dist/sw.js` 100% parity and zero unreplaced SW placeholders.
- [ ] **Docs & Rules Integrity**: `AGENTS.md` `<= 20,000` bytes; `.agents/skills/questvault-delivery/SKILL.md` valid frontmatter, concise, zero broken or orphan `references/*.md` links; CI runs `npm run verify:gate` and `npm run verify:dist`.
