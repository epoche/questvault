# QuestVault Design System (DESIGN.md)

## Visual World & Surface Mode

- **Surface Mode**: Operate + Tactile Arcade-Collectible Studio.
- **Audience**: 9–10 year old US 4th grader (English-dominant, fluent Mandarin speaking/listening, building Traditional Chinese reading) who loves Blooket's crisp, snappy reward loops, mystery packs, and collectible room decorating — confident, bright, tactile, and modern, never preschool/babyish.
- **Lighting & Canvas**: Warm sunlit studio parchment (`#FAF7F2`) with crisp elevated white cards (`#FFFFFF`), grounded by deep espresso-ink typography (`#1C1917`) and vibrant arcade accents. High readability on iPad (`1024px`) and Mobile (`390px`) screens under home/classroom lighting.

## Bilingual Surface Contract

- **English & Shared Game Arenas** (`HomeView` English/Math, `SpellingHubView`, `SpellingDiagnosticView`, `SpellingStudyListView`, `MarketView`, `VaultView`, `CritterRoomPanel`, `AchievementWall`, and `LogicLabView` launched from English/Math): Default **English-first** UI with optional Traditional Chinese (`zh-TW`) meanings/hints.
- **Traditional Chinese & Taiwan 108 Explore Arenas** (`HomeView` Chinese, `ChineseRunView`, `ExploreLabView`, `ParentView`, and `LogicLabView` launched from Chinese): Natural **Taiwan Traditional Chinese (台灣繁體中文)** with optional toggleable 1:1 MOE Zhuyin (`注音：開/關`, off by default) and plain-English bridges.

## Palette

| Role | Hex | Usage |
| :--- | :--- | :--- |
| Canvas | `#FAF7F2` | App background, warm paper surface |
| Surface | `#FFFFFF` | Cards, Run stage panels, inputs |
| Surface Subtle | `#F3EFE7` | Secondary trays, disabled slots, Vault silhouettes |
| Ink Primary | `#1C1917` | Headings, body copy, high-contrast labels |
| Ink Secondary | `#57534E` | Definitions, helper text, secondary metadata |
| Border Subtle | `#E7E2D8` | Crisp 1.5px structural outlines |
| Primary Cobalt | `#2563EB` | Primary CTA, active Subject/Nav, Run focus |
| Token Gold | `#F59E0B` | Token currency badge, Chest glow, Combo heat (ALWAYS paired with `#1C1917` ink) |
| Mastery Emerald | `#059669` | Correct answers, completed quests & badges |
| Gentle Coral | `#E11D48` | Soft retry nudge (never harsh alarm red) |

### Rarity Tiers (6 Tiers, 48 Packs / 390 Collectibles)

| Rarity | Base Drop Rate | Badge / Glow Color | Resale Tokens | Standard Melt Dust |
| :--- | :--- | :--- | :--- | :--- |
| Common | 48% | `#64748B` (Slate) | 5 | 1 |
| Uncommon | 28% | `#059669` (Emerald) | 10 | 2 |
| Rare | 14% | `#2563EB` (Cobalt) | 20 | 5 |
| Epic | 6.5% | `#7C3AED` (Violet) | 35 | 12 |
| Legendary | 2.7% | `#D97706` (Solar Gold) | 75 | 25 |
| Chroma | 0.8% | Iridescent Prismatic Foil (`#EC4899` → `#06B6D4` → `#F59E0B`) | 150 | 60 |

- **Soft Pity & Guarantees**: 2× Epic+/Legendary+/Chroma odds starting at 10 dry pulls; guaranteed Epic+ at 15 dry pulls; independent guaranteed Legendary+ at 35 non-Legendary/Chroma pulls. Mini Packs (20 Tokens) scale Rare+ Star Dust proportionally.

## Visual Zones & Spatial Atmosphere

Each primary destination carries its own subtle material cue while sharing the warm sunlit canvas (`#FAF7F2`) and espresso ink (`#1C1917`):

