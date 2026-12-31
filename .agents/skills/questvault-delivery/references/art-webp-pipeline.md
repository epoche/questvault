# Storybook Art Direction, Cutout Matting & WebP Asset Pipeline (ADR-0008)

Load this reference when generating or editing WebP assets under `public/art/**`, running `scripts/optimize_art.py`, updating `CritterRoomArt.tsx` / `CollectibleArt.tsx` / `packFoilDetails.tsx`, or expanding Storybook packs and room decor. See `DESIGN.md` for full palette and visual lane contracts.

---

## 1. Image Generation & Style-Reference Discipline

- **Contact-Sheet-First Audit**: Before bulk-redrawing WebPs or teaching SVGs, composite a full contact sheet and visually inspect every tile via `view_file` first.
- **Style-Reference Locking**: Every `generate_image` call for rooms, flagship scenes, decor props, pack foil covers, storybook cards, or figurines MUST pass an existing storybook room WebP (typically `public/art/rooms/strawberry-cafe.webp`, `boba-beach.webp`, or `coral-pearl-palace.webp`) in `ImagePaths` to lock brush texture and warm cocoa contour cohesion (`#5C4033` / `#4A3426`).
- **Batch Cap**: Limit parallel `generate_image` calls to **5–6 per batch** to avoid transient quota throttling.
- **Zero Embedded Text**: Prompt explicitly for zero English/Chinese text or watermarks inside generated artwork (titles, card numbers, and badges are rendered crisply in React).

---

## 2. Dynamic Seam Splitting, Interior Matting & Dual-Backdrop QA

- **2-Up Dynamic Seam Detection**: When slicing 2 figurines generated side-by-side in a 16:9 sprite sheet, auto-detect the split column using the **vertical minimum foreground projection** — never hardcode `50%` (clips wide noses, wings, tails, or whiskers).
- **Exterior + Interior Hole Clearing**: When removing light backgrounds for transparent WebPs (`decor/*.webp`, `figurines/*.webp`), pair exterior flood-fill with interior low-saturation bright-hole clearing so closed branches, handles, or hoops do not trap white pockets.
- **Mandatory Dual-Backdrop QA Contact Sheet**: Never validate transparent cutouts on white alone. Composite every new/edited cutout onto a split **Dark Indigo (`#1E1B4B`) + Warm Wood** contact sheet and visually inspect via `view_file` for pale aura fringes or edge remnants.
- **Compression Tool**: Use `python3 scripts/optimize_art.py --src <in> --dst <out.webp>` for `1600×900` room dioramas (or Lanczos resize + gentle `UnsharpMask` + WebP `method=6` quality sweep for other tiers).

---

## 3. 2D-in-2.5D Room Integration & Market Pagination

- **Classic vs. Storybook Figurines**:
  - Classic 390 SVG mascots inside 2.5D rooms render via `CollectibleArt variant="figurine"` (warm-white die-cut acrylic standee rim + sculpted honey-oak pedestal, gold when Shiny + `ambientMood: 'day' | 'night'`).
  - Storybook Edition mascots render directly as zero-halo transparent watercolor figurines (`public/art/figurines/*.webp`) with `ambientMood` day/night lighting fusion.
- **800×450 Room Spatial Safety**: All room decor positions and grounded contact shadows across all 8 rooms MUST pass `tests/phase6B.test.ts` bounds (`<= 450`) and pairwise non-overlap assertions, plus 1:1 `ROOM_DECOR_ART_META` parity in `tests/designSystemGuard.test.ts`.
- **Two-Wing Market 12-Pack Threshold**: The default `🎨 繪本典藏館` currently ships 10 themes with `MARKET_PAGE_SIZE = 12`. Once Storybook themes exceed 12, pagination engages automatically — add thematic sub-filter pills (Taiwan / World / Nature / Fairytale) when crossing that threshold.

---

## 4. Tiered WebP Budgets & Transitive Verification Chain

Consume `ALL_CLASSIC_PACK_TEXTURES` (`src/ui/artwork/packFoilDetails.tsx`) and `QV_WEBP_BUDGETS` (`src/ui/designTokens.ts`) as single sources of truth:

| Directory | Dimensions | Mandatory Alpha | Max Size |
| :--- | :--- | :---: | :---: |
| `public/art/rooms/*.webp` | `1600×900` | No | `< 250 kB` |
| `public/art/scenes/*.webp` | `1200×675` | No | `< 200 kB` |
| `public/art/decor/*.webp` | Longest edge `240px` | **Yes** | `< 50 kB` |
| `public/art/packs/*.webp` | Classic `360×480` / Storybook `480×720` | No | `< 50 kB` |
| `public/art/cards/*.webp` | `540×720` (3:4) | No | `< 75 kB` |
| `public/art/figurines/*.webp` | `288×288` | **Yes** | `< 35 kB` |

**Transitive Verification Chain** (zero duplicated filename arrays in CI):
1. `tests/storybookPacks.test.ts` verifies `Live TS Catalogs ↔ public/art/` (exact filenames, zero orphans, pure-Node RIFF/WebP dimensions, Alpha flags, byte caps) AND parity with `scripts/verify_dist.mjs` budgets.
2. `npm run verify:dist` (`scripts/verify_dist.mjs`) verifies `public/art/ ↔ dist/art/ ↔ dist/sw.js` (100% file parity, size budgets, and zero uncached WebPs or JS/CSS assets in the built Service Worker).
