import React from 'react';
import type { Rarity } from '../../core/types';

export type VectorParticleKind =
  | 'sparkle'
  | 'star'
  | 'heart'
  | 'note'
  | 'petal'
  | 'bubble'
  | 'snowflake'
  | 'leaf'
  | 'crown'
  | 'rainbow'
  | 'berry'
  | 'moon'
  | 'gem'
  | 'cloud';

export interface ResolvedParticleStyle {
  kind: VectorParticleKind;
  fill: string;
  accent: string;
}

const EMOJI_TO_VECTOR_MAP: Record<string, ResolvedParticleStyle> = {
  // Hearts & care
  '💖': { kind: 'heart', fill: '#F472B6', accent: '#FCE7F3' },
  '🩷': { kind: 'heart', fill: '#FB7185', accent: '#FFE4E6' },
  '💛': { kind: 'heart', fill: '#FACC15', accent: '#FEF9C3' },
  '💚': { kind: 'heart', fill: '#34D399', accent: '#D1FAE5' },
  '🩵': { kind: 'heart', fill: '#38BDF8', accent: '#E0F2FE' },
  '😋': { kind: 'heart', fill: '#FB923C', accent: '#FFEDD5' },
  // Sparkles & stars
  '✨': { kind: 'sparkle', fill: '#FDE047', accent: '#FFFFFF' },
  '⭐': { kind: 'star', fill: '#FACC15', accent: '#FEF9C3' },
  '🌟': { kind: 'star', fill: '#F59E0B', accent: '#FEF08A' },
  '🌠': { kind: 'star', fill: '#818CF8', accent: '#FEF08A' },
  '💫': { kind: 'sparkle', fill: '#C084FC', accent: '#FEF08A' },
  '🎉': { kind: 'sparkle', fill: '#F472B6', accent: '#FDE047' },
  '☀️': { kind: 'star', fill: '#FB923C', accent: '#FEF08A' },
  // Music & celebration
  '🎵': { kind: 'note', fill: '#EC4899', accent: '#FBCFE8' },
  '🎶': { kind: 'note', fill: '#8B5CF6', accent: '#DDD6FE' },
  '👑': { kind: 'crown', fill: '#F59E0B', accent: '#FEF08A' },
  // Sakura & nature
  '🌸': { kind: 'petal', fill: '#F9A8D4', accent: '#FFF1F2' },
  '🌼': { kind: 'petal', fill: '#FDE047', accent: '#FFFBEB' },
  '🎀': { kind: 'petal', fill: '#F472B6', accent: '#FCE7F3' },
  '🌿': { kind: 'leaf', fill: '#22C55E', accent: '#BBF7D0' },
  '🌴': { kind: 'leaf', fill: '#10B981', accent: '#A7F3D0' },
  '🦋': { kind: 'petal', fill: '#60A5FA', accent: '#DBEAFE' },
  '🍵': { kind: 'leaf', fill: '#4ADE80', accent: '#DCFCE7' },
  // Bubbles, ocean & winter
  '🫧': { kind: 'bubble', fill: '#67E8F9', accent: '#FFFFFF' },
  '🌊': { kind: 'bubble', fill: '#38BDF8', accent: '#E0F2FE' },
  '🐚': { kind: 'bubble', fill: '#FBCFE8', accent: '#FFFFFF' },
  '🐠': { kind: 'bubble', fill: '#FB923C', accent: '#FEF08A' },
  '❄️': { kind: 'snowflake', fill: '#BAE6FD', accent: '#FFFFFF' },
  // Treats, clouds, rainbows, moon & gems
  '🍓': { kind: 'berry', fill: '#FB7185', accent: '#4ADE80' },
  '🧋': { kind: 'berry', fill: '#F59E0B', accent: '#FEF3C7' },
  '☕': { kind: 'berry', fill: '#D97706', accent: '#FFFBEB' },
  '🍪': { kind: 'berry', fill: '#EA580C', accent: '#FDE68A' },
  '🌙': { kind: 'moon', fill: '#FDE047', accent: '#FFFBEB' },
  '☁️': { kind: 'cloud', fill: '#FFFFFF', accent: '#E0F2FE' },
  '🌈': { kind: 'rainbow', fill: '#F472B6', accent: '#38BDF8' },
  '🦄': { kind: 'rainbow', fill: '#C084FC', accent: '#FDE047' },
  '💎': { kind: 'gem', fill: '#38BDF8', accent: '#E0F2FE' },
};