- **Quest HQ (`HomeView` & Run Stages)**: Crisp white academic & arcade studio cards over sunlit cream parchment, paired with high-contrast Blooket 4-color quiz buttons.
- **Pack Market Boutique (`MarketView`)**: Warm golden boutique counter header (`#FFFDF7` → `#FFF2D9`) with visual Lucky Boost meter, single-row category ribbon with right-edge swipe fade, and 3-tier **Storybook Watercolor Pearl-Foil Pouches** (`PackEnvelopeArt`: 8 hand-painted category watercolor WebP textures in `public/art/packs/*.webp` `< 50 kB` each, per-pack radial watercolor edge glaze, warm cocoa `#5C4033` ink, Mini brushed-pewter / Standard champagne-gold / Deluxe pastel-prism crimps, vintage cream medallion frames, and specular foil sheen).
- **Hardcover Collector Binder (`VaultView`)**: Warm linen binder spine (`#FFFDF8` → `#FAF4E8`) and stitched Favorite Shelf pocket (`#FFFDF9` → `#F7F1E4`), single-row iPad `1024px` rarity + sort tray, and unified **6-tier Physical Holographic Collector Cards** (`CollectibleCardFrame` & `CollectibleArtWindow`) with tier-matched foil borders, inner art windows, and GPU-composited diagonal/prismatic shimmer.
- **My Critter Room 4.0 (`CritterRoomPanel` & `CritterRoomArt`)**: **8 hand-crafted 2.5D storybook diorama WebP scenes** (`public/art/rooms/*.webp`, `1600×900`, each `< 250 kB`, see `docs/adr/0008-decoupled-webp-art-pipeline.md`) plus **16 transparent watercolor storybook decor props** (`public/art/decor/*.webp`, `< 50 kB` each) rendered in a 4-layer hybrid stack: WebP 2.5D diorama → `useId()`-isolated ambient window glow, transparent watercolor props with luminous halos/steam & warm Night Lights SVG lighting → Y-depth sorted **die-cut acrylic standee figurines on sculpted honey-oak pedestals** (`CollectibleArt variant="figurine"` with daylight/night-light `ambientMood` fusion) anchored to per-room real furniture slots (`ROOM_SLOTS_BY_THEME`) → interactive window magic, party dance, and accessible Picker modal.

## Typography

- **Display / Headings (`--qv-font-display`)**: `'Bricolage Grotesque', 'Plus Jakarta Sans', 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif` (700–800, tracking `-0.02em`) — pairs crisp geometric English display lettering with native Taiwan MOE Traditional Chinese bold headlines (strictly avoiding JIS-only fonts that introduce Japanese Kanji glyph forms).
- **Body / Controls (`--qv-font-sans`)**: `'Plus Jakarta Sans', 'PingFang TC', 'Noto Sans TC', 'Hiragino Sans TC', 'Microsoft JhengHei', -apple-system, BlinkMacSystemFont, sans-serif` — clear open counters for Grade 2–5 reading fluency and Spelling Bee words, with progressive Google Fonts (`Bricolage Grotesque`, `Plus Jakarta Sans`, `Noto Sans TC`) gracefully falling back offline to native iPadOS/macOS `PingFang TC`.
- **Taiwan Bopomofo (`ruby rt`)**: Crisp bold `PingFang TC` / `Noto Sans TC` with subtle `0.02em` tracking so 1:1 MOE Zhuyin annotations never blur on Retina iPads.
- **Tabular Numerals**: `font-variant-numeric: tabular-nums` on Token balances, Combo counters, timers, progress counters, and drop percentages.
- **Input Minimum**: `16px` minimum on all `<input>` and `<textarea>` elements (prevents iOS Safari auto-zoom).

## Depth, Craft Floor & Accessibility

