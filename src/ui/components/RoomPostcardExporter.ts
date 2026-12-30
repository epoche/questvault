import { getCollectibleById, RARITY_CONFIGS } from '../../core/packs';
import { CRITTER_ROOM_THEMES, ROOM_DECOR_ITEMS } from '../../core/roomCatalog';
import type { CritterRoomThemeId } from '../../core/types';
import {
  getRoomDecorImageUrl,
  getRoomDecorPosition,
  getRoomSlotPositions,
  ROOM_DECOR_ART_META,
  ROOM_DIORAMA_META,
} from '../artwork/CritterRoomArt';

export interface RoomPostcardExportInput {
  themeId: CritterRoomThemeId;
  slots: readonly (string | null)[];
  decorIds: readonly string[];
  cozyLights: boolean;
  displayName: string;
  todayKey: string;
  shinyVault?: Record<string, boolean>;
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    } catch {
      resolve(null);
    }
  });
}

function rasterizeSlotSvgSafe(slotIndex: number): Promise<HTMLImageElement | null> {
  if (typeof document === 'undefined' || typeof XMLSerializer === 'undefined') {
    return Promise.resolve(null);
  }
  try {
    const slotEl = document.querySelector(`[data-room-slot-index="${slotIndex}"]`);
    const svg = slotEl?.querySelector('[data-room-critter-art] svg');
    if (!svg) return Promise.resolve(null);
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '160');
    clone.setAttribute('height', '160');
    const serialized = new XMLSerializer().serializeToString(clone);
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;
    return loadImageSafe(dataUrl);
  } catch {
    return Promise.resolve(null);
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Pure offline Canvas 2D storybook Polaroid postcard renderer (1200x820 PNG).
 * Composites the 2.5D room WebP, optional warm twilight lighting, placed watercolor decor props,
 * and housed critters (transparent Storybook figurine WebPs + rasterized Classic vector critters),
 * then triggers a clean PNG file download.
 */
export async function exportCritterRoomPostcardPng(
  input: RoomPostcardExportInput,
): Promise<{ ok: boolean; filename: string }> {
  const filename = `questvault-room-${input.themeId}-${input.todayKey}.png`;
  if (typeof document === 'undefined') {
    return { ok: false, filename };
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { ok: false, filename };
  }

  const theme = CRITTER_ROOM_THEMES.find((t) => t.id === input.themeId) ?? CRITTER_ROOM_THEMES[0];
  const diorama = ROOM_DIORAMA_META[theme.id];
  const slotAnchors = getRoomSlotPositions(theme.id);

  // 1. Storybook Polaroid paper frame
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawRoundedRect(ctx, 20, 20, 1160, 780, 32);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#5C4033';
  ctx.stroke();

  // Stage area (1120x630 = exact 16:9 ratio matching 800x450 SVG space at 1.4x scale)
  const sx = 40;
  const sy = 40;
  const sw = 1120;
  const sh = 630;
  const scaleX = sw / 800;
  const scaleY = sh / 450;

  ctx.save();
  drawRoundedRect(ctx, sx, sy, sw, sh, 22);
  ctx.clip();

  // Fallback color
  ctx.fillStyle = diorama.fallbackBg;
  ctx.fillRect(sx, sy, sw, sh);

  // 2. Load room diorama, placed decors, and storybook figurines in parallel
  const decorMap = new Map(ROOM_DECOR_ITEMS.map((d) => [d.id, d]));
  const placedDecors = input.decorIds
    .map((id) => decorMap.get(id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  const [roomImg, decorImgs, figImgs] = await Promise.all([
    loadImageSafe(diorama.imageUrl),
    Promise.all(placedDecors.map((d) => loadImageSafe(getRoomDecorImageUrl(d.id)))),
    Promise.all(
      slotAnchors.map((anchor) => {
        const cid = input.slots[anchor.slotIndex];
        const item = cid ? getCollectibleById(cid) : null;
        if (!item) return Promise.resolve(null);
        if (item.figurineArtPath) {
          return loadImageSafe(item.figurineArtPath);
        }
        return rasterizeSlotSvgSafe(anchor.slotIndex);
      }),
    ),
  ]);

  if (roomImg) {
    ctx.drawImage(roomImg, sx, sy, sw, sh);
  }

  // 3. Night Lights atmospheric wash & warm lamp halos
  if (input.cozyLights) {
    ctx.fillStyle = diorama.nightTint;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.globalAlpha = 1;

    for (const lamp of diorama.nightLamps) {
      const lx = sx + lamp.cx * scaleX;
      const ly = sy + lamp.cy * scaleY;
      const lr = lamp.r * scaleX;
      const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      if (lamp.kind === 'warm') {
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
        grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      } else if (lamp.kind === 'rose') {
        grad.addColorStop(0, 'rgba(251, 207, 232, 0.40)');
        grad.addColorStop(1, 'rgba(251, 207, 232, 0)');
      } else {
        grad.addColorStop(0, 'rgba(191, 219, 254, 0.36)');
        grad.addColorStop(1, 'rgba(191, 219, 254, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Placed transparent watercolor decor props (preserve natural aspect ratio matching SVG xMidYMid meet)
  placedDecors.forEach((decor, idx) => {
    const img = decorImgs[idx];
    const art = ROOM_DECOR_ART_META[decor.id];
    if (!img || !art) return;
    const pos = getRoomDecorPosition(decor, theme.id);
    const boxW = art.w * scaleX;
    const boxH = art.h * scaleY;
    const natW = img.naturalWidth || boxW;
    const natH = img.naturalHeight || boxH;
    const fit = Math.min(boxW / natW, boxH / natH);
    const drawW = natW * fit;
    const drawH = natH * fit;
    const cxProp = sx + pos.x * scaleX;
    const cyProp = sy + pos.y * scaleY;
    const dx = cxProp - drawW / 2;
    const dy = cyProp - drawH / 2;
    if (art.glowRadius) {
      const rGlow = (input.cozyLights ? art.glowRadius * 1.25 : art.glowRadius) * scaleX;
      const g = ctx.createRadialGradient(cxProp, cyProp, 2, cxProp, cyProp, rGlow);
      if (art.glowKind === 'rose') {
        g.addColorStop(0, input.cozyLights ? 'rgba(251, 207, 232, 0.65)' : 'rgba(251, 207, 232, 0.25)');
        g.addColorStop(1, 'rgba(251, 207, 232, 0)');
      } else {
        g.addColorStop(0, input.cozyLights ? 'rgba(254, 240, 138, 0.72)' : 'rgba(254, 240, 138, 0.28)');
        g.addColorStop(1, 'rgba(254, 240, 138, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cxProp, cyProp, rGlow, 0, Math.PI * 2);
      ctx.fill();
    }
    if (art.grounded) {
      ctx.fillStyle = 'rgba(74, 52, 38, 0.22)';
      ctx.beginPath();
      ctx.ellipse(
        cxProp,
        sy + (pos.y + art.h * 0.44) * scaleY,
        drawW * 0.38,
        Math.max(5, boxH * 0.08),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.drawImage(img, dx, dy, drawW, drawH);
  });

  // 5. Housed critters (sorted back-to-front by Y depth)
  const sortedAnchors = [...slotAnchors]
    .map((anchor, idx) => ({ anchor, figImg: figImgs[idx] }))
    .sort((a, b) => a.anchor.topPct - b.anchor.topPct);

  for (const { anchor, figImg } of sortedAnchors) {
    const cid = input.slots[anchor.slotIndex];
    if (!cid) continue;
    const item = getCollectibleById(cid);
    if (!item) continue;
    const cx = sx + (anchor.leftPct / 100) * sw;
    const cy = sy + (anchor.topPct / 100) * sh;
    const size = Math.round(92 * anchor.scale);
    const isShiny = Boolean(input.shinyVault?.[cid]);

    // Grounded contact shadow
    ctx.fillStyle = 'rgba(74, 52, 38, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.42, size * 0.36, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    if (figImg) {
      if (!item.figurineArtPath) {
        // Warm die-cut sticker halo behind rasterized classic vector critter
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
        ctx.fillStyle = isShiny ? '#FEF3C7' : '#FFFDF9';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = isShiny ? '#F59E0B' : '#E7DAC6';
        ctx.stroke();
        ctx.drawImage(figImg, cx - size * 0.4, cy - size * 0.4, size * 0.8, size * 0.8);
      } else {
        ctx.drawImage(figImg, cx - size / 2, cy - size / 2, size, size);
      }
    } else {
      // Crisp warm-bordered collector medal standee fallback
      const rarity = RARITY_CONFIGS[item.rarity];
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.38, 0, Math.PI * 2);
      ctx.fillStyle = isShiny ? '#FEF3C7' : '#FFFDF9';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = isShiny ? '#F59E0B' : rarity.colorHex;
      ctx.stroke();

      ctx.fillStyle = '#4A3426';
      ctx.font = 'bold 12px "PingFang TC", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const shortName = item.name.length > 14 ? `${item.name.slice(0, 13)}…` : item.name;
      ctx.fillText(shortName, cx, cy, size * 0.68);
    }

    if (isShiny) {
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✨', cx + size * 0.32, cy - size * 0.32);
    }
  }

  ctx.restore();

  // Stage frame border
  drawRoundedRect(ctx, sx, sy, sw, sh, 22);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#5C4033';
  ctx.stroke();

  // 6. Polaroid Storybook Footer Caption (maxWidth=880 prevents overlap with right wax-seal badge at x=946)
  const housedCount = input.slots.filter(Boolean).length;
  const rawName = (input.displayName || 'Player').trim() || 'Player';
  const safeDisplayName = rawName.length > 16 ? `${rawName.slice(0, 16)}…` : rawName;

  ctx.fillStyle = '#4A3426';
  ctx.font = '900 30px "PingFang TC", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`${theme.emoji} ${theme.zhName} · ${theme.name}`, 48, 728, 880);

  ctx.fillStyle = '#7C5D4A';
  ctx.font = '700 20px "PingFang TC", "Noto Sans TC", sans-serif';
  ctx.fillText(
    `${safeDisplayName} 的盲盒小屋  ·  入住 ${housedCount} 隻夥伴  ·  擺飾 ${placedDecors.length} 件  ·  ${input.cozyLights ? '🌙 夜燈模式' : '☀️ 日間模式'}`,
    48,
    766,
    880,
  );

  // Right wax-seal date badge
  drawRoundedRect(ctx, 946, 702, 206, 68, 18);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#D97706';
  ctx.stroke();

  ctx.fillStyle = '#92400E';
  ctx.font = '900 18px "PingFang TC", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('QuestVault 紀念明信片', 1049, 732);
  ctx.font = '700 16px monospace';
  ctx.fillText(input.todayKey, 1049, 756);

  // 7. Export PNG & trigger download cleanly
  const blob: Blob | null = await new Promise((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), 'image/png');
    } catch {
      resolve(null);
    }
  });
  if (!blob) {
    return { ok: false, filename };
  }

  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return { ok: true, filename };
  } catch {
    return { ok: false, filename };
  }
}