export function hasMappedParticleToken(token: string): boolean {
  return Object.prototype.hasOwnProperty.call(EMOJI_TO_VECTOR_MAP, token);
}

export function resolveVectorParticle(token: string): ResolvedParticleStyle {
  return EMOJI_TO_VECTOR_MAP[token] ?? { kind: 'sparkle', fill: '#FDE047', accent: '#FFFFFF' };
}

/**
 * Hand-crafted warm-ink storybook vector particle icon (strictly zero static SVG ids).
 * Replaces blurry OS-dependent emoji particles in Critter Room & Pack Opening reveals.
 */
export const VectorParticleSvg: React.FC<{
  kind: VectorParticleKind;
  fill?: string;
  accent?: string;
  size?: number;
  className?: string;
}> = React.memo(({ kind, fill = '#FDE047', accent = '#FFFFFF', size = 26, className = '' }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      data-particle-kind={kind}
      className={`overflow-visible ${className}`}
      style={{ filter: 'drop-shadow(0 2px 2px rgba(28, 25, 23, 0.22))' }}
    >
      {kind === 'heart' && (
        <g>
          <path
            d="M16 27 C16 27 5 19.6 5 12.2 C5 8.2 8.1 5.5 11.6 5.5 C13.8 5.5 15.2 6.8 16 8.3 C16.8 6.8 18.2 5.5 20.4 5.5 C23.9 5.5 27 8.2 27 12.2 C27 19.6 16 27 16 27 Z"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <ellipse cx="11.2" cy="11" rx="2.2" ry="1.4" fill={accent} opacity="0.88" />
        </g>
      )}

      {kind === 'star' && (
        <g>
          <polygon
            points="16,3 19.8,11.1 28.6,12.2 22.1,18.3 23.8,27 16,22.7 8.2,27 9.9,18.3 3.4,12.2 12.2,11.1"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="12.5" r="2.1" fill={accent} opacity="0.85" />
        </g>
      )}

      {kind === 'sparkle' && (
        <g>
          <path
            d="M15 3 L17.6 11.4 L26 14 L17.6 16.6 L15 25 L12.4 16.6 L4 14 L12.4 11.4 Z"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M25 20 L26.2 23.4 L29.6 24.6 L26.2 25.8 L25 29.2 L23.8 25.8 L20.4 24.6 L23.8 23.4 Z"
            fill={accent}
            stroke="#4A3426"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </g>
      )}

      {kind === 'note' && (
        <g>
          <path
            d="M13 22 L13 8.5 L25 5.5 L25 18.5"
            fill="none"
            stroke="#4A3426"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13 11 L25 8"
            fill="none"
            stroke={fill}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <ellipse cx="10" cy="23.5" rx="4.2" ry="3.2" fill={fill} stroke="#4A3426" strokeWidth="2" />
          <ellipse cx="22" cy="20" rx="4.2" ry="3.2" fill={fill} stroke="#4A3426" strokeWidth="2" />
          <circle cx="9" cy="22.4" r="1.1" fill={accent} />
        </g>
      )}

      {kind === 'petal' && (
        <g>
          <path
            d="M16 4 C22 7 25 14 22 21 C20 25 17 27 16 28 C15 27 12 25 10 21 C7 14 10 7 16 4 Z"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M16 9 L16 23" stroke={accent} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          <circle cx="13" cy="13" r="1.5" fill={accent} opacity="0.8" />
        </g>
      )}

      {kind === 'bubble' && (
        <g>
          <circle cx="16" cy="16" r="11" fill={fill} fillOpacity="0.48" stroke="#4A3426" strokeWidth="2" />
          <path
            d="M10.5 12.5 A6.5 6.5 0 0 1 16.5 8.5"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="21" cy="20.5" r="1.7" fill={accent} opacity="0.9" />
        </g>
      )}

      {kind === 'snowflake' && (
        <g stroke="#4A3426" strokeLinecap="round">
          <g strokeWidth="3.6">
            <line x1="16" y1="4" x2="16" y2="28" />
            <line x1="5.6" y1="10" x2="26.4" y2="22" />
            <line x1="26.4" y1="10" x2="5.6" y2="22" />
          </g>
          <g stroke={fill} strokeWidth="2">
            <line x1="16" y1="4.5" x2="16" y2="27.5" />
            <line x1="6" y1="10.2" x2="26" y2="21.8" />
            <line x1="26" y1="10.2" x2="6" y2="21.8" />
          </g>
          <circle cx="16" cy="16" r="3" fill={accent} stroke="#4A3426" strokeWidth="1.4" />
        </g>
      )}

      {kind === 'leaf' && (
        <g>
          <path
            d="M7 25 C7 14 14 6 26 6 C25 18 18 25 7 25 Z"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M8 24 Q15 16 22 10" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {kind === 'crown' && (
        <g>
          <path
            d="M5 23 L7 10 L12.5 15 L16 8 L19.5 15 L25 10 L27 23 Z"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="6" y="23" width="20" height="3.5" rx="1.6" fill={accent} stroke="#4A3426" strokeWidth="1.8" />
          <circle cx="16" cy="17.5" r="2" fill="#EC4899" />
        </g>
      )}

      {kind === 'rainbow' && (
        <g fill="none" strokeLinecap="round">
          <path d="M5 22 A11 11 0 0 1 27 22" stroke="#4A3426" strokeWidth="7.6" />
          <path d="M5 22 A11 11 0 0 1 27 22" stroke="#F472B6" strokeWidth="4.6" />
          <path d="M8.5 22 A7.5 7.5 0 0 1 23.5 22" stroke="#FDE047" strokeWidth="3.2" />
          <path d="M11.5 22 A4.5 4.5 0 0 1 20.5 22" stroke="#38BDF8" strokeWidth="2.6" />
        </g>
      )}

      {kind === 'berry' && (
        <g>
          <path
            d="M16 27 C10 24 7 18 8 13 C9 9 13 8 16 9 C19 8 23 9 24 13 C25 18 22 24 16 27 Z"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M11 9 L16 5 L21 9 L16 11 Z" fill={accent} stroke="#4A3426" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="13" cy="15" r="1.2" fill="#FFFBEB" />
          <circle cx="19" cy="15" r="1.2" fill="#FFFBEB" />
          <circle cx="16" cy="20" r="1.2" fill="#FFFBEB" />
        </g>
      )}

      {kind === 'moon' && (
        <g>
          <path
            d="M21 5.5 A11 11 0 1 0 26.5 21.5 A8.5 8.5 0 1 1 21 5.5 Z"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="15" r="1.6" fill={accent} opacity="0.85" />
        </g>
      )}

      {kind === 'gem' && (
        <g>
          <polygon
            points="16,4 26,13 16,28 6,13"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="16,4 21,13 16,13" fill={accent} opacity="0.72" />
          <line x1="6" y1="13" x2="26" y2="13" stroke="#4A3426" strokeWidth="1.4" opacity="0.5" />
        </g>
      )}

      {kind === 'cloud' && (
        <g>
          <path
            d="M9 23 H23 A5 5 0 0 0 23.5 13.2 A6.5 6.5 0 0 0 11 11.5 A4.8 4.8 0 0 0 9 23 Z"
            fill={fill}
            stroke="#4A3426"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="14.5" cy="14" rx="2.5" ry="1.2" fill={accent} opacity="0.85" />
        </g>
      )}
    </svg>
  );
});
VectorParticleSvg.displayName = 'VectorParticleSvg';

