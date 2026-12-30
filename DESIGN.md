# QuestVault Design System v2.0 (`DESIGN.md`)

> **Multi-Agent Visual Contract**: This document is the single source of truth for **every** human designer and AI agent contributing UI, SVG diagrams, arcade artwork, or watercolor WebP assets to QuestVault. Core invariants are enforced automatically by `tests/designSystemGuard.test.ts` and `tests/storybookPacks.test.ts`.

---

## 1. Visual World & Core Philosophy

- **Signature Aesthetic**: **Warm Storybook Watercolor × Cozy Tactile Studio**（暖繪本水彩 × 溫潤工作坊）.
- **Target Audience**: 9–10 year old US 4th grader (English-dominant, fluent Mandarin speaking/listening, building Traditional Chinese reading toward Grade 6 / Taiwan junior high) who loves Blooket's snappy four-color tactile loop, mystery pack rituals, storybook picture-book art, and miniature room decorating — confident, refined, cozy, and lively, **never** preschool/babyish and **never** harsh neon-black clip art.
- **Lighting & Canvas**: Sunlit studio cream parchment (`#FAF7F2`) paired with elevated crisp white/warm-ivory studio cards (`#FFFFFF` / `#FFFDF9`), grounded by Espresso Ink (`#1C1917`) for UI reading clarity and **Warm Cocoa Ink (`#4A3426` / `#5C4033`)** for every illustrated outline, creature, prop, and diagram.
- **Canonical Token File**: `src/ui/designTokens.ts` & `:root` variables in `src/index.css`.

---

## 2. Three Visual Lanes (Strict Consistency Contract)

Every visual element in QuestVault belongs to one of three harmonized lanes. **Never mix lane rules** (for example, never put harsh `#000000` vector cartoon outlines inside a cozy watercolor studio, and never sacrifice legibility in an academic diagram for vague decorative wash):

### Lane 1 — Storybook Watercolor WebP (Hero Worlds & Collectibles)
- **Where**: 8 Critter Rooms (`public/art/rooms/`), 3 Storybook Scene Backdrops (`public/art/scenes/` — Adventure Map, Boba Café, Deep-Sea Fishing), 28 Transparent Decor Props (`public/art/decor/`), 22 Pack Foil Covers (`public/art/packs/`), 80 Full-Art Storybook Cards (`public/art/cards/`), and 80 Transparent Watercolor Figurines (`public/art/figurines/`).
- **Art Direction**: Hand-painted children's picture-book watercolor & gouache with delicate **warm cocoa brown ink contours (`#5C4033` / `#4A3426`)**, soft cream paper grain, cozy sunlit bounce light, and gentle storybook proportions.
- **Strict Rules**:
  - **Style-Reference Locking**: Every new `generate_image` call MUST pass an existing storybook room WebP (typically `public/art/rooms/strawberry-cafe.webp`, `boba-beach.webp`, or `coral-pearl-palace.webp`) in `ImagePaths`.
  - **Batch Limit**: Cap parallel `generate_image` calls to **5–6 per batch** to avoid transient quota throttling.
  - **Zero In-Image Garbled Text**: Prompt explicitly for zero embedded English/Chinese text or watermarks inside generated artwork (all card titles, numbers, badges, and interactive UI text are rendered crisply by React).
  - **2-Up Dynamic Seam Splitting**: When generating 2 figurines side-by-side in a 16:9 sheet, detect the cut seam using the **vertical minimum foreground projection column** (never hardcode `50%`, which clips wide noses, wings, or whiskers).
  - **Dual-Backdrop Alpha QA**: Every transparent cutout (`decor/*.webp`, `figurines/*.webp`) MUST carry a true WebP Alpha channel and pass visual inspection on a split **Warm Wood + Dark Indigo (`#1E1B4B`)** QA contact sheet with zero pale halo.
  - **Subpath-Safe `./art/` & Non-Blocking Overlays**: Always reference art assets via relative `./art/...` paths (never leading `/art/...`, which 404s under GitHub Pages `/questvault/`), and mark decorative scene images and scrim overlays with `pointer-events-none` so interactive controls remain clickable.
  - **Exact Tiered Budgets** (221 WebPs total, enforced by `tests/storybookPacks.test.ts` + `.github/workflows/deploy-pages.yml`):
    - `rooms/*.webp`: `1600×900`, `< 250 kB`
    - `scenes/*.webp`: `1200×675`, `< 200 kB`
    - `decor/*.webp`: Alpha required, longest edge `240px`, `< 50 kB`
    - `packs/*.webp`: Classic `360×480` / Storybook `480×720`, `< 50 kB`
    - `cards/*.webp`: `540×720` (3:4), `< 75 kB`
    - `figurines/*.webp`: `288×288`, Alpha required, `< 35 kB`

