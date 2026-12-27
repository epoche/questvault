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

## Typography

- **Display / Headings**: `Bricolage Grotesque` (700–800) — crisp, playful character without feeling childish; tracking `-0.025em`.
- **Body / Controls**: `Plus Jakarta Sans` (400–700) — clear open counters for Grade 2–5 reading fluency and Spelling Bee words.
- **Tabular Numerals**: `font-variant-numeric: tabular-nums` on Token balances, Combo counters, timers, progress counters, and drop percentages.
- **Input Minimum**: `16px` minimum on all `<input>` and `<textarea>` elements (prevents iOS Safari auto-zoom).

## Depth, Craft Floor & Accessibility

- **Soft Offset Elevation**: `0 2px 0 #E7E2D8, 0 8px 24px -12px rgba(28, 25, 23, 0.14)` on interactive tiles; press compresses cleanly (`translateY(1px) scale(0.985)`).
- **Iconography & Curated Emoji Policy**:
  - Primary navigation, action buttons, and structural headings use `lucide-react` icons + bespoke `useId()`-isolated SVG Collectibles and diagrams.
  - Curated playful Emoji accents are intentionally permitted for domain flavor markers (Spelling Bee `🐝`, Critter Room treats/stickers, subject badges, Lv.5 crowns `👑`, and celebratory banners).
  - Avoid eyebrow kickers above headings, gradient text, one-sided colored border strips, and nested cards.
- **Accessibility & Contrast Floor**:
  - Amber Gold (`#F59E0B`) surfaces MUST pair with dark espresso ink (`#1C1917`, 8.3:1 contrast) — never white text (`2.15:1`).
  - Interactive touch targets target `≥ 44px` on iPad and Mobile; every `role="dialog"` modal traps keyboard focus, supports Escape close, and restores trigger focus on close (`useDialogA11y`).
  - Every route renders strictly **one `<h1>`** and **zero horizontal overflow** across `390px`, `1024px`, and `1280px`.
  - Every `src/ui/artwork/` SVG isolates `<defs>` IDs with `React.useId()` and separates SVG `transform` attributes from CSS transform animation classes on nested `<g>` nodes.
- **Themed Browser Surfaces**: Custom text selection (`#DBEAFE` / `#1E3A8A`), focus-visible ring (`2px solid #2563EB` with `2px` offset), caret color (`#2563EB`), clean subtle scrollbars.

## Authored Motion Choreography

1. **Mystery Pack Opening (Single & 5-Pack Multi-Open)**:
   - Pack anticipation wobble (520ms standard, 850ms dramatic buildup for Legendary/Chroma)
   - Foil flash burst + spring card reveal + rarity halo + inline `Melt` / `Craft Shiny (3→1)` / `Sell` actions with synchronous re-entry locks
   - Clickable immediately once revealed; respects `prefers-reduced-motion: reduce`.
2. **Blooket-Style Quizzes & 5 Arcades**:
   - Unified `BLOOKET_CHOICE_PALETTE` four-color buttons with instant press compression.
   - Game-specific Web Audio SFX (fishing splash/reel, café bell, boss strike/counter, tower laser, blitz fever chime).
   - Shared `useSafeTimers` lifecycle-safe timers and `audioService.stopSpeech()` cleanup on every route exit.
3. **Mobile-Native & Offline PWA Baseline**:
   - `100dvh` app shell, `viewport-fit=cover`, `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: none`, `touch-action: manipulation`, `@media (hover: hover) and (pointer: fine)` hover gating.
   - Build-time full asset precache manifest injected into `public/sw.js` + top-level React `ErrorBoundary` + `SINGLE_FILE=1` strict `<iframe sandbox="allow-scripts">` offline compatibility.