interface BurstSpec {
  kind: VectorParticleKind;
  fill: string;
  accent: string;
  bx: number;
  by: number;
  brot: number;
  delayMs: number;
  size: number;
}

function buildCelebrationBurstSpecs(
  rarity: Rarity,
  cardVariant: 'classic' | 'storybook' = 'classic',
): BurstSpec[] {
  const palette: { kind: VectorParticleKind; fill: string; accent: string }[] =
    rarity === 'chroma'
      ? [
          { kind: 'sparkle', fill: '#F472B6', accent: '#FEF08A' },
          { kind: 'star', fill: '#67E8F9', accent: '#FFFFFF' },
          { kind: 'gem', fill: '#C084FC', accent: '#FCE7F3' },
          { kind: 'rainbow', fill: '#F472B6', accent: '#38BDF8' },
        ]
      : rarity === 'legendary'
        ? [
            { kind: 'star', fill: '#F59E0B', accent: '#FEF08A' },
            { kind: 'sparkle', fill: '#FDE047', accent: '#FFFFFF' },
            { kind: 'crown', fill: '#F59E0B', accent: '#FEF08A' },
          ]
        : rarity === 'epic'
          ? [
              { kind: 'sparkle', fill: '#A78BFA', accent: '#FFFFFF' },
              { kind: 'gem', fill: '#8B5CF6', accent: '#EDE9FE' },
              { kind: 'star', fill: '#FDE047', accent: '#FFFFFF' },
            ]
          : [
              { kind: 'sparkle', fill: '#60A5FA', accent: '#FFFFFF' },
              { kind: 'star', fill: '#FDE047', accent: '#FFFFFF' },
            ];

  const count = rarity === 'chroma' ? 10 : rarity === 'legendary' ? 9 : rarity === 'epic' ? 8 : 6;
  const isStory = cardVariant === 'storybook';
  const rx = isStory
    ? rarity === 'chroma' || rarity === 'legendary'
      ? 198
      : 190
    : rarity === 'chroma' || rarity === 'legendary'
      ? 162
      : 156;
  const ry = isStory
    ? rarity === 'chroma' || rarity === 'legendary'
      ? 236
      : 226
    : rarity === 'chroma' || rarity === 'legendary'
      ? 174
      : 168;
  const specs: BurstSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    // Squircle perimeter ensures every sparkle clears the rectangular card bezel & corners cleanly
    const sx = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.68);
    const sy = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.68);
    const jitter = i % 2 === 0 ? 1.03 : 0.96;
    const item = palette[i % palette.length];
    specs.push({
      ...item,
      bx: Math.round(sx * rx * jitter),
      by: Math.round(sy * ry * jitter),
      brot: i % 2 === 0 ? 28 : -24,
      delayMs: (i % 3) * 35,
      size: i % 2 === 0 ? 25 : 21,
    });
  }
  return specs;
}

/**
 * Radial bespoke vector celebration burst for Rare+ / Epic / Legendary / Chroma Pack Reveals.
 * Pure GPU transform/opacity animation, zero static SVG ids, collapses cleanly when disabled.
 */
export const CelebrationBurstLayer: React.FC<{
  rarity: Rarity;
  cardVariant?: 'classic' | 'storybook';
}> = React.memo(({ rarity, cardVariant = 'classic' }) => {
  const specs = React.useMemo(
    () => buildCelebrationBurstSpecs(rarity, cardVariant),
    [rarity, cardVariant],
  );
  return (
    <div
      data-burst-rarity={rarity}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-visible"
    >
      {specs.map((s, idx) => (
        <span
          key={idx}
          className="qv-burst-spark absolute left-1/2 top-1/2"
          style={
            {
              '--bx': `${s.bx}px`,
              '--by': `${s.by}px`,
              '--brot': `${s.brot}deg`,
              animationDelay: `${s.delayMs}ms`,
            } as React.CSSProperties
          }
        >
          <VectorParticleSvg kind={s.kind} fill={s.fill} accent={s.accent} size={s.size} />
        </span>
      ))}
    </div>
  );
});
CelebrationBurstLayer.displayName = 'CelebrationBurstLayer';