### Lane 2 — Warm-Cocoa Illustrated Vector SVG (Classic Mascots, Arcades & Stage Props)
- **Where**: 390 Classic Collectibles (`CollectibleArt.tsx`, `phase1/2/2D/6/8Collectibles.tsx`, `extraCollectibles.tsx`), 5 Arcades (`CafeFoodArt.tsx`, `FishingArt.tsx`, `BossArt.tsx`, `TowerDefenseSvg.tsx`), `AdventureMapSvg.tsx`, `SpellingStageSvg.tsx`, `SpellingDiagnosticSvg.tsx`, and `SparkleParticles.tsx`.
- **Art Direction**: Clean, expressive tactile studio vectors that visually belong in the same storybook family as Lane 1.
- **Strict Rules**:
  - **Zero Stark Black Strokes**: NEVER use `stroke="#000"`, `stroke="#000000"`, `stroke="black"`, `stroke="#1C1917"`, or `stroke="#0F172A"` for illustration outlines. Always use **Warm Cocoa (`#4A3426` / `#5C4033`)** or a hue-matched deep shade (`#2D6E49`, `#1E40AF`, `#9A3412`, etc.).
  - **Soft Geometry**: Prefer `strokeLinecap="round"` and `strokeLinejoin="round"`, soft specular highlights (`fill="#FFFFFF"` at `0.35–0.7` opacity), subtle warm gradients, and grounded contact shadows (`rgba(74, 52, 38, 0.14–0.22)`).
  - **2D-in-2.5D Room Harmony**: Classic SVG mascots inside watercolor rooms render via `CollectibleArt variant="figurine"` (warm-white die-cut standee rim + honey-oak pedestal, gold when Shiny + `ambientMood: 'day' | 'night'`).

### Lane 3 — Crisp Storybook-Warm Academic Diagrams (Math, Science, Social, Logic & Parent Charts)
- **Where**: `ExploreScienceSvg.tsx`, `ExploreSocialSvg.tsx`, `MathVisual.tsx`, `ClockMeasureSvg.tsx`, `BarModelSvg.tsx`, `SvgFraction.tsx`, `LogicVisual.tsx`, `SpatialVisual.tsx`, `ParentTrendSvg.tsx`.
- **Art Direction**: Illustrated children's encyclopedia diagrams — clear enough for instant Grade 2–6 comprehension, warm enough to feel hand-crafted on sunlit cream paper rather than raw wireframe "programmer art".
- **Strict Rules**:
  - **Organic Forms Over Primitive Stick-Figures**: Living subjects (plants, roots, leaves, petals, insects, organs, animals, Taiwan coastline) MUST use sculpted Bézier `<path>` curves, layered tonal shading/gradients, and anatomical fidelity — never flat disconnected circles/rectangles.
  - **Warm Parchment Stage**: Default diagram backgrounds use `#FFFDF9` / `#FAF5EC` (or theme-appropriate soft sky/water gradients) with warm cocoa borders (`#E5DAC8`) and warm cocoa ink (`#4A3426` / `#5C4033`) for axes, pointers, and labels.
  - **Zero Label Collision & Safe Margins**: Keep all text labels, callout badges, and leader lines inside an explicit safe inset (`>= 12px` from viewBox edges) with clear separation from diagram artwork.
  - **Strict Anti-Spoiler Gate**: When `revealed === false`, NEVER display answer numbers, hidden part names, or solution highlights.

