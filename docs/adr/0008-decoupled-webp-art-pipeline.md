---
status: accepted
---

# Adopt Decoupled WebP Art Pipeline + PWA Offline Caching Over Single-File HTML

We will store high-craft 2.5D storybook diorama scenes and layered collectible art as optimized static WebP assets under `public/art/` (served via relative `./art/...` paths and cached offline by `public/sw.js`), rather than encoding all complex backgrounds as inline React TSX SVG and forcing every asset into a monolithic `SINGLE_FILE=1` HTML bundle.

## Context

Encoding 8 detailed room environments and 390 collectibles exclusively as hand-coded inline JSX SVG hit two structural ceilings:
1. **Visual ceiling**: Flat geometric primitives (`<rect>`, `<ellipse>`) forced all 8 Critter Rooms into a repetitive front-elevation template lacking architectural perspective, ambient occlusion, and tactile storybook material depth.
2. **Bundle ceiling**: Over 16,880 lines of inline SVG counted directly against Vite's `< 500 kB` JavaScript chunk budget, requiring dozens of manual `artwork-*` split rules while still limiting visual richness.
3. **Redundant constraint**: QuestVault already ships a full precaching PWA Service Worker (`public/sw.js`) for reliable iPad offline home-screen use, making the legacy `SINGLE_FILE=1` single-HTML gate unnecessary for production delivery.

## Considered Options

- **Keep pure inline TSX SVG + `build:single`**: Preserves one-file portability, but caps visual fidelity at flat geometric shapes and bloats JS parse/compile time.
- **Move to full WebGL game engine (PixiJS) immediately**: Unlocks dynamic shaders and free-form isometric dragging, but adds heavy runtime/a11y complexity before validating the visual style uplift.
- **Hybrid 2.5D WebP + `useId()` SVG Dynamic Overlay + PWA Cache (Chosen)**: Combines rich gouache 2.5D WebP dioramas (`1600×900`, `< 240 kB` each) with lightweight `useId()`-isolated SVG ambient lighting, animated effects, frameless figurine buddies, and PWA offline caching.

## Consequences

- `vite.config.ts` and `public/sw.js` precache `./art/**/*.webp` assets in low-priority batches with a Cache-First strategy so switching rooms is instant and works offline on iPad.
- CI (`.github/workflows/deploy-pages.yml`) replaces the mandatory `build:single` gate with an automated asset budget check (`dist/art/rooms/*.webp < 250 kB`) alongside the strict `< 500 kB` JS chunk check and Playwright multi-viewport E2E verification.
- Zero runtime external network dependencies and 100% `PlayerState` v1/v2 JSON / `QV1` backup compatibility remain strictly preserved.
