// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOM_DIORAMA_META } from '../src/ui/artwork/CritterRoomArt';
import { exportCritterRoomPostcardPng } from '../src/ui/components/RoomPostcardExporter';

interface DrawImageCall {
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FillTextCall {
  text: string;
  x: number;
  y: number;
  maxWidth?: number;
}

describe('RoomPostcardExporter.ts — aspect-ratio meet fitting, scoped SVG serialization, footer maxWidth & night glows', () => {
  const originalImage = window.Image;
  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  const originalToBlob = HTMLCanvasElement.prototype.toBlob;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  let drawImageCalls: DrawImageCall[] = [];
  let fillTextCalls: FillTextCall[] = [];
  let radialGradientCount = 0;
  let revokeSpy = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    drawImageCalls = [];
    fillTextCalls = [];
    radialGradientCount = 0;
    document.body.innerHTML = '';

    // Mock Image with realistic natural dimensions matching actual WebP assets
    class MockImage {
      decoding = 'async';
      naturalWidth = 240;
      naturalHeight = 240;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private _src = '';

      get src() {
        return this._src;
      }

      set src(val: string) {
        this._src = val;
        if (val.includes('strawberry-cafe.webp')) {
          this.naturalWidth = 1600;
          this.naturalHeight = 900;
        } else if (val.includes('decor-hanging-terracotta.webp')) {
          this.naturalWidth = 82;
          this.naturalHeight = 240;
        } else if (val.includes('decor-paper-umbrella-lamp.webp')) {
          this.naturalWidth = 215;
          this.naturalHeight = 240;
        } else if (val.includes('figurines/')) {
          this.naturalWidth = 288;
          this.naturalHeight = 288;
        } else if (val.startsWith('data:image/svg+xml')) {
          this.naturalWidth = 160;
          this.naturalHeight = 160;
        }
        queueMicrotask(() => this.onload?.());
      }
    }
    (window as unknown as { Image: unknown }).Image = MockImage;

    const mockCtx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      globalAlpha: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      clip: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      createRadialGradient: vi.fn(() => {
        radialGradientCount += 1;
        return { addColorStop: vi.fn() };
      }),
      drawImage: vi.fn((img: { src: string }, x: number, y: number, w: number, h: number) => {
        drawImageCalls.push({ src: img.src, x, y, w, h });
      }),
      fillText: vi.fn((text: string, x: number, y: number, maxWidth?: number) => {
        fillTextCalls.push({ text, x, y, maxWidth });
      }),
    };

    HTMLCanvasElement.prototype.getContext = vi.fn(
      () => mockCtx as unknown as CanvasRenderingContext2D,
    ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.toBlob = vi.fn((cb: BlobCallback) => {
      cb(new Blob(['png-bytes'], { type: 'image/png' }));
    });
    URL.createObjectURL = vi.fn(() => 'blob:mock-postcard');
    revokeSpy = vi.fn();
    URL.revokeObjectURL = revokeSpy;
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    document.body.innerHTML = '';
    (window as unknown as { Image: unknown }).Image = originalImage;
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    HTMLCanvasElement.prototype.toBlob = originalToBlob;
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it('preserves natural aspect ratio (xMidYMid meet) for tall transparent decor WebPs and strictly targets [data-room-critter-art] svg even when decorative SVGs precede it', async () => {
    // Place decoy Lucide sparkle SVG BEFORE [data-room-critter-art] so bare querySelector('svg') would FAIL!
    const slotBtn = document.createElement('button');
    slotBtn.setAttribute('data-room-slot-index', '5');
    slotBtn.innerHTML = `
      <svg viewBox="0 0 24 24" data-sparkle-marker="lucide-star"><path d="M0 0L24 24" /></svg>
      <span data-room-critter-art="true">
        <svg viewBox="0 0 64 64" data-critter-marker="clover-bunny"><circle cx="32" cy="32" r="20" /></svg>
      </span>
    `;
    document.body.appendChild(slotBtn);

    const res = await exportCritterRoomPostcardPng({
      themeId: 'strawberry-cafe',
      slots: ['twnm-boba-bear', null, null, null, null, 'critter-sprout-bunny', null, null],
      decorIds: ['decor-hanging-terracotta'],
      cozyLights: false,
      displayName: 'Chloe',
      todayKey: '2026-12-30',
      shinyVault: { 'critter-sprout-bunny': true },
    });

    expect(res).toEqual({
      ok: true,
      filename: 'questvault-room-strawberry-cafe-2026-12-30.png',
    });

    // Advance scheduled 1500ms ObjectURL revocation timer & assert zero leaks
    vi.advanceTimersByTime(1500);
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-postcard');

    // 1. Tall 82x240 watercolor decor MUST preserve aspect ratio ~0.3417 instead of stretching into box 34x48 (0.708)
    const decorDraw = drawImageCalls.find((c) => c.src.includes('decor-hanging-terracotta.webp'));
    expect(decorDraw).toBeDefined();
    const drawnAspect = decorDraw!.w / decorDraw!.h;
    expect(drawnAspect).toBeCloseTo(82 / 240, 2);

    // 2. Storybook figurine WebP drawn cleanly
    const figDraw = drawImageCalls.find((c) => c.src.includes('twnm-boba-bear.webp'));
    expect(figDraw).toBeDefined();

    // 3. Classic critter serialized strictly from [data-room-critter-art] svg, NEVER grabbing preceding Lucide sparkle SVG
    const svgDraw = drawImageCalls.find((c) => c.src.startsWith('data:image/svg+xml;charset=utf-8,'));
    expect(svgDraw).toBeDefined();
    const decodedSvg = decodeURIComponent(svgDraw!.src.replace('data:image/svg+xml;charset=utf-8,', ''));
    expect(decodedSvg).toContain('data-critter-marker="clover-bunny"');
    expect(decodedSvg).not.toContain('data-sparkle-marker');
  });

  it('truncates long displayName with maxWidth=880 clear of right wax-seal, draws Night Lights + luminous decor glows, and falls back gracefully when slot only has non-critter SVGs', async () => {
    // Decoy-only slot (has a decorative SVG but NO [data-room-critter-art] wrapper) -> must fall back to collector medal
    const decoyOnlySlot = document.createElement('button');
    decoyOnlySlot.setAttribute('data-room-slot-index', '5');
    decoyOnlySlot.innerHTML = `<svg viewBox="0 0 24 24" data-sparkle-marker="decoy-only"><path d="M0 0L10 10" /></svg>`;
    document.body.appendChild(decoyOnlySlot);

    const longName = 'SupercalifragilisticExplorerChloe';
    const res = await exportCritterRoomPostcardPng({
      themeId: 'strawberry-cafe',
      slots: [null, null, null, null, null, 'critter-sprout-bunny', null, null],
      decorIds: ['decor-paper-umbrella-lamp'],
      cozyLights: true,
      displayName: longName,
      todayKey: '2026-12-30',
    });

    expect(res.ok).toBe(true);
    vi.advanceTimersByTime(1500);
    expect(revokeSpy).toHaveBeenCalledTimes(1);

    // Exact count: strawberry-cafe nightLamps (2) + luminous decor-paper-umbrella-lamp (1) === 3
    expect(radialGradientCount).toBe(ROOM_DIORAMA_META['strawberry-cafe'].nightLamps.length + 1);

    // Footer caption truncates 16-char displayName with ellipsis AND clamps maxWidth <= 880 (clear of badge at x=946)
    const subtitleCall = fillTextCalls.find((c) => c.text.includes('的盲盒小屋'));
    expect(subtitleCall).toBeDefined();
    expect(subtitleCall!.text).toContain(`${longName.slice(0, 16)}…`);
    expect(subtitleCall!.text).toContain('🌙 夜燈模式');
    expect(subtitleCall!.maxWidth).toBeLessThanOrEqual(880);

    // Decoy SVG was ignored (no data:image/svg+xml drawn) and classic critter fell back cleanly to collector medal text
    expect(drawImageCalls.some((c) => c.src.startsWith('data:image/svg+xml'))).toBe(false);
    const medalCall = fillTextCalls.find((c) => c.text.includes('Clover Bunny'));
    expect(medalCall).toBeDefined();
    expect(medalCall!.maxWidth).toBeGreaterThan(0);
  });
});