---

## 3. Bilingual Surface Contract

- **English & Shared Game Arenas** (`HomeView` English/Math, `SpellingHubView`, `SpellingDiagnosticView`, `SpellingStudyListView`, `MarketView`, `VaultView`, `CritterRoomPanel`, `AchievementWall`, and `LogicLabView` launched from English/Math): Default **English-first** UI with optional Traditional Chinese (`zh-TW`) meanings/hints.
- **Traditional Chinese, Taiwan 108 Explore & Parent Corner** (`HomeView` Chinese, `ChineseRunView`, `ExploreLabView`, `ParentView`, `WeeklyReportModal`, `ExternalLessonCheckInModal`, and `LogicLabView` launched from Chinese): Natural **Taiwan Traditional Chinese（台灣繁體中文）** with optional toggleable 1:1 Taiwan MOE Zhuyin (`注音：開/關`, off by default) and plain-English bridges. Zero Simplified Chinese and zero Mainland idioms.

---

## 4. Palette & Semantic Tokens (`src/ui/designTokens.ts` + `src/index.css`)

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas | `--qv-canvas` | `#FAF7F2` | App background, warm studio paper |
| Surface | `--qv-surface` | `#FFFFFF` | Cards, Run panels, modals, inputs |
| Surface Warm | `--qv-surface-warm` | `#FFFDF9` | Storybook cards, diagram stages, binder sheets |
| Surface Subtle | `--qv-surface-subtle` | `#F3EFE7` | Secondary trays, disabled slots, Vault silhouettes |
| UI Ink Primary | `--qv-ink` | `#1C1917` | UI headings, body copy, high-contrast labels |
| UI Ink Muted | `--qv-ink-muted` | `#57534E` | Definitions, helper text, secondary metadata |
| **Cocoa Deep** | `--qv-cocoa-deep` | `#4A3426` | **Canonical SVG illustration & diagram outline** |
| **Cocoa Mid** | `--qv-cocoa-mid` | `#5C4033` | **Storybook watercolor ink, pack contours** |
| **Cocoa Soft** | `--qv-cocoa-soft` | `#7C5D4A` | Sketch inner lines, callout leaders, axis ticks |
| Border Subtle | `--qv-border` | `#E7E2D8` | Crisp `1.5px` warm structural card outlines |
| Primary Cobalt | `--qv-cobalt` | `#2563EB` | Primary CTA, active Nav, Run focus |
| Token Gold | `--qv-gold` | `#F59E0B` | Token currency, Chest glow (ALWAYS `#1C1917` ink!) |
| Mastery Emerald | `--qv-emerald` | `#059669` | Correct answers, completed quests & badges |
| Gentle Coral | `--qv-coral` | `#E11D48` | Soft retry nudge (never harsh alarm red) |

- **Warm Neutral Discipline**: In Tailwind UI classes, prefer warm `stone-*` / `amber-*` / `orange-*` neutrals (`border-stone-200`, `text-stone-700`, `bg-[#FAF7F2]`) over cold blue-gray `gray-*` / `slate-*` whenever building card shells, modals, or trays so every page shares one sunlit atmosphere.

### Rarity Tiers (6 Tiers, 58 Packs / 470 Collectibles)

| Rarity | Base Drop Rate | Badge / Glow Color | Resale Tokens | Standard Melt Dust |
| :--- | :--- | :--- | :--- | :--- |
| Common | 48% | `#64748B` (Slate) | 5 | 1 |
| Uncommon | 28% | `#059669` (Emerald) | 10 | 2 |
| Rare | 14% | `#2563EB` (Cobalt) | 20 | 5 |
| Epic | 6.5% | `#7C3AED` (Violet) | 35 | 12 |
| Legendary | 2.7% | `#D97706` (Solar Gold) | 75 | 25 |
| Chroma | 0.8% | Iridescent Prismatic Foil (`#EC4899` → `#06B6D4` → `#F59E0B`) | 150 | 60 |

