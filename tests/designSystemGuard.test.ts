// @vitest-environment happy-dom
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { AdventureDayCell } from '../src/core/adventureMap';
import type {
  ExploreScienceVisualSpec,
  ExploreSocialVisualSpec,
} from '../src/subjects/explore/exploreTypes';
import { AdventureMapSvg } from '../src/ui/artwork/AdventureMapSvg';
import { ExploreScienceSvg } from '../src/ui/artwork/ExploreScienceSvg';
import { ExploreSocialSvg } from '../src/ui/artwork/ExploreSocialSvg';
import {
  QV_ACCENT_COLORS,
  QV_DIAGRAM_PALETTE,
  QV_INK_COLORS,
  QV_STORYBOOK_SCENE_FILES,
  QV_SURFACE_COLORS,
  QV_WEBP_BUDGETS,
} from '../src/ui/designTokens';

const ARTWORK_DIR = path.resolve(process.cwd(), 'src/ui/artwork');
const INDEX_CSS_PATH = path.resolve(process.cwd(), 'src/index.css');
const DESIGN_MD_PATH = path.resolve(process.cwd(), 'DESIGN.md');

const FORBIDDEN_COLOR_TOKEN_RE =
  /(?:#000000|#000(?![0-9a-fA-F])|['"]black['"]|#1[cC]1917|#0[fF]172[aA])/;
const FORBIDDEN_STATIC_STROKE_RE =
  /\bstroke\s*=\s*["'](?:#000000|#000|black|#1[cC]1917|#0[fF]172[aA])["']/g;
const FORBIDDEN_DYNAMIC_STROKE_RE =
  /\bstroke\s*=\s*\{[^}]*(?:#000000|#000(?![0-9a-fA-F])|['"]black['"]|#1[cC]1917|#0[fF]172[aA])[^}]*\}/g;
const VAR_DECL_RE = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]+)/g;
const STROKE_EXPR_RE = /\bstroke\s*=\s*\{([^}]+)\}/g;
const FORBIDDEN_STATIC_ID_RE = /\bid="[^"$]+"/g;

afterEach(() => {
  cleanup();
});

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
  it('bans stark black / harsh slate SVG strokes (inline or variable-indirected) and un-namespaced static IDs across all src/ui/artwork/ modules', () => {
    const files = fs
      .readdirSync(ARTWORK_DIR)
      .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
      .sort();

    expect(files.length).toBeGreaterThanOrEqual(25);

    const violations: string[] = [];
    for (const file of files) {
      const src = fs.readFileSync(path.join(ARTWORK_DIR, file), 'utf8');

      for (const m of src.matchAll(FORBIDDEN_STATIC_STROKE_RE)) {
        violations.push(`${file}: forbidden static stroke ${m[0]}`);
      }
      for (const m of src.matchAll(FORBIDDEN_DYNAMIC_STROKE_RE)) {
        violations.push(`${file}: forbidden dynamic stroke ${m[0]}`);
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
        violations.push(`${file}: forbidden static id ${m[0]}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps src/ui/designTokens.ts, src/index.css, and DESIGN.md v2.0 synced with Taiwan TC font purity & reduced-motion rules', () => {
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

    // DESIGN.md v2.0 single source of truth
    expect(designMd).toContain('Design System v2.0');
    expect(designMd).toContain('#4A3426');
    expect(designMd).toContain('#5C4033');
    expect(designMd).toContain('public/art/scenes/');
  });

  it('renders concurrent dual instances of all redesigned Science & Social SVGs with zero duplicate IDs and valid url(#...) refs', () => {
    const scienceSpecs: ExploreScienceVisualSpec[] = [
      { kind: 'plant-anatomy', highlight: 'root', caption: '觀察植物構造', answerLabel: '根部吸收水分' },
      { kind: 'plant-anatomy', highlight: 'leaf', caption: '觀察葉片', answerLabel: '葉片行光合作用' },
      { kind: 'plant-anatomy', highlight: 'flower', caption: '觀察花朵', answerLabel: '花朵吸引授粉' },
      { kind: 'plant-anatomy', highlight: 'photosynthesis', caption: '光合作用', answerLabel: '陽光與水分' },
      { kind: 'insect-cycle', mode: 'insect-body', caption: '昆蟲身體構造', answerLabel: '頭、胸、腹與六隻腳' },
      { kind: 'water-physics', mode: 'siphon', caption: '虹吸現象', answerLabel: '水往低處流' },
      { kind: 'water-physics', mode: 'water-cycle', caption: '水循環', answerLabel: '蒸發、凝結與降雨' },
      { kind: 'water-physics', mode: 'air-bubble', caption: '水中氣泡', answerLabel: '空氣佔有空間' },
      { kind: 'circuit-board', mode: 'parallel', caption: '並聯電路', answerLabel: '獨立通路同時發亮' },
      { kind: 'heat-fire', mode: 'candle-jar', caption: '氧氣與燃燒', answerLabel: '氧氣耗盡燭火熄滅' },
      { kind: 'heat-fire', mode: 'rust-iron', caption: '鐵釘生鏽', answerLabel: '水與空氣使鐵生鏽' },
      { kind: 'solar-force', mode: 'shadow-light', caption: '光與影子', answerLabel: '光線直線前進形成影子' },
    ];

    for (const spec of scienceSpecs) {
      const { container, unmount } = render(
        React.createElement(
          'div',
          null,
          React.createElement(ExploreScienceSvg, { spec, revealed: true }),
          React.createElement(ExploreScienceSvg, { spec, revealed: true }),
        ),
      );
      const { ids, uniqueIds, urlRefs } = collectUniqueIdsAndRefs(container);
      expect(ids.length, `duplicate IDs in science ${spec.kind}`).toBe(uniqueIds.size);
      for (const ref of urlRefs) {
        expect(uniqueIds.has(ref), `broken url(#${ref}) in science ${spec.kind}`).toBe(true);
      }
      unmount();
    }

    const socialSpecs: Extract<ExploreSocialVisualSpec, { kind: 'taiwan-map' }>[] = [
      { kind: 'taiwan-map', overlay: 'position', caption: '台灣位置', answerLabel: '太平洋西岸島嶼' },
      { kind: 'taiwan-map', overlay: 'landforms', highlightRegion: 'east', caption: '台灣地形', answerLabel: '中央山脈縱貫南北' },
      { kind: 'taiwan-map', overlay: 'prehistoric', caption: '台灣史前遺址', answerLabel: '十三行與卑南文化' },
      { kind: 'taiwan-map', overlay: 'ports', caption: '大航海時代', answerLabel: '安平與淡水貿易港' },
    ];

    for (const spec of socialSpecs) {
      const { container, unmount } = render(
        React.createElement(
          'div',
          null,
          React.createElement(ExploreSocialSvg, { spec, revealed: true }),
          React.createElement(ExploreSocialSvg, { spec, revealed: true }),
        ),
      );
      const { ids, uniqueIds, urlRefs } = collectUniqueIdsAndRefs(container);
      expect(ids.length, `duplicate IDs in social ${spec.overlay}`).toBe(uniqueIds.size);
      for (const ref of urlRefs) {
        expect(uniqueIds.has(ref), `broken url(#${ref}) in social ${spec.overlay}`).toBe(true);
      }
      unmount();
    }
  });

  it('preserves strict anti-spoiler gating (revealed=false hides answerLabel) on redesigned botanical & Taiwan map diagrams', () => {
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
});
