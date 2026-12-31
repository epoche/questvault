# UI, SVG, Motion, iPad Safari & 4-Viewport E2E Guardrails

Load this reference when modifying `src/ui/**`, `src/index.css`, SVG artwork, Motion animations, Web Audio, Canvas 2D exporters, or `e2e/smoke.py`.

---

## 1. Sandbox, React Purity, Hooks & Modal Discipline

- **Mechanically Enforced in `tests/engineeringGuard.test.ts`**:
  - Zero `<form` or `type="submit"` anywhere in `src/` (even in comments).
  - Zero bare `window.speechSynthesis` / `\bspeechSynthesis\b` in `src/ui/` — always route TTS through `audioService` (`src/core/audio.ts`).
  - Zero raw `useReducedMotion(` in `src/` — always use **`Boolean(useReducedMotionConfig())`** (`useReducedMotion()` caches `matchMedia` globally per JS realm, breaking test mocks).
- **Shared Hooks & Purity**:
  - Use `useSafeTimers` (`src/ui/hooks/useSafeTimers.ts`) to auto-cancel timers and stop speech on unmount. Mirror mutable options into a `ref`; **never** put changing options into an unmount-cleanup `useEffect` dependency array.
  - Use `useMasteryQueue` for mastery re-queue loops; same-tick sequential hooks (`reset()` + `recordAnswer()`) must pair a synchronous `stateRef` with pure transitions.
  - Never call another `setState`, mutate refs, or schedule timers inside a `setState((prev) => ...)` updater callback (breaks under `<React.StrictMode>`).
  - For root-mounted persistent modals (e.g., `PackOpeningModal`), key internal reveal state to the active entry object reference (`entry === activeEntry`) and pass `resetKey={activeEntry}` so 2nd+ opens or consecutive duplicate pulls never flash stale frames.
- **Modals, Live Drafts & Navigation Safety**:
  - Mount `useDialogA11y` with `role="dialog"` / `aria-modal="true"` on every modal/drawer (focus trap, `Escape`, focus restore).
  - Form modals hydrated on open (e.g., `WeeklyReportModal`) must derive preview and submission strictly from live draft state — never silently fall back to erased `saved*` values.
  - Apply `max-h-[58vh] overflow-y-auto` to expandable code/settings drawers inside fixed-height modals so iPad landscape (`768px` height) never clips content.
  - Protect mid-quiz navigation via `isProtectedQuizSession` in `App.tsx`, and respect iPad keyboard avoidance (`useKeyboardSafeArea`) on typing inputs.

---

## 2. SVG Artwork, Warm Cocoa Ink & Motion Hygiene

- **Unique IDs & Static-Scan Trap** (enforced by `tests/designSystemGuard.test.ts`):
  - Every `<linearGradient>`, `<radialGradient>`, `<clipPath>`, `<mask>`, `<filter>`, and `<pattern>` `id` in `src/ui/artwork/` MUST be namespaced via `React.useId()`.
  - `tests/designSystemGuard.test.ts` recursively bans static `id="..."` / `id='...'` / `id={"..."}` AND literal `data-testid="..."` inside `src/ui/artwork/`. Always use semantic `data-*` attributes (`data-decor-prop`, `data-pack-texture`, `data-particle-kind`, `data-scene-art`, `data-variant`, `data-ambient-mood`) instead of `data-testid`.
- **Warm Cocoa Ink & Axis-Aligned Gradients** (enforced by `tests/designSystemGuard.test.ts`):
  - Never use stark `#000`, `#000000`, `black`, `#1C1917`, or `#0F172A` as SVG `stroke` colors in `src/ui/artwork/` (inline, variable-indirected, object property, or default param). Use Warm Cocoa (`#4A3426` / `#5C4033`) or hue-matched deep tones.
  - Any strictly horizontal (`y1 === y2`) or strictly vertical (`x1 === x2`) SVG `<line>` stroked by a `<linearGradient>` MUST declare `gradientUnits="userSpaceOnUse"` with explicit coordinates (default `objectBoundingBox` has 0 height/width and renders invisible in browsers).