- **Pack Economy**: 48 Classic Packs (Mini 20 / Standard 25 / Deluxe 30 Tokens, 390 SVG collectibles) + **10 Storybook Edition Packs** (Deluxe 35 Tokens each, 80 full-art 3:4 watercolor flip-lore cards + 80 transparent figurines, +50 Tokens & +25 Star Dust set completion reward).
- **Soft Pity & Guarantees**: 2× Epic+/Legendary+/Chroma odds starting at 10 dry pulls; guaranteed Epic+ at 15 dry pulls; independent guaranteed Legendary+ at 35 non-Legendary/Chroma pulls.

---

## 5. Visual Zones & Spatial Atmosphere

1. **Quest HQ (`HomeView`, `TodayMissionBoard` & Run Stages)**: Crisp white/warm-ivory cards over sunlit `#FAF7F2`, paired with `BLOOKET_CHOICE_PALETTE` four-color tactile answer buttons and grade-adaptive G2–G6 shelves.
2. **Two-Wing Boutique Pack Market (`MarketView`)**: Warm golden boutique counter (`#FFFDF7` → `#FFF2D9`), defaulting to `🎨 繪本典藏館` (10 deluxe storybook themes, `MARKET_PAGE_SIZE = 12` — auto-paginates once >12 themes), one-tap switch to `✨ 經典盲盒館` (48 packs, 8 categories, 12/page pagination), cross-wing live CN/EN search (including 48 classic pack Taiwan TC aliases), quick filters (`隱藏已集齊` / `只看買得起`), and anti-accidental `ConfirmOpenPackModal`.
3. **Hardcover Collector Binder (`VaultView`)**: Warm linen binder spine (`#FFFDF8` → `#FAF4E8`), stitched Favorite Shelf, 6-tier physical holographic `CollectibleCardFrame` with 3D flip lore & `StorybookCardInspectModal`, single-row iPad `1024px` rarity + sort tray, and room residency badges.
4. **My Critter Room 5.0 (`CritterRoomPanel` & `CritterRoomArt`)**: 8 2.5D storybook diorama WebPs (`1600×900`) + 28 transparent watercolor decor WebPs (12 starter + 4 Adventure exclusives + 12 Boutique Furniture Workshop items) + 80 transparent watercolor Storybook figurines (and 390 acrylic-standee Classic figurines) with `ambientMood` day/night fusion, per-room 8 furniture slots, window magic, party dance, layout presets, Daily Buddy Wish quest, Polaroid postcard PNG export, Web Audio cozy sound box, and bilingual + Storybook lore pop-quizzes.
5. **6-Tab Parent Corner (`src/ui/views/parent/`)**: Clean, scannable warm-studio dashboard (總覽 / OneStudy+ / 每週排課 / 每週考卷 / 學習紀錄 / 設定) featuring 2-year flexible trend charts (`ParentTrendSvg`), 114 official Taiwan 115-year textbooks, Weekly Gatekeeper Exam studio, and A4 PDF / hardened-webhook `WeeklyReportModal` with `max-h-[58vh] overflow-y-auto` scrollable drawers for iPad `768px` height safety.

---

## 6. Typography & Iconography Contract

