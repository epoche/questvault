// @vitest-environment happy-dom
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { AdventureDayCell } from '../src/core/adventureMap';
import { COLLECTIBLES, MYSTERY_PACKS } from '../src/core/packs';
import {
  STORYBOOK_COLLECTIBLES,
  STORYBOOK_PACK_COST,
  STORYBOOK_PACK_IDS,
  STORYBOOK_PACKS,
} from '../src/core/packsStorybook';
import { CRITTER_ROOM_THEMES, ROOM_DECOR_ITEMS } from '../src/core/roomCatalog';
import type {
  ExploreScienceVisualSpec,
  ExploreSocialVisualSpec,
} from '../src/subjects/explore/exploreTypes';
import { isSocialExploreVisual } from '../src/subjects/explore/exploreTypes';
import { SCIENCE_EXPLORE_UNITS } from '../src/subjects/explore/scienceUnits';
import { SOCIAL_EXPLORE_UNITS } from '../src/subjects/explore/socialUnits';
import { AdventureMapSvg } from '../src/ui/artwork/AdventureMapSvg';
import { ROOM_DECOR_ART_META } from '../src/ui/artwork/CritterRoomArt';
import { ExploreScienceSvg } from '../src/ui/artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../src/ui/artwork/ExploreSocialSvg';
import {
  InteractiveScienceLabSvg,
  SCIENCE_MINI_LAB_TABS,
} from '../src/ui/artwork/InteractiveScienceLabSvg';
import {
  InteractiveTaiwanMapSvg,
  InteractiveTaiwanTimelineSvg,
} from '../src/ui/artwork/InteractiveTaiwanMapSvg';
import { ALL_CLASSIC_PACK_TEXTURES } from '../src/ui/artwork/packFoilDetails';
import {
  QV_ACCENT_COLORS,
  QV_DIAGRAM_PALETTE,
  QV_INK_COLORS,
  QV_STORYBOOK_SCENE_FILES,
  QV_SURFACE_COLORS,
  QV_WEBP_BUDGETS,
} from '../src/ui/designTokens';

const SRC_DIR = path.resolve(process.cwd(), 'src');
const ARTWORK_DIR = path.resolve(process.cwd(), 'src/ui/artwork');
const INDEX_CSS_PATH = path.resolve(process.cwd(), 'src/index.css');
const DESIGN_MD_PATH = path.resolve(process.cwd(), 'DESIGN.md');