- **Transform Separation & Performance**:
  - Never combine SVG `transform="translate(...)"` with a CSS transform animation class on the same `<g>` (CSS overrides SVG transform and teleports elements to `(0, 0)`). Nest `<g transform="translate(x, y)"><g className="...">...</g></g>` and keep grounded contact shadows outside animated `<g>`.
  - Merge repetitive decorative SVG primitives into consolidated `<path>` nodes and wrap high-frequency artwork (`PackEnvelopeArt`, `VectorParticleSvg`, `CelebrationBurstLayer`) in `React.memo`.
  - Mount outer 3D-card celebration bursts (`CelebrationBurstLayer`) using squircle perimeter coordinates clearing the card bezel at `z-20` after the `z-10` perspective card.
- **Reduced Motion & CSS Rules**:
  - Animate GPU-composited properties only (`transform`, `opacity`), register every new animation class in `src/index.css` `@media (prefers-reduced-motion: reduce)`, and scope `display: none` strictly to decorative-only classes (never critters/cards).
  - Keep `--qv-font-display` free of Japanese JIS fonts (never place `Hiragino Maru Gothic ProN` ahead of `PingFang TC`).
  - Keep the iOS `16px` anti-zoom floor scoped to sub-16px utility classes — never write bare `input, textarea, select { font-size: 16px !important; }`.
  - Always use subpath-safe `./art/...` (never `/art/...`) and put `pointer-events-none` on decorative scene backdrops and scrim overlays.

---

## 3. iOS Safari Web Audio & Offline Canvas 2D Export

- **Looping/Ambient Web Audio (`src/core/ambientSound.ts`)**:
  - Handle BOTH `'suspended'` and iOS Safari non-standard `'interrupted'` `AudioContext.state`.
  - Guard async `ctx.resume()` completion with a monotonic `sessionToken` so stopped sessions never emit ghost notes.
  - Auto-stop on `audioService.subscribeMute` and disconnect short-lived `OscillatorNode`/`GainNode` in `osc.onended`.
- **Offline Canvas 2D Export (`src/ui/components/RoomPostcardExporter.ts`)**:
  - Preserve natural aspect ratio (`Math.min(boxW / natW, boxH / natH)`, matching SVG `xMidYMid meet`) when drawing non-square transparent WebPs.
  - Serialize live DOM `<svg>` strictly via a scoped semantic selector (e.g., `[data-room-critter-art] svg`, never bare `svg`) using `data:image/svg+xml;charset=utf-8,...` to avoid cross-origin or Blob races.
  - Truncate dynamic user text and pass `maxWidth` to `ctx.fillText` so long names never collide with badges.

---

## 4. Responsive Geometry & 4-Viewport Playwright E2E Discipline

- **Cross-OS Font Buffer & Real-Data Overflow**:
  - `scrollWidth <= innerWidth` misses internal `min-w-0` + `shrink-0` sibling collisions, and macOS/iPadOS/Windows fonts (`PingFang TC` / `Bricolage Grotesque`) render 8–15% wider than headless Linux Chromium.
  - Design headers/toolbars with **`>= 16px` desktop (`>= 6px` mobile)** inter-group breathing room under lived-in worst-case data (`tokens: 2580`, claimable red Vault achievement badge, long player name, saved voice-memo entry, EN + `zh-TW` modes, open `[role="menu"]`). Stack narrow `390px` action banners vertically (`flex-col sm:flex-row`).
- **Zero-Flake Playwright & Screenshot Rules**:
  - Never use fixed `page.wait_for_timeout(ms)` sleeps to race animations (e.g., `PackOpeningModal` shake ignores `Escape`). Wait for concrete DOM state (`wait_for_selector`, `wait_for(state="detached")`).
  - When seeding `localStorage['questvault.player.v1']` for screenshots, ALWAYS include `version: 1` (plus valid `tokens` & `vault`) so `repository.ts` never triggers the corrupt-storage lock banner.
  - Always call `window.scrollTo(0, 0)` right before `full_page=True` screenshots so sticky headers never float mid-frame.
  - Inspect EVERY captured PNG (`1024×768 @2x`, `390×844 @2x`, `1280×800 @2x`) via `view_file`.