- **Display / Headings (`--qv-font-display`)**: `'Bricolage Grotesque', 'Plus Jakarta Sans', 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif` (700–800, tracking `-0.02em`). **NEVER** place Japanese JIS fonts (e.g. `Hiragino Maru Gothic ProN`) ahead of `PingFang TC`.
- **Body / Controls (`--qv-font-sans`)**: `'Plus Jakarta Sans', 'PingFang TC', 'Noto Sans TC', 'Hiragino Sans TC', 'Microsoft JhengHei', -apple-system, BlinkMacSystemFont, sans-serif`.
- **Taiwan Bopomofo (`ruby rt`)**: Bold `PingFang TC` / `Noto Sans TC` with `0.02em` tracking; mixed CJK + numbers render numbers as atomic inline spans (`RubyWord` / `RubySentence`) so post-digit Zhuyin never shifts.
- **Tabular Numerals & Input Floor**: Always apply `.tabular-nums` on balances, timers, combos, and percentages; keep `<input>`/`<textarea>`/`<select>` at `>= 16px` to prevent iOS Safari zoom.
- **Iconography vs Emoji**:
  - Structural nav, toolbars, modal controls, and settings actions use **`lucide-react`** icons (consistent `1.75–2px` stroke).
  - Stage celebrations and Rare+ pack bursts use **`SparkleParticles.tsx`** warm-cocoa SVG vector particles (14 glyphs).
  - Playful Emoji accents are intentionally permitted for compact topic badges, room tabs, reward banners, and kid-friendly cues (avoid duplicating the same icon twice side-by-side).

---

## 7. Depth, Motion & Accessibility Floor

- **Soft Offset Elevation**: `.qv-surface` (`0 2px 0 #E5DFD3, 0 8px 24px -14px rgba(28, 25, 23, 0.14)`); interactive compression `.qv-btn:active` (`translateY(1.5px) scale(0.985)`).
- **Authored Motion**:
  - 3-Stage Mystery Pack Ritual (`shaking` → `tearing` → 3D `rotateY` spring reveal + squircle `CelebrationBurstLayer` mounted at `z-20` above perspective card).
  - Always check reduced motion via **`Boolean(useReducedMotionConfig())`** (never raw `useReducedMotion()`). Animate GPU-composited properties only (`transform`, `opacity`), and register every `@keyframes` class inside `@media (prefers-reduced-motion: reduce)` with `display: none` scoped strictly to decorative-only classes.
- **SVG & A11y Invariants**:
  - Every `<defs>` ID in `src/ui/artwork/` MUST use `React.useId()` (zero static `id="..."` or `data-testid="..."` inside `src/ui/artwork/`).
  - Never put SVG `transform="translate(...)"` and a CSS transform animation class on the same `<g>`; keep grounded contact shadows outside animated `<g>`.
  - Amber Gold (`#F59E0B`) surfaces ALWAYS pair with dark espresso ink (`#1C1917`, 8.3:1 contrast) — never white text.
  - Touch targets `>= 44px` on iPad/Mobile; every modal uses `useDialogA11y` (`role="dialog"`, `aria-modal="true"`, focus trap, `Escape`, focus restore); every route renders strictly one `<h1>` with zero horizontal overflow at `390px`, `1024px`, and `1280px`.

---

## 8. Automated Enforcement (`tests/designSystemGuard.test.ts` + `tests/storybookPacks.test.ts`)

Every PR / commit is automatically gated on:
1. **Zero Stark-Black SVG Outline Drift**: Blocks pure `#000`/`#000000`/`stroke="black"` and unapproved harsh `#1C1917`/`#0F172A` strokes in `src/ui/artwork/`.
2. **Design Token & Taiwan TC Font Purity**: Verifies `--qv-canvas`, `--qv-cocoa-deep`, `--qv-cocoa-mid`, zero JIS font before `PingFang TC`, and `prefers-reduced-motion` rules in `src/index.css`.
3. **Full WebP Binary Header, Alpha, Zero-Orphan & CI Parity**: Pure-Node RIFF/WebP header check on every room, scene, decor, pack, card, and figurine WebP + exact 1:1 parity with `.github/workflows/deploy-pages.yml`.
4. **Concurrent SVG `useId()` Isolation & Transform Safety**: Verifies zero duplicate `<defs>` IDs and zero transform+animation conflicts.