- **Soft Offset Elevation**: `0 2px 0 #E7E2D8, 0 8px 24px -12px rgba(28, 25, 23, 0.14)` on interactive tiles; press compresses cleanly (`translateY(1px) scale(0.985)`).
- **Iconography, Vector Particles & Curated Emoji Policy**:
  - Primary navigation, action buttons, and structural headings use `lucide-react` icons + bespoke `useId()`-isolated SVG Collectibles and diagrams.
  - Celebratory floating stage particles in `CritterRoomPanel` and Rare+ radial bursts in `PackOpeningModal` use **bespoke warm-cocoa (`#4A3426`) SVG storybook particles** (`src/ui/artwork/SparkleParticles.tsx` — 14 vector glyphs: sparkle, star, heart, note, petal, bubble, snowflake, leaf, crown, rainbow, berry, moon, gem, cloud) instead of inconsistent OS-rendered emoji particles.
  - Curated playful Emoji accents remain intentionally permitted for compact UI flavor badges (Spelling Bee `🐝`, room theme switcher tabs, Lv.5 crowns `👑`, and celebratory copy banners).
  - Avoid eyebrow kickers above headings, gradient text, one-sided colored border strips, and nested cards.
- **Accessibility & Contrast Floor**:
  - Amber Gold (`#F59E0B`) surfaces MUST pair with dark espresso ink (`#1C1917`, 8.3:1 contrast) — never white text (`2.15:1`).
  - Interactive touch targets target `≥ 44px` on iPad and Mobile; every `role="dialog"` modal traps keyboard focus, supports Escape close, and restores trigger focus on close (`useDialogA11y`).
  - Every route renders strictly **one `<h1>`** and **zero horizontal overflow** across `390px`, `1024px`, and `1280px`.
  - Every `src/ui/artwork/` SVG isolates `<defs>` IDs with `React.useId()` (zero literal static `id="..."`) and separates SVG `transform` attributes from CSS transform animation classes on nested `<g>` nodes.
- **Themed Browser Surfaces**: Custom text selection (`#DBEAFE` / `#1E3A8A`), focus-visible ring (`2px solid #2563EB` with `2px` offset), caret color (`#2563EB`), sleek `.qv-no-scrollbar` horizontal ribbons with subtle canvas-matched right-edge fade cues.

## Authored Motion Choreography

1. **Mystery Pack Opening (3-Stage Tear-Open Ritual & 5-Pack Wave)**:
   - **Stage 1 (`shaking`)**: Foil pouch anticipation wobble (380ms standard, 560ms dramatic buildup for Legendary/Chroma; instant reveal under `prefers-reduced-motion`).
   - **Stage 2 (`tearing`)**: Interactive top foil strip rips cleanly off (280ms) with synchronized Web Audio `playPackTear()` SFX and burst light flash.
   - **Stage 3 (`revealed`)**: Framer Motion spring 3D card flip (`rotateY: 82° → 0°`, `stiffness: 310, damping: 22`) unveiling the physical holographic `CollectibleCardFrame` + bespoke `CelebrationBurstLayer` radial SVG sparkle burst for Rare+ / Epic / Legendary / Chroma pulls + inline `Melt` / `Craft Shiny (3→1)` / `Sell` / `Open Again` actions with synchronous re-entry locks and zero-spoiler state keying.
   - **5-Pack Multi-Open**: Organic staggered wave reveal across all 5 physical holographic cards with rarity-tiered sheen.
2. **Blooket-Style Quizzes & 5 Arcades**:
   - Unified `BLOOKET_CHOICE_PALETTE` four-color buttons with instant press compression.
   - Game-specific Web Audio SFX (fishing splash/reel, café bell, boss strike/counter, tower laser, blitz fever chime, pack foil tear).
   - Shared `useSafeTimers` lifecycle-safe timers and `audioService.stopSpeech()` cleanup on every route exit.
3. **Mobile-Native & Decoupled Offline PWA Baseline**:
   - `100dvh` app shell, `viewport-fit=cover`, `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: none`, `touch-action: manipulation`, `@media (hover: hover) and (pointer: fine)` hover gating, and full `@media (prefers-reduced-motion: reduce)` coverage for every keyframe.
   - Decoupled WebP art pipeline (`public/art/rooms/*.webp` `< 250 kB`, JS chunks `< 500 kB`, `base: './'`) with build-time full JS/CSS/WebP precache manifest automatically injected into `public/sw.js` + top-level React `ErrorBoundary` for complete offline iPad PWA reliability.