const FORBIDDEN_COLOR_TOKEN_RE =
  /(?:#000000|#000(?![0-9a-fA-F])|['"]black['"]|#1[cC]1917|#0[fF]172[aA])/;
const FORBIDDEN_STATIC_STROKE_RE =
  /\bstroke\s*=\s*["'](?:#000000|#000|black|#1[cC]1917|#0[fF]172[aA])["']/g;
const FORBIDDEN_DYNAMIC_STROKE_RE =
  /\bstroke\s*=\s*\{[^}]*(?:#000000|#000(?![0-9a-fA-F])|['"]black['"]|#1[cC]1917|#0[fF]172[aA])[^}]*\}/g;
const FORBIDDEN_OBJ_PROP_STROKE_RE =
  /\bstroke\s*:\s*["'](?:#000000|#000|black|#1[cC]1917|#0[fF]172[aA])["']/g;
const FORBIDDEN_DEFAULT_PARAM_STROKE_RE =
  /\b[A-Za-z_$]*[Ss]troke[A-Za-z0-9_$]*\s*(?::[^=,\n)]+)?=\s*["'](?:#000000|#000|black|#1[cC]1917|#0[fF]172[aA])["']/g;
const VAR_DECL_RE = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]+)/g;
const STROKE_EXPR_RE = /\bstroke\s*=\s*\{([^}]+)\}/g;
const FORBIDDEN_STATIC_ID_RE =
  /(?:^|[\s<])id\s*=\s*(?:["'][^"'$]+["']|\{\s*["'][^"'$]+["']\s*\})|\bdata-testid\s*=\s*(?:["']|\{\s*["'])/g;
const FORBIDDEN_ROOT_ART_PATH_RE = /['"`]\/art\//g;

afterEach(() => {
  cleanup();
});

function walkSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkSourceFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out.sort();
}

function extractTagBlocks(src: string, tagName: string): string[] {
  const blocks: string[] = [];
  const openRe = new RegExp(`<${tagName}\\b`, 'g');
  let match: RegExpExecArray | null;
  while ((match = openRe.exec(src)) !== null) {
    let idx = match.index + match[0].length;
    let braceDepth = 0;
    let quote: '"' | "'" | '`' | null = null;
    while (idx < src.length) {
      const ch = src[idx];
      if (quote) {
        if (ch === '\\') {
          idx += 2;
          continue;
        }
        if (ch === quote) quote = null;
      } else {
        if (ch === '"' || ch === "'" || ch === '`') quote = ch;
        else if (ch === '{') braceDepth += 1;
        else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
        else if (ch === '>' && braceDepth === 0) {
          blocks.push(src.slice(match.index, idx + 1));
          break;
        }
      }
      idx += 1;
    }
  }
  return blocks;
}

function extractAnimatedCssClasses(cssSrc: string): string[] {
  const classes = new Set<string>();
  for (const m of cssSrc.matchAll(/\.([a-zA-Z0-9_-]+)\s*\{([^{}]*)\}/g)) {
    const [, cls, body] = m;
    if (/\banimation\s*:\s*(?!none\b)/.test(body)) {
      classes.add(cls);
    }
  }
  return Array.from(classes).sort();
}

function collectUniqueIdsAndRefs(container: HTMLElement): {
  ids: string[];
  uniqueIds: Set<string>;
  urlRefs: string[];
} {
  const idEls = Array.from(container.querySelectorAll('[id]'));
  const ids = idEls.map((el) => el.getAttribute('id') ?? '').filter(Boolean);
  const uniqueIds = new Set(ids);

  const html = container.innerHTML;
  const urlRefs: string[] = [];
  for (const m of html.matchAll(/url\(#([^)"'\s]+)\)/g)) {
    urlRefs.push(m[1]);
  }
  return { ids, uniqueIds, urlRefs };
}

describe('Design System v2.0 — Automated Style, Token, Typography & SVG Artwork Guards', () => {
  it('bans stark black / harsh slate SVG strokes (inline, variable, object prop, or default param), static IDs / literal data-testid, and <g> transform+animation conflicts across all src/ui/artwork/ modules (recursive)', () => {
    const files = walkSourceFiles(ARTWORK_DIR);
    const animatedClasses = extractAnimatedCssClasses(fs.readFileSync(INDEX_CSS_PATH, 'utf8'));

    expect(files.length).toBeGreaterThanOrEqual(25);
    expect(animatedClasses.length).toBeGreaterThanOrEqual(10);

    const animatedClassRe = new RegExp(
      `\\b(?:animate-[a-z0-9-]+|${animatedClasses.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`,
    );

    const violations: string[] = [];
    for (const fullPath of files) {
      const file = path.relative(ARTWORK_DIR, fullPath);
      const src = fs.readFileSync(fullPath, 'utf8');

      for (const m of src.matchAll(FORBIDDEN_STATIC_STROKE_RE)) {
        violations.push(`${file}: forbidden static stroke ${m[0]}`);
      }
      for (const m of src.matchAll(FORBIDDEN_DYNAMIC_STROKE_RE)) {
        violations.push(`${file}: forbidden dynamic stroke ${m[0]}`);
      }
      for (const m of src.matchAll(FORBIDDEN_OBJ_PROP_STROKE_RE)) {
        violations.push(`${file}: forbidden object-property stroke ${m[0]}`);
      }
      for (const m of src.matchAll(FORBIDDEN_DEFAULT_PARAM_STROKE_RE)) {
        violations.push(`${file}: forbidden default-param stroke ${m[0]}`);
      }

      // Catch variable-indirected forbidden stroke colors (e.g., const INK = '#1C1917'; ... stroke={INK})
      const forbiddenColorVars = new Set<string>();
      for (const decl of src.matchAll(VAR_DECL_RE)) {
        const [, varName, rhs] = decl;
        if (FORBIDDEN_COLOR_TOKEN_RE.test(rhs)) {
          forbiddenColorVars.add(varName);
        }
      }
      if (forbiddenColorVars.size > 0) {
        for (const sm of src.matchAll(STROKE_EXPR_RE)) {
          const expr = sm[1];
          for (const varName of forbiddenColorVars) {
            if (new RegExp(`\\b${varName}\\b`).test(expr)) {
              violations.push(`${file}: forbidden variable-indirected stroke stroke={${expr}} via ${varName}`);
            }
          }
        }
      }

      for (const m of src.matchAll(FORBIDDEN_STATIC_ID_RE)) {
        violations.push(`${file}: forbidden static id or literal data-testid ${m[0].trim()}`);
      }

      // Catch SVG <g> mixing transform= with a CSS animation class (CSS overrides SVG transform and teleports to (0,0))
      for (const tag of extractTagBlocks(src, 'g')) {
        if (/\btransform\s*=/.test(tag) && /\bclassName\s*=/.test(tag) && animatedClassRe.test(tag)) {
          violations.push(`${file}: SVG <g> combines transform= with CSS animation class (separate positioning <g> and animated <g>)`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('bans root-relative "/art/..." paths across src/ so GitHub Pages subpath (base: "./") never 404s', () => {
    const files = walkSourceFiles(SRC_DIR);
    expect(files.length).toBeGreaterThan(50);

    const violations: string[] = [];
    for (const full of files) {
      const src = fs.readFileSync(full, 'utf8');
      for (const m of src.matchAll(FORBIDDEN_ROOT_ART_PATH_RE)) {
        const rel = path.relative(process.cwd(), full);
        violations.push(`${rel}: root-relative art path ${m[0]} (must use "./art/...")`);
      }
    }
    expect(violations).toEqual([]);
  });

  it('keeps src/ui/designTokens.ts, src/index.css, and DESIGN.md v2.0 synced with live catalog counts, pricing, Taiwan TC font purity & reduced-motion rules', () => {
    const css = fs.readFileSync(INDEX_CSS_PATH, 'utf8');
    const designMd = fs.readFileSync(DESIGN_MD_PATH, 'utf8');

    // Canonical hex tokens in designTokens.ts
    expect(QV_INK_COLORS.cocoaDeep).toBe('#4A3426');
    expect(QV_INK_COLORS.cocoaMid).toBe('#5C4033');
    expect(QV_INK_COLORS.cocoaSoft).toBe('#7C5D4A');
    expect(QV_SURFACE_COLORS.canvas).toBe('#FAF7F2');
    expect(QV_SURFACE_COLORS.surfaceWarm).toBe('#FFFDF9');
    expect(QV_DIAGRAM_PALETTE.ink).toBe('#4A3426');
    expect(Object.keys(QV_ACCENT_COLORS).length).toBeGreaterThanOrEqual(6);
    expect(QV_WEBP_BUDGETS.scenes).toEqual({
      width: 1200,
      height: 675,
      maxKb: 200,
      requireAlpha: false,
    });
    expect(QV_STORYBOOK_SCENE_FILES).toEqual([
      'adventure-map.webp',
      'boba-cafe.webp',
      'deep-fishing.webp',
    ]);

    // CSS custom property parity (case-insensitive hex check)
    const cssLower = css.toLowerCase();
    expect(cssLower).toContain(`--qv-canvas: ${QV_SURFACE_COLORS.canvas.toLowerCase()};`);
    expect(cssLower).toContain(`--qv-surface-warm: ${QV_SURFACE_COLORS.surfaceWarm.toLowerCase()};`);
    expect(cssLower).toContain(`--qv-cocoa-deep: ${QV_INK_COLORS.cocoaDeep.toLowerCase()};`);
    expect(cssLower).toContain(`--qv-cocoa-mid: ${QV_INK_COLORS.cocoaMid.toLowerCase()};`);
    expect(cssLower).toContain(`--qv-cocoa-soft: ${QV_INK_COLORS.cocoaSoft.toLowerCase()};`);

    // Taiwan TC font purity: never place Japanese JIS font before PingFang TC
    const fontDisplayLine = css.match(/--qv-font-display:[^;]+;/)?.[0] ?? '';
    expect(fontDisplayLine).toContain('PingFang TC');
    expect(fontDisplayLine).toContain('Noto Sans TC');
    expect(fontDisplayLine).not.toContain('Hiragino Maru Gothic ProN');
    expect(fontDisplayLine.indexOf('PingFang TC')).toBeLessThan(
      fontDisplayLine.indexOf('Noto Sans TC'),
    );

    // Reduced-motion media query present
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');

    // Anti-regression guard: iOS anti-zoom 16px floor MUST stay scoped to sub-16px utility classes
    // (never bare `input, textarea, select { font-size: 16px !important; }` which crushes text-xl..3xl inputs)
    expect(
      /(?:^|[}\s])(?:input|textarea|select)(?:\s*,\s*(?:input|textarea|select))*\s*\{[^}]*font-size\s*:\s*16px\s*!important/m.test(
        css,
      ),
      'Unscoped font-size: 16px !important on bare input/textarea/select shrinks large text-xl..3xl quiz inputs',
    ).toBe(false);

    // DESIGN.md v2.0 single-source-of-truth parity against live catalogs (anti-drift)
    const classicPacks = MYSTERY_PACKS.filter((p) => p.category !== 'storybook');
    const classicCosts = Array.from(new Set(classicPacks.map((p) => p.cost))).sort((a, b) => a - b);
    const classicCollectiblesCount = COLLECTIBLES.filter((c) => c.artStyle !== 'storybook').length;
    const totalWebpCount =
      CRITTER_ROOM_THEMES.length +
      QV_STORYBOOK_SCENE_FILES.length +
      ROOM_DECOR_ITEMS.length +
      ALL_CLASSIC_PACK_TEXTURES.length +
      STORYBOOK_PACK_IDS.length +
      STORYBOOK_COLLECTIBLES.length * 2;

    expect(designMd).toContain('Design System v2.0');
    expect(designMd).toContain('#4A3426');
    expect(designMd).toContain('#5C4033');
    expect(designMd).toContain('public/art/scenes/');
    expect(designMd).toContain(`${MYSTERY_PACKS.length} Packs / ${COLLECTIBLES.length} Collectibles`);
    expect(designMd).toContain(
      `${classicPacks.length} Classic Packs (Mini ${classicCosts[0]} / Standard ${classicCosts[1]} / Deluxe ${classicCosts[2]} Tokens, ${classicCollectiblesCount} SVG collectibles)`,
    );
    expect(designMd).toContain(
      `**${STORYBOOK_PACKS.length} Storybook Edition Packs** (Deluxe ${STORYBOOK_PACK_COST} Tokens each`,
    );
    expect(designMd).toContain(`${totalWebpCount} WebPs total`);
    expect(designMd).toContain(`${CRITTER_ROOM_THEMES.length} Critter Rooms`);
    expect(designMd).toContain(`${QV_STORYBOOK_SCENE_FILES.length} Storybook Scene Backdrops`);
    expect(designMd).toContain(`${ROOM_DECOR_ITEMS.length} Transparent Decor Props`);

    // ROOM_DECOR_ART_META 1:1 parity against live catalogs (AGENTS.md size/structure is guarded in tests/engineeringGuard.test.ts)
    expect(Object.keys(ROOM_DECOR_ART_META).sort()).toEqual(
      ROOM_DECOR_ITEMS.map((d) => d.id).sort(),
    );
  });

  it('exhaustively renders dual instances of EVERY live Science & Social catalog SVG with zero duplicate IDs, valid url(#...) refs, and strict anti-spoiler gating', () => {
    const scienceSpecMap = new Map<string, { label: string; spec: ExploreScienceVisualSpec }>();
    const socialSpecMap = new Map<string, { label: string; spec: ExploreSocialVisualSpec }>();

    for (const unit of [...SCIENCE_EXPLORE_UNITS, ...SOCIAL_EXPLORE_UNITS]) {
      const entries: Array<{ tag: string; spec: ExploreScienceVisualSpec | ExploreSocialVisualSpec }> = [
        ...unit.cards.map((c, idx) => ({ tag: `${unit.id}:card${idx}`, spec: c.visual })),
        ...unit.questions
          .filter((q) => Boolean(q.visual))
          .map((q) => ({ tag: `${unit.id}:${q.id}`, spec: q.visual! })),
      ];
      for (const entry of entries) {
        const key = JSON.stringify(entry.spec);
        if (isSocialExploreVisual(entry.spec)) {
          if (!socialSpecMap.has(key)) socialSpecMap.set(key, { label: entry.tag, spec: entry.spec });
        } else {
          if (!scienceSpecMap.has(key)) scienceSpecMap.set(key, { label: entry.tag, spec: entry.spec });
        }
      }
    }

    // Sanity check that we are scanning the real full catalogs (25 science + 24 social units)
    const scienceEntries = Array.from(scienceSpecMap.values());
    const socialEntries = Array.from(socialSpecMap.values());
    expect(scienceEntries.length).toBeGreaterThanOrEqual(70);
    expect(socialEntries.length).toBeGreaterThanOrEqual(50);

    // 1. Mount ALL Science catalog specs simultaneously × 2 instances -> proves zero cross-diagram ID collision & 100% valid url(#...) refs
    const sciAll = render(
      React.createElement(
        'div',
        null,
        ...scienceEntries.flatMap(({ label, spec }) => [
          React.createElement(ExploreScienceSvg, { key: `${label}-a`, spec, revealed: true }),
          React.createElement(ExploreScienceSvg, { key: `${label}-b`, spec, revealed: true }),
        ]),
      ),
    );
    const sciIds = collectUniqueIdsAndRefs(sciAll.container);
    expect(sciIds.ids.length).toBeGreaterThan(0);
    expect(sciIds.ids.length, 'duplicate SVG ID across live Science catalog').toBe(sciIds.uniqueIds.size);
    for (const ref of sciIds.urlRefs) {
      expect(sciIds.uniqueIds.has(ref), `broken url(#${ref}) in live Science catalog`).toBe(true);
    }
    sciAll.unmount();

    // 2. Mount ALL Social catalog specs simultaneously × 2 instances -> proves zero cross-diagram ID collision & 100% valid url(#...) refs
    const socAll = render(
      React.createElement(
        'div',
        null,
        ...socialEntries.flatMap(({ label, spec }) => [
          React.createElement(ExploreSocialSvg, { key: `${label}-a`, spec, revealed: true }),
          React.createElement(ExploreSocialSvg, { key: `${label}-b`, spec, revealed: true }),
        ]),
      ),
    );
    const socIds = collectUniqueIdsAndRefs(socAll.container);
    expect(socIds.ids.length).toBeGreaterThan(0);
    expect(socIds.ids.length, 'duplicate SVG ID across live Social catalog').toBe(socIds.uniqueIds.size);
    for (const ref of socIds.urlRefs) {
      expect(socIds.uniqueIds.has(ref), `broken url(#${ref}) in live Social catalog`).toBe(true);
    }
    socAll.unmount();

    // 3. Exhaustive anti-spoiler check across every Science & Social spec with a distinct answerLabel
    const hiddenCheck = render(
      React.createElement(
        'div',
        null,
        ...scienceEntries
          .filter(({ spec }) => Boolean(spec.answerLabel && spec.answerLabel !== spec.caption))
          .map(({ label, spec }) =>
            React.createElement(
              'div',
              { key: `sci-hide-${label}`, 'data-spec-label': label, 'data-answer': spec.answerLabel },
              React.createElement(ExploreScienceSvg, { spec, revealed: false }),
            ),
          ),
        ...socialEntries
          .filter(({ spec }) => Boolean(spec.answerLabel && spec.answerLabel !== spec.caption))
          .map(({ label, spec }) =>
            React.createElement(
              'div',
              { key: `soc-hide-${label}`, 'data-spec-label': label, 'data-answer': spec.answerLabel },
              React.createElement(ExploreSocialSvg, { spec, revealed: false }),
            ),
          ),
      ),
    );
    const wrappers = Array.from(hiddenCheck.container.querySelectorAll('[data-spec-label]'));
    expect(wrappers.length).toBeGreaterThan(0);
    for (const el of wrappers) {
      const lbl = el.getAttribute('data-spec-label') ?? '';
      const ans = el.getAttribute('data-answer') ?? '';
      expect(el.textContent, `spoiler leak in ${lbl} when revealed=false`).not.toContain(ans);
    }
    hiddenCheck.unmount();
  }, 30000);

  it('preserves strict anti-spoiler callout hiding on redesigned botanical & Taiwan map diagrams', () => {
    const plantSpec: ExploreScienceVisualSpec = {
      kind: 'plant-anatomy',
      highlight: 'root',
      caption: '點擊箭頭指向哪個部位？',
      answerLabel: '根部負責吸收水分與養分',
    };

    const hiddenPlant = render(
      React.createElement(ExploreScienceSvg, { spec: plantSpec, revealed: false }),
    );
    expect(hiddenPlant.container.textContent).toContain('點擊箭頭指向哪個部位？');
    expect(hiddenPlant.container.textContent).toContain('？');
    expect(hiddenPlant.container.textContent).not.toContain('根部負責吸收水分與養分');
    expect(hiddenPlant.container.textContent).not.toContain('根：吸水固定');
    hiddenPlant.unmount();

    const revealedPlant = render(
      React.createElement(ExploreScienceSvg, { spec: plantSpec, revealed: true }),
    );
    expect(revealedPlant.container.textContent).toContain('根部負責吸收水分與養分');
    expect(revealedPlant.container.textContent).toContain('根：吸水固定');
    revealedPlant.unmount();

    const mapSpec: ExploreSocialVisualSpec = {
      kind: 'taiwan-map',
      overlay: 'landforms',
      caption: '台灣哪裡多高山？',
      answerLabel: '東部與中央山脈區',
    };

    const hiddenMap = render(
      React.createElement(ExploreSocialSvg, { spec: mapSpec, revealed: false }),
    );
    expect(hiddenMap.container.textContent).toContain('台灣哪裡多高山？');
    expect(hiddenMap.container.textContent).not.toContain('東部與中央山脈區');
    hiddenMap.unmount();

    const revealedMap = render(
      React.createElement(ExploreSocialSvg, { spec: mapSpec, revealed: true }),
    );
    expect(revealedMap.container.textContent).toContain('東部與中央山脈區');
    revealedMap.unmount();
  });

  it('renders AdventureMapSvg with watercolor island backdrop WebP and zero duplicate IDs across dual instances', () => {
    const mockDays: AdventureDayCell[] = Array.from({ length: 7 }, (_, i) => ({
      dateKey: `2026-12-2${i + 1}`,
      dayIndex: i,
      shortEn: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
      shortZh: ['週一', '週二', '週三', '週四', '週五', '週六', '週日'][i],
      isToday: i === 2,
      isPast: i < 2,
      isFuture: i > 2,
      stamped: i < 2,
    }));

    const { container } = render(
      React.createElement(
        'div',
        null,
        React.createElement(AdventureMapSvg, {
          days: mockDays,
          isZh: true,
          makeupAvailable: false,
        }),
        React.createElement(AdventureMapSvg, {
          days: mockDays,
          isZh: false,
          makeupAvailable: true,
        }),
      ),
    );

    const { ids, uniqueIds, urlRefs } = collectUniqueIdsAndRefs(container);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length).toBe(uniqueIds.size);
    for (const ref of urlRefs) {
      expect(uniqueIds.has(ref), `broken url(#${ref}) in AdventureMapSvg`).toBe(true);
    }

    const images = Array.from(container.querySelectorAll('image'));
    expect(images).toHaveLength(2);
    for (const img of images) {
      expect(img.getAttribute('href')).toBe('./art/scenes/adventure-map.webp');
    }
  });

  it('guards every axis-aligned SVG <line> using url(#linearGradient) across src/ui/artwork/ (recursive) against zero-height objectBoundingBox invisibility', () => {
    const files = walkSourceFiles(ARTWORK_DIR);

    // Balanced JSX attribute value reader (handles template literals `${uid}-suffix` without truncating at first `}` or matching `data-id=`)
    const readAttrValue = (tag: string, attr: string): string | null => {
      const re = new RegExp(`(?:^|\\s)${attr}\\s*=\\s*`);
      const m = re.exec(tag);
      if (!m) return null;
      let idx = m.index + m[0].length;
      const first = tag[idx];
      if (first === '"' || first === "'") {
        const end = tag.indexOf(first, idx + 1);
        return end === -1 ? null : tag.slice(idx + 1, end).trim();
      }
      if (first === '{') {
        let depth = 1;
        let quote: '"' | "'" | '`' | null = null;
        idx += 1;
        const start = idx;
        while (idx < tag.length && depth > 0) {
          const ch = tag[idx];
          if (quote) {
            if (ch === '\\') {
              idx += 2;
              continue;
            }
            if (ch === quote) quote = null;
          } else {
            if (ch === '"' || ch === "'" || ch === '`') quote = ch;
            else if (ch === '{') depth += 1;
            else if (ch === '}') {
              depth -= 1;
              if (depth === 0) return tag.slice(start, idx).trim();
            }
          }
          idx += 1;
        }
      }
      return null;
    };

    // Balanced url(#...) extractor supporting bare vars, suffixed templates, id('foo') / gid('bar') helpers, and ternaries
    const extractUrlRefs = (strokeExpr: string): string[] => {
      const refs: string[] = [];
      let searchFrom = 0;
      while (searchFrom < strokeExpr.length) {
        const pos = strokeExpr.indexOf('url(#', searchFrom);
        if (pos === -1) break;
        let idx = pos + 'url(#'.length;
        const start = idx;
        let braceDepth = 0;
        let parenDepth = 0;
        let quote: '"' | "'" | '`' | null = null;
        while (idx < strokeExpr.length) {
          const ch = strokeExpr[idx];
          if (quote) {
            if (ch === '\\') {
              idx += 2;
              continue;
            }
            if (ch === quote) quote = null;
          } else {
            if (ch === '"' || ch === "'" || ch === '`') quote = ch;
            else if (ch === '{') braceDepth += 1;
            else if (ch === '}') braceDepth = Math.max(0, braceDepth - 1);
            else if (ch === '(') parenDepth += 1;
            else if (ch === ')') {
              if (braceDepth === 0 && parenDepth === 0) {
                refs.push(strokeExpr.slice(start, idx));
                idx += 1;
                break;
              }
              parenDepth = Math.max(0, parenDepth - 1);
            }
          }
          idx += 1;
        }
        searchFrom = idx;
      }
      return refs;
    };

    // Normalize both bare variable (`riverGradId`), helper (`id('foo')`), and template literal (`` `${uid}-river` ``) into comparable keys
    const normalizeIdExpr = (expr: string): string => {
      const trimmed = expr.trim();
      if (trimmed.startsWith('`') && trimmed.endsWith('`')) {
        const inner = trimmed.slice(1, -1);
        const bareTemplate = inner.match(/^\$\{([\s\S]+)\}$/);
        if (bareTemplate && !bareTemplate[1].includes('${')) {
          return bareTemplate[1].trim();
        }
        return inner.trim();
      }
      return trimmed;
    };

    // SVG <line> omitted coordinates default to 0; compare numerically when both sides are numeric literals
    const coordsEqual = (aRaw: string | null, bRaw: string | null): boolean => {
      const a = aRaw ?? '0';
      const b = bRaw ?? '0';
      if (a === b) return true;
      const na = Number(a);
      const nb = Number(b);
      return Number.isFinite(na) && Number.isFinite(nb) && na === nb;
    };

    const violations: string[] = [];
    let checkedStaticLines = 0;

    for (const fullPath of files) {
      const file = path.relative(ARTWORK_DIR, fullPath);
      const src = fs.readFileSync(fullPath, 'utf8');
      const lines = extractTagBlocks(src, 'line');
      if (lines.length === 0) continue;
      const linearGrads = extractTagBlocks(src, 'linearGradient');

      for (const lineTag of lines) {
        const strokeVal = readAttrValue(lineTag, 'stroke');
        if (!strokeVal || !strokeVal.includes('url(#')) continue;

        const isAxisAligned =
          coordsEqual(readAttrValue(lineTag, 'x1'), readAttrValue(lineTag, 'x2')) ||
          coordsEqual(readAttrValue(lineTag, 'y1'), readAttrValue(lineTag, 'y2'));
        if (!isAxisAligned) continue;

        const urlRefsInStroke = extractUrlRefs(strokeVal);
        for (const rawRef of urlRefsInStroke) {
          const refKey = normalizeIdExpr(`\`${rawRef}\``);
          const matchingGrads = linearGrads.filter((g) => {
            const gid = readAttrValue(g, 'id');
            return gid !== null && normalizeIdExpr(gid) === refKey;
          });
          for (const grad of matchingGrads) {
            checkedStaticLines += 1;
            const units = readAttrValue(grad, 'gradientUnits');
            if (units !== 'userSpaceOnUse' && units !== "'userSpaceOnUse'" && units !== '"userSpaceOnUse"') {
              violations.push(
                `${file}: axis-aligned <line> references <linearGradient id={${refKey}}> without gradientUnits="userSpaceOnUse"`,
              );
            }
          }
        }
      }
    }

    expect(checkedStaticLines).toBeGreaterThanOrEqual(1);
    expect(violations).toEqual([]);
  });

  it('mounts dual instances of Wave E4 interactive SVGs with zero duplicate IDs, valid url(#...) refs, and userSpaceOnUse on axis-aligned gradient lines', () => {
    const { container } = render(
      React.createElement(
        'div',
        null,
        React.createElement(InteractiveTaiwanMapSvg, { key: 'map-a', initialRegion: 'north' }),
        React.createElement(InteractiveTaiwanMapSvg, { key: 'map-b', initialRegion: 'south' }),
        React.createElement(InteractiveTaiwanTimelineSvg, { key: 'tl-a' }),
        React.createElement(InteractiveTaiwanTimelineSvg, { key: 'tl-b' }),
        ...SCIENCE_MINI_LAB_TABS.flatMap(({ id: kind }) => [
          React.createElement(InteractiveScienceLabSvg, { key: `${kind}-a`, kind }),
          React.createElement(InteractiveScienceLabSvg, { key: `${kind}-b`, kind }),
        ]),
      ),
    );

    const { ids, uniqueIds, urlRefs } = collectUniqueIdsAndRefs(container);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.length, 'duplicate SVG ID in Wave E4 interactive SVGs').toBe(uniqueIds.size);
    for (const ref of urlRefs) {
      expect(uniqueIds.has(ref), `broken url(#${ref}) in Wave E4 interactive SVGs`).toBe(true);
    }

    // Runtime DOM verification: any axis-aligned <line> (with omitted coords defaulting to 0) stroked by a <linearGradient> MUST use gradientUnits="userSpaceOnUse"
    const domLines = Array.from(container.querySelectorAll('line'));
    let checkedGradientLines = 0;
    for (const line of domLines) {
      const stroke = line.getAttribute('stroke') ?? '';
      const urlMatch = stroke.match(/^url\(#([^)]+)\)$/);
      if (!urlMatch) continue;
      const x1 = Number(line.getAttribute('x1') ?? '0');
      const y1 = Number(line.getAttribute('y1') ?? '0');
      const x2 = Number(line.getAttribute('x2') ?? '0');
      const y2 = Number(line.getAttribute('y2') ?? '0');
      if (x1 === x2 || y1 === y2) {
        const grad = container.querySelector(`linearGradient[id="${urlMatch[1]}"]`);
        if (grad) {
          checkedGradientLines += 1;
          expect(
            grad.getAttribute('gradientUnits'),
            `axis-aligned <line> gradient #${urlMatch[1]} must use userSpaceOnUse`,
          ).toBe('userSpaceOnUse');
        }
      }
    }
    expect(checkedGradientLines).toBeGreaterThanOrEqual(2);
  });
});
