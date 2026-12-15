import React, { useId } from 'react';
import {
  CRITTER_ROOM_THEMES,
  ROOM_DECOR_ITEMS,
  type CritterRoomThemeMeta,
  type RoomDecorItem,
} from '../../core/roomCatalog';
import type { CritterRoomThemeId } from '../../core/types';

export { CRITTER_ROOM_THEMES, ROOM_DECOR_ITEMS };
export type { CritterRoomThemeMeta, RoomDecorItem };

/**
 * Eight well-spaced slot anchor coordinates (% inside the 16:9 / 16:10 room stage).
 * Designed to avoid overlaps across mobile, iPad, and desktop screens.
 */
export const ROOM_SLOT_POSITIONS: ReadonlyArray<{
  slotIndex: number;
  label: string;
  leftPct: number;
  topPct: number;
}> = [
  { slotIndex: 0, label: 'Upper Left Shelf', leftPct: 16, topPct: 33 },
  { slotIndex: 1, label: 'Center Left Perch', leftPct: 39, topPct: 31 },
  { slotIndex: 2, label: 'Center Right Perch', leftPct: 62, topPct: 31 },
  { slotIndex: 3, label: 'Upper Right Shelf', leftPct: 84, topPct: 33 },
  { slotIndex: 4, label: 'Front Left Spot', leftPct: 16, topPct: 73 },
  { slotIndex: 5, label: 'Front Center-Left', leftPct: 39, topPct: 76 },
  { slotIndex: 6, label: 'Front Center-Right', leftPct: 62, topPct: 76 },
  { slotIndex: 7, label: 'Front Right Spot', leftPct: 84, topPct: 73 },
];

export interface RoomMagicToyMeta {
  emoji: string;
  label: string;
  zhLabel: string;
  particles: readonly string[];
  cheerLine: string;
}

/**
 * Theme-specific interactive window / magic button toy for each of the 8 rooms.
 */
export const ROOM_MAGIC_TOYS: Record<CritterRoomThemeId, RoomMagicToyMeta> = {
  'strawberry-cafe': {
    emoji: '🍓',
    label: 'Boba Bubbles',
    zhLabel: '草莓泡泡魔法',
    particles: ['🍓', '🧋', '💖', '✨', '☁️'],
    cheerLine: '草莓香氣飄出來了！大家一起喝珍珠奶茶吧！',
  },
  'starlight-attic': {
    emoji: '🌠',
    label: 'Wish Star',
    zhLabel: '許願流星雨',
    particles: ['🌠', '⭐', '✨', '🌙', '💫'],
    cheerLine: '快許願！流星劃過星光閣樓的圓窗啦！',
  },
  'boba-beach': {
    emoji: '🌊',
    label: 'Ocean Splash',
    zhLabel: '夕陽浪花秀',
    particles: ['🌊', '🐚', '☀️', '🌴', '✨'],
    cheerLine: '海風吹過來好涼爽！海鷗也跟著飛過來了！',
  },
  'fairy-treehouse': {
    emoji: '✨',
    label: 'Firefly Glow',
    zhLabel: '喚醒螢火蟲',
    particles: ['✨', '🌿', '🦋', '🌼', '💚'],
    cheerLine: '森林裡的螢火蟲都飛進樹屋發光囉！',
  },
  'sakura-teahouse': {
    emoji: '🌸',
    label: 'Sakura Flurry',
    zhLabel: '櫻花吹雪',
    particles: ['🌸', '🍵', '🎀', '✨', '🩷'],
    cheerLine: '叮鈴鈴～風鈴響起，滿滿的櫻花花瓣飄進茶屋！',
  },
  'rainbow-cloud-castle': {
    emoji: '🌈',
    label: 'Rainbow Sparkle',
    zhLabel: '彩虹星塵雨',
    particles: ['🌈', '☁️', '⭐', '🦄', '✨'],
    cheerLine: '雲端城堡的彩虹閃閃發光，奇蹟要發生囉！',
  },
  'coral-pearl-palace': {
    emoji: '🫧',
    label: 'Pearl Bubbles',
    zhLabel: '吹珍珠泡泡',
    particles: ['🫧', '🐚', '🐠', '💎', '✨'],
    cheerLine: '咕嚕咕嚕～好多亮晶晶的珍珠泡泡飄起來了！',
  },
  'winter-cocoa-igloo': {
    emoji: '❄️',
    label: 'Snow & Aurora',
    zhLabel: '極光飄雪秀',
    particles: ['❄️', '☕', '✨', '🌟', '🩵'],
    cheerLine: '極光亮起來了，一邊看雪一邊喝熱可可最幸福！',
  },
};

function renderDecorStickerSvg(id: string): React.ReactNode {
  switch (id) {
    case 'decor-boba-lamp':
      return (
        <g>
          <circle cx="0" cy="-2" r="20" fill="#FDE047" opacity="0.26" className="qv-room-glow" />
          <rect x="-12" y="16" width="24" height="7" rx="3.5" fill="#92400E" stroke="#1C1917" strokeWidth="2.2" />
          <path d="M-11 16 L-14 -12 L14 -12 L11 16 Z" fill="#FEF3C7" stroke="#1C1917" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="-16" y="-16" width="32" height="6" rx="3" fill="#F472B6" stroke="#1C1917" strokeWidth="2" />
          <rect x="-3" y="-26" width="6" height="10" rx="2" fill="#EC4899" stroke="#1C1917" strokeWidth="1.8" />
          <circle cx="-5" cy="10" r="3" fill="#292524" />
          <circle cx="3" cy="11" r="3" fill="#292524" />
          <circle cx="7" cy="5" r="2.5" fill="#292524" />
          <circle cx="0" cy="-2" r="9" fill="#FDE047" opacity="0.45" className="qv-room-twinkle" />
        </g>
      );
    case 'decor-star-mobile':
      return (
        <g className="qv-room-sway">
          <line x1="0" y1="-26" x2="0" y2="-6" stroke="#94A3B8" strokeWidth="2" />
          <line x1="-20" y1="-6" x2="20" y2="-6" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <line x1="-16" y1="-6" x2="-16" y2="8" stroke="#94A3B8" strokeWidth="1.6" />
          <line x1="0" y1="-6" x2="0" y2="14" stroke="#94A3B8" strokeWidth="1.6" />
          <line x1="16" y1="-6" x2="16" y2="8" stroke="#94A3B8" strokeWidth="1.6" />
          <polygon
            points="0,4 3,11 10,11 4.5,15.5 6.5,22 0,18 -6.5,22 -4.5,15.5 -10,11 -3,11"
            fill="#FDE047"
            stroke="#1C1917"
            strokeWidth="1.8"
            className="qv-room-twinkle"
          />
          <circle cx="-16" cy="12" r="5.5" fill="#93C5FD" stroke="#1C1917" strokeWidth="1.8" />
          <circle cx="16" cy="12" r="5.5" fill="#F9A8D4" stroke="#1C1917" strokeWidth="1.8" />
        </g>
      );
    case 'decor-sakura-bonsai':
      return (
        <g>
          <path d="M-16 8 L16 8 L12 22 L-12 22 Z" fill="#C2410C" stroke="#1C1917" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M0 8 Q-4 -4 -10 -10 M0 8 Q5 -2 10 -8" stroke="#78350F" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <circle cx="-12" cy="-12" r="10" fill="#FBCFE8" stroke="#EC4899" strokeWidth="1.8" />
          <circle cx="10" cy="-10" r="10" fill="#F9A8D4" stroke="#EC4899" strokeWidth="1.8" />
          <circle cx="0" cy="-18" r="11" fill="#FCE7F3" stroke="#EC4899" strokeWidth="1.8" />
          <circle cx="-4" cy="-16" r="2.5" fill="#F472B6" className="qv-room-twinkle" />
          <circle cx="6" cy="-12" r="2.5" fill="#F472B6" className="qv-room-twinkle" style={{ animationDelay: '0.9s' }} />
        </g>
      );
    case 'decor-plush-cushion':
      return (
        <g className="qv-critter-idle">
          <circle cx="-16" cy="2" r="12" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="16" cy="2" r="12" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2.2" />
          <circle cx="0" cy="-6" r="15" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2.2" />
          <rect x="-18" y="-2" width="36" height="16" rx="8" fill="#FFFFFF" />
          <path d="M-24 12 Q0 18 24 12" stroke="#1C1917" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="-7" cy="2" r="2.2" fill="#1C1917" />
          <circle cx="7" cy="2" r="2.2" fill="#1C1917" />
          <ellipse cx="-13" cy="6" rx="3.2" ry="1.8" fill="#FDA4AF" />
          <ellipse cx="13" cy="6" rx="3.2" ry="1.8" fill="#FDA4AF" />
          <path d="M-3 6 Q0 9 3 6" stroke="#1C1917" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'decor-mini-bookshelf':
      return (
        <g>
          <rect x="-24" y="-14" width="48" height="34" rx="5" fill="#D97706" stroke="#1C1917" strokeWidth="2.2" />
          <rect x="-20" y="-10" width="40" height="26" rx="3" fill="#FEF3C7" />
          <rect x="-17" y="-8" width="8" height="22" rx="1.5" fill="#EC4899" stroke="#1C1917" strokeWidth="1.5" />
          <rect x="-8" y="-5" width="8" height="19" rx="1.5" fill="#3B82F6" stroke="#1C1917" strokeWidth="1.5" />
          <rect x="1" y="-9" width="8" height="23" rx="1.5" fill="#10B981" stroke="#1C1917" strokeWidth="1.5" />
          <rect x="10" y="-6" width="8" height="20" rx="1.5" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.5" />
        </g>
      );
    case 'decor-tea-set':
      return (
        <g>
          <path d="M-10 -14 Q-13 -20 -9 -25" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" className="qv-room-steam" />
          <path d="M15 -2 Q12 -8 16 -13" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" className="qv-room-steam" style={{ animationDelay: '0.8s' }} />
          <ellipse cx="0" cy="14" rx="28" ry="6" fill="#FBCFE8" stroke="#1C1917" strokeWidth="2" />
          <circle cx="-8" cy="2" r="11" fill="#F472B6" stroke="#1C1917" strokeWidth="2.2" />
          <path d="M-19 2 Q-25 -3 -20 -8" stroke="#1C1917" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M3 0 Q9 -4 6 5" stroke="#1C1917" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="-8" cy="-10" r="3.5" fill="#FDE047" stroke="#1C1917" strokeWidth="1.8" />
          <rect x="9" y="2" width="12" height="10" rx="3" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2" />
          <circle cx="15" cy="7" r="2.2" fill="#EC4899" />
        </g>
      );
    case 'decor-rainbow-banner':
      return (
        <g className="qv-room-sway" style={{ animationDuration: '5.5s' }}>
          <path d="M-64 -6 Q0 14 64 -6" stroke="#1C1917" strokeWidth="2.2" fill="none" />
          {[
            { x: -46, c: '#FB7185' },
            { x: -23, c: '#FBBF24' },
            { x: 0, c: '#34D399' },
            { x: 23, c: '#38BDF8' },
            { x: 46, c: '#A78BFA' },
          ].map((flag) => (
            <polygon
              key={flag.x}
              points={`${flag.x - 9},${flag.x === 0 ? 4 : Math.abs(flag.x) === 23 ? 2 : -2} ${flag.x + 9},${flag.x === 0 ? 4 : Math.abs(flag.x) === 23 ? 2 : -2} ${flag.x},${flag.x === 0 ? 22 : Math.abs(flag.x) === 23 ? 19 : 15}`}
              fill={flag.c}
              stroke="#1C1917"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          ))}
        </g>
      );
    case 'decor-music-box':
      return (
        <g>
          <rect x="-18" y="-2" width="36" height="22" rx="5" fill="#A855F7" stroke="#1C1917" strokeWidth="2.2" />
          <rect x="-14" y="4" width="28" height="10" rx="3" fill="#F3E8FF" />
          <polygon
            points="0,-20 3,-12 11,-12 4.5,-7 7,0 0,-4 -7,0 -4.5,-7 -11,-12 -3,-12"
            fill="#FDE047"
            stroke="#1C1917"
            strokeWidth="1.8"
            className="qv-room-twinkle"
          />
          <text
            x="16"
            y="-12"
            fontSize="13"
            fontWeight="900"
            fill="#F472B6"
            className="qv-room-bubble"
          >
            ♪
          </text>
          <circle cx="22" cy="9" r="4" fill="#FACC15" stroke="#1C1917" strokeWidth="1.8" />
        </g>
      );
    case 'decor-lantern-pair':
      return (
        <g className="qv-room-sway">
          <line x1="-16" y1="-24" x2="-16" y2="-12" stroke="#1C1917" strokeWidth="2" />
          <line x1="16" y1="-24" x2="16" y2="-10" stroke="#1C1917" strokeWidth="2" />
          <circle cx="-16" cy="0" r="18" fill="#FDE047" opacity="0.22" className="qv-room-glow" />
          <circle cx="16" cy="2" r="18" fill="#FDBA74" opacity="0.22" className="qv-room-glow" style={{ animationDelay: '1.1s' }} />
          <ellipse cx="-16" cy="0" rx="11" ry="13" fill="#EF4444" stroke="#1C1917" strokeWidth="2.2" />
          <ellipse cx="-16" cy="0" rx="5" ry="12" fill="none" stroke="#FDE047" strokeWidth="1.6" />
          <line x1="-16" y1="13" x2="-16" y2="22" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="16" cy="2" rx="11" ry="13" fill="#F97316" stroke="#1C1917" strokeWidth="2.2" />
          <ellipse cx="16" cy="2" rx="5" ry="12" fill="none" stroke="#FEF08A" strokeWidth="1.6" />
          <line x1="16" y1="15" x2="16" y2="24" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'decor-shell-fountain':
      return (
        <g>
          <path d="M-22 10 Q-20 -16 0 -18 Q20 -16 22 10 Z" fill="#F9A8D4" stroke="#1C1917" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M-12 10 L-8 -12 M0 10 L0 -15 M12 10 L8 -12" stroke="#DB2777" strokeWidth="1.8" />
          <circle cx="0" cy="4" r="7.5" fill="#FFFDF8" stroke="#1C1917" strokeWidth="2" />
          <circle cx="-2" cy="2" r="2.2" fill="#BAE6FD" />
          <circle cx="8" cy="-14" r="3.5" fill="#CCFBF1" stroke="#FFFFFF" strokeWidth="1.2" className="qv-room-bubble" />
          <ellipse cx="0" cy="14" rx="24" ry="6" fill="#67E8F9" stroke="#1C1917" strokeWidth="2" />
        </g>
      );
    case 'decor-cocoa-mug':
      return (
        <g>
          <path d="M-6 -12 Q-9 -18 -5 -24" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" className="qv-room-steam" />
          <path d="M4 -12 Q1 -18 5 -24" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" className="qv-room-steam" style={{ animationDelay: '0.9s' }} />
          <rect x="-15" y="-8" width="28" height="26" rx="6" fill="#EA580C" stroke="#1C1917" strokeWidth="2.2" />
          <path d="M13 -3 Q22 -3 22 5 Q22 13 13 13" fill="none" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="-1" cy="-6" rx="11" ry="4" fill="#78350F" />
          <circle cx="-5" cy="-6" r="3" fill="#FFFFFF" />
          <circle cx="2" cy="-5" r="3" fill="#FFFFFF" />
          <circle cx="-1" cy="6" r="4" fill="#FEF3C7" />
        </g>
      );
    case 'decor-flower-garland':
      return (
        <g>
          <circle cx="0" cy="0" r="18" fill="none" stroke="#16A34A" strokeWidth="5.5" />
          {[
            [0, -18, '#F472B6'],
            [16, -8, '#FBBF24'],
            [16, 10, '#38BDF8'],
            [0, 18, '#A78BFA'],
            [-16, 10, '#FB7185'],
            [-16, -8, '#34D399'],
          ].map(([cx, cy, fill], i) => (
            <g key={i}>
              <circle cx={cx as number} cy={cy as number} r="5.5" fill={fill as string} stroke="#1C1917" strokeWidth="1.5" />
              <circle cx={cx as number} cy={cy as number} r="2" fill="#FEF08A" />
            </g>
          ))}
        </g>
      );
    case 'decor-golden-trophy':
      return (
        <g>
          <circle cx="0" cy="-4" r="22" fill="#FDE047" opacity="0.24" className="qv-room-glow" />
          <rect x="-15" y="13" width="30" height="8" rx="3" fill="#78350F" stroke="#1C1917" strokeWidth="2" />
          <rect x="-5" y="4" width="10" height="10" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.8" />
          <path d="M-14 -14 C-24 -14 -24 0 -12 2" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 -14 C24 -14 24 0 12 2" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
          <path d="M-15 -16 L15 -16 L11 4 Q0 10 -11 4 Z" fill="#FDE047" stroke="#1C1917" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon
            points="0,-11 2.2,-6 7.5,-6 3.3,-3 4.8,2 0,-1 -4.8,2 -3.3,-3 -7.5,-6 -2.2,-6"
            fill="#D97706"
            className="qv-room-twinkle"
          />
        </g>
      );
    case 'decor-starlight-string':
      return (
        <g>
          <path d="M-46 -8 Q0 14 46 -8" fill="none" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
          {[
            [-34, -2, '#F472B6'],
            [-17, 5, '#FACC15'],
            [0, 8, '#38BDF8'],
            [17, 5, '#34D399'],
            [34, -2, '#C084FC'],
          ].map(([cx, cy, fill], i) => (
            <g key={i} transform={`translate(${cx}, ${cy})`}>
              <g className="qv-room-twinkle" style={{ animationDelay: `${i * 0.4}s` }}>
                <circle cx="0" cy="0" r="9" fill={fill as string} opacity="0.36" />
                <polygon
                  points="0,-7 2,-2 7,-2 3,1 4.5,6 0,3 -4.5,6 -3,1 -7,-2 -2,-2"
                  fill={fill as string}
                  stroke="#1C1917"
                  strokeWidth="1.4"
                />
              </g>
            </g>
          ))}
        </g>
      );
    case 'decor-boba-bar':
      return (
        <g>
          <rect x="-26" y="4" width="52" height="18" rx="4" fill="#FDBA74" stroke="#1C1917" strokeWidth="2.2" />
          <rect x="-28" y="0" width="56" height="6" rx="3" fill="#FFFDF8" stroke="#1C1917" strokeWidth="2" />
          <g transform="translate(-11, -10)">
            <rect x="-2" y="-12" width="4" height="12" rx="1.5" fill="#EC4899" stroke="#1C1917" strokeWidth="1.3" />
            <path d="M-8 -4 L8 -4 L6 10 L-6 10 Z" fill="#FDE68A" stroke="#1C1917" strokeWidth="1.8" />
            <circle cx="-3" cy="7" r="1.8" fill="#1C1917" />
            <circle cx="2" cy="7" r="1.8" fill="#1C1917" />
          </g>
          <g transform="translate(11, -10)">
            <rect x="-2" y="-12" width="4" height="12" rx="1.5" fill="#0D9488" stroke="#1C1917" strokeWidth="1.3" />
            <path d="M-8 -4 L8 -4 L6 10 L-6 10 Z" fill="#FBCFE8" stroke="#1C1917" strokeWidth="1.8" />
            <circle cx="-3" cy="7" r="1.8" fill="#1C1917" />
            <circle cx="2" cy="7" r="1.8" fill="#1C1917" />
          </g>
        </g>
      );
    case 'decor-magic-orrery':
      return (
        <g>
          <ellipse cx="0" cy="18" rx="16" ry="5" fill="#D97706" stroke="#1C1917" strokeWidth="2" />
          <line x1="0" y1="15" x2="0" y2="-2" stroke="#1C1917" strokeWidth="2.6" />
          <g className="qv-room-spin">
            <ellipse cx="0" cy="-4" rx="22" ry="9" fill="none" stroke="#818CF8" strokeWidth="2" transform="rotate(-18 0 -4)" />
            <ellipse cx="0" cy="-4" rx="17" ry="7" fill="none" stroke="#F472B6" strokeWidth="1.8" transform="rotate(24 0 -4)" />
            <circle cx="19" cy="-10" r="4" fill="#38BDF8" stroke="#1C1917" strokeWidth="1.6" />
            <circle cx="-16" cy="2" r="3.5" fill="#FB7185" stroke="#1C1917" strokeWidth="1.6" />
          </g>
          <circle cx="0" cy="-4" r="7.5" fill="#FDE047" stroke="#1C1917" strokeWidth="2" className="qv-room-glow" />
        </g>
      );
    default:
      return null;
  }
}

export const CritterRoomBackdrop: React.FC<{
  themeId: CritterRoomThemeId;
  decorIds?: string[];
  cozyLights?: boolean;
  partyMode?: boolean;
}> = ({ themeId, decorIds = [], cozyLights = false, partyMode = false }) => {
  const uid = useId().replace(/:/g, '');
  const activeDecorItems = ROOM_DECOR_ITEMS.filter((d) => decorIds.includes(d.id));

  const id = (suffix: string) => `${uid}-${suffix}`;

  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        {/* Shared soft light & shadow gradients (strictly useId()-isolated) */}
        <linearGradient id={id('cafe-wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF5F8" />
          <stop offset="100%" stopColor="#FFE4EF" />
        </linearGradient>
        <linearGradient id={id('cafe-floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F5C97B" />
        </linearGradient>
        <linearGradient id={id('cafe-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={cozyLights ? '#312E81' : '#BAE6FD'} />
          <stop offset="100%" stopColor={cozyLights ? '#6D28D9' : '#FFF1F5'} />
        </linearGradient>

        <linearGradient id={id('attic-wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#17153B" />
          <stop offset="100%" stopColor="#2E236C" />
        </linearGradient>
        <linearGradient id={id('attic-floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B2F7F" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>

        <linearGradient id={id('beach-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={cozyLights ? '#7C2D12' : '#FDE68A'} />
          <stop offset="55%" stopColor={cozyLights ? '#C2410C' : '#FDBA74'} />
          <stop offset="100%" stopColor="#FB7185" />
        </linearGradient>
        <linearGradient id={id('beach-sea')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id={id('beach-sand')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#FCD34D" />
        </linearGradient>

        <linearGradient id={id('tree-wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id={id('tree-floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>

        <linearGradient id={id('sakura-wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF8" />
          <stop offset="100%" stopColor="#FEF3C7" />
        </linearGradient>
        <linearGradient id={id('sakura-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={cozyLights ? '#4C1D95' : '#BAE6FD'} />
          <stop offset="100%" stopColor={cozyLights ? '#BE185D' : '#FCE7F3'} />
        </linearGradient>

        <linearGradient id={id('castle-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={cozyLights ? '#312E81' : '#EDE9FE'} />
          <stop offset="60%" stopColor={cozyLights ? '#6D28D9' : '#E0F2FE'} />
          <stop offset="100%" stopColor="#FCE7F3" />
        </linearGradient>

        <linearGradient id={id('coral-wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0D9488" />
          <stop offset="60%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#115E59" />
        </linearGradient>
        <linearGradient id={id('coral-floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>

        <linearGradient id={id('igloo-wall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#F0F9FF" />
        </linearGradient>

        <radialGradient id={id('warm-halo')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>

        <clipPath id={id('clip-arch')}>
          <path d="M320 190 L320 112 A80 62 0 0 1 480 112 L480 190 Z" />
        </clipPath>
        <clipPath id={id('clip-circle')}>
          <circle cx="400" cy="118" r="66" />
        </clipPath>
        <clipPath id={id('clip-sakura')}>
          <circle cx="400" cy="120" r="69" />
        </clipPath>
        <clipPath id={id('clip-coral')}>
          <path d="M312 192 L312 114 A88 68 0 0 1 488 114 L488 192 Z" />
        </clipPath>
        <clipPath id={id('clip-igloo')}>
          <path d="M316 190 L316 112 A84 62 0 0 1 484 112 L484 190 Z" />
        </clipPath>
      </defs>

      {/* ═══════════ 1. STRAWBERRY BOBA CAFÉ ═══════════ */}
      {themeId === 'strawberry-cafe' && (
        <g>
          <rect width="800" height="274" fill={`url(#${id('cafe-wall')})`} />
          {[0, 80, 160, 240, 320, 400, 480, 560, 640, 720].map((x) => (
            <rect key={x} x={x} y="0" width="38" height="270" fill="#FBCFE8" fillOpacity="0.34" />
          ))}
          {/* Wainscoting molding */}
          <rect x="0" y="218" width="800" height="54" fill="#FFFDF8" />
          <line x1="0" y1="218" x2="800" y2="218" stroke="#F9A8D4" strokeWidth="4" />
          {[40, 120, 200, 280, 520, 600, 680, 760].map((x) => (
            <rect key={x} x={x - 24} y="228" width="48" height="34" rx="5" fill="#FFF1F5" stroke="#FBCFE8" strokeWidth="2" />
          ))}

          {/* Arched Café Window with drifting clouds & curtains */}
          <path d="M320 190 L320 112 A80 62 0 0 1 480 112 L480 190 Z" fill={`url(#${id('cafe-sky')})`} />
          <g clipPath={`url(#${id('clip-arch')})`}>
            <g className="qv-room-drift">
              <ellipse cx="362" cy="100" rx="22" ry="11" fill="#FFFFFF" opacity="0.9" />
              <circle cx="352" cy="96" r="10" fill="#FFFFFF" opacity="0.9" />
              <circle cx="372" cy="95" r="11" fill="#FFFFFF" opacity="0.9" />
              <ellipse cx="446" cy="126" rx="18" ry="9" fill="#FFFFFF" opacity="0.85" />
              <circle cx="440" cy="122" r="8" fill="#FFFFFF" opacity="0.85" />
            </g>
            {cozyLights && (
              <g className="qv-room-twinkle">
                <circle cx="365" cy="92" r="3" fill="#FDE047" />
                <circle cx="436" cy="98" r="2.5" fill="#FDE047" />
                <circle cx="404" cy="78" r="3.5" fill="#FEF08A" />
              </g>
            )}
            {/* Specular window sheen */}
            <polygon points="326,64 358,64 334,186 318,186" fill="#FFFFFF" opacity="0.22" />
            {/* Soft tied pink curtains */}
            <path d="M320 50 Q346 105 320 156 L320 50 Z" fill="#F9A8D4" opacity="0.85" />
            <path d="M480 50 Q454 105 480 156 L480 50 Z" fill="#F9A8D4" opacity="0.85" />
          </g>
          <path d="M320 190 L320 112 A80 62 0 0 1 480 112 L480 190 Z" fill="none" stroke="#F472B6" strokeWidth="8" />
          <line x1="400" y1="54" x2="400" y2="190" stroke="#F9A8D4" strokeWidth="4.5" />
          <line x1="320" y1="130" x2="480" y2="130" stroke="#F9A8D4" strokeWidth="4.5" />

          {/* Hanging Café Pendant Lamps (swaying + glowing) */}
          {[220, 580].map((lx, i) => (
            <g key={lx} transform={`translate(${lx}, 42)`}>
              <g className="qv-room-sway" style={{ animationDelay: `${i * 1.1}s` }}>
                <line x1="0" y1="0" x2="0" y2="30" stroke="#92400E" strokeWidth="2.2" />
                <circle cx="0" cy="40" r={cozyLights ? 34 : 20} fill={`url(#${id('warm-halo')})`} className="qv-room-glow" />
                <path d="M-16 38 Q0 22 16 38 Z" fill="#F472B6" stroke="#BE185D" strokeWidth="2" />
                <circle cx="0" cy="40" r="5" fill="#FEF08A" />
              </g>
            </g>
          ))}

          {/* Scalloped Café Awning */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <path
              key={i}
              d={`M ${i * 80} 0 L ${(i + 1) * 80} 0 L ${(i + 1) * 80} 38 Q ${i * 80 + 40} 54 ${i * 80} 38 Z`}
              fill={i % 2 === 0 ? '#F472B6' : '#FFFDF8'}
              stroke="#EC4899"
              strokeWidth="2"
            />
          ))}

          {/* Floating sweet café sparkles */}
          {[
            [116, 86, '0s'],
            [688, 92, '1.2s'],
            [295, 76, '0.7s'],
            [508, 82, '1.8s'],
          ].map(([x, y, d], i) => (
            <circle
              key={i}
              cx={x as number}
              cy={y as number}
              r="4.5"
              fill="#F472B6"
              opacity="0.6"
              className="qv-room-bubble"
              style={{ animationDelay: d as string }}
            />
          ))}

          {/* 3D Display Shelves with drop shadows & brackets */}
          <rect x="44" y="196" width="225" height="7" rx="3.5" fill="#DB2777" opacity="0.14" />
          <rect x="531" y="196" width="225" height="7" rx="3.5" fill="#DB2777" opacity="0.14" />
          <rect x="44" y="182" width="225" height="16" rx="8" fill="#FDBA74" stroke="#C2410C" strokeWidth="2.5" />
          <rect x="531" y="182" width="225" height="16" rx="8" fill="#FDBA74" stroke="#C2410C" strokeWidth="2.5" />
          <rect x="275" y="186" width="250" height="14" rx="7" fill="#FBCFE8" stroke="#DB2777" strokeWidth="2.5" />
          {[76, 236, 563, 723].map((bx) => (
            <path key={bx} d={`M${bx} 198 L${bx} 214 L${bx + 12} 198 Z`} fill="#C2410C" opacity="0.7" />
          ))}

          {/* Warm Wooden Floor with Plank Seams */}
          <rect x="0" y="270" width="800" height="180" fill={`url(#${id('cafe-floor')})`} />
          <line x1="0" y1="270" x2="800" y2="270" stroke="#D97706" strokeWidth="4" />
          {[305, 345, 390, 430].map((py) => (
            <line key={py} x1="0" y1={py} x2="800" y2={py} stroke="#D97706" strokeWidth="1.2" opacity="0.28" />
          ))}

          {/* Cute Lace-Trimmed Strawberry Rug */}
          <ellipse cx="400" cy="372" rx="288" ry="54" fill="#92400E" opacity="0.12" />
          <ellipse cx="400" cy="368" rx="282" ry="52" fill="#FCE7F3" stroke="#F472B6" strokeWidth="5" strokeDasharray="12 7" />
          <ellipse cx="400" cy="368" rx="230" ry="37" fill="#FFFDF8" fillOpacity="0.82" />
          {/* Cute miniature strawberry print on rug */}
          {[220, 580].map((sx) => (
            <g key={sx} transform={`translate(${sx}, 368)`} opacity="0.55">
              <path d="M0 -6 Q7 -6 6 2 Q0 10 -6 2 Q-7 -6 0 -6 Z" fill="#FB7185" />
              <path d="M-4 -6 L0 -10 L4 -6 Z" fill="#34D399" />
            </g>
          ))}
        </g>
      )}

      {/* ═══════════ 2. STARLIGHT ATTIC ═══════════ */}
      {themeId === 'starlight-attic' && (
        <g>
          <rect width="800" height="274" fill={`url(#${id('attic-wall')})`} />
          {/* Wooden attic rafters */}
          <polygon points="0,0 130,0 0,92" fill="#312E81" stroke="#4F46E5" strokeWidth="2.5" />
          <polygon points="800,0 670,0 800,92" fill="#312E81" stroke="#4F46E5" strokeWidth="2.5" />

          {/* Twinkling animated starfield */}
          {[
            [68, 58, 3.2, '0s'],
            [142, 84, 2.5, '0.7s'],
            [248, 48, 3.6, '1.3s'],
            [560, 54, 3.2, '0.4s'],
            [668, 78, 2.6, '1.7s'],
            [738, 48, 3.6, '0.9s'],
            [196, 128, 2.2, '1.5s'],
            [610, 120, 2.4, '0.2s'],
            [295, 72, 2.8, '2.1s'],
            [505, 86, 2.6, '1.1s'],
          ].map(([cx, cy, r, delay], idx) => (
            <circle
              key={idx}
              cx={cx as number}
              cy={cy as number}
              r={r as number}
              fill="#FDE047"
              className="qv-room-twinkle"
              style={{ animationDelay: delay as string }}
            />
          ))}

          {/* Round Observatory Moon Window with Shooting Star! */}
          <circle cx="400" cy="118" r="78" fill={`url(#${id('warm-halo')})`} opacity="0.28" className="qv-room-glow" />
          <circle cx="400" cy="118" r="68" fill="#1E1B4B" stroke="#A5B4FC" strokeWidth="8" />
          <g clipPath={`url(#${id('clip-circle')})`}>
            <circle cx="400" cy="118" r="68" fill="#0F172A" />
            <circle cx="358" cy="96" r="2.2" fill="#FEF08A" className="qv-room-twinkle" />
            <circle cx="442" cy="144" r="2" fill="#93C5FD" className="qv-room-twinkle" style={{ animationDelay: '0.8s' }} />
            {/* Animated Shooting Star streak */}
            <g className="qv-room-shoot">
              <line x1="362" y1="86" x2="398" y2="104" stroke="#FEF08A" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
              <circle cx="398" cy="104" r="3.8" fill="#FFFFFF" />
            </g>
            {/* Glowing Crescent Moon */}
            <path d="M394 74 A36 36 0 1 0 440 126 A28 28 0 1 1 394 74 Z" fill="#FDE047" />
            <circle cx="392" cy="112" r="5" fill="#F59E0B" opacity="0.25" />
          </g>
          <circle cx="400" cy="118" r="68" fill="none" stroke="#C7D2FE" strokeWidth="7" />

          {/* Glowing Fairy Light Garlands */}
          <path d="M0 32 Q200 72 400 32 Q600 72 800 32" stroke="#C7D2FE" strokeWidth="2.2" fill="none" />
          {[84, 174, 264, 536, 626, 716].map((x, i) => (
            <g key={x} className="qv-room-twinkle" style={{ animationDelay: `${i * 0.45}s` }}>
              <circle cx={x} cy={50} r="14" fill={`url(#${id('warm-halo')})`} />
              <circle cx={x} cy={50} r="5.5" fill="#FEF08A" />
            </g>
          ))}

          {/* Floating Moon Shelves with Soft Shadow */}
          <rect x="46" y="196" width="224" height="6" rx="3" fill="#0F172A" opacity="0.35" />
          <rect x="530" y="196" width="224" height="6" rx="3" fill="#0F172A" opacity="0.35" />
          <rect x="46" y="182" width="224" height="15" rx="7.5" fill="#4338CA" stroke="#A5B4FC" strokeWidth="2.5" />
          <rect x="530" y="182" width="224" height="15" rx="7.5" fill="#4338CA" stroke="#A5B4FC" strokeWidth="2.5" />
          <rect x="285" y="186" width="230" height="14" rx="7" fill="#3730A3" stroke="#818CF8" strokeWidth="2.5" />

          {/* Cozy Attic Floorboards */}
          <rect x="0" y="272" width="800" height="178" fill={`url(#${id('attic-floor')})`} />
          <line x1="0" y1="272" x2="800" y2="272" stroke="#818CF8" strokeWidth="4" />
          {[312, 358, 405].map((py) => (
            <line key={py} x1="0" y1={py} x2="800" y2={py} stroke="#A5B4FC" strokeWidth="1.2" opacity="0.2" />
          ))}

          {/* Constellation Star Rug */}
          <ellipse cx="400" cy="368" rx="285" ry="52" fill="#4338CA" stroke="#FDE047" strokeWidth="4" strokeDasharray="10 10" />
          <ellipse cx="400" cy="368" rx="220" ry="34" fill="#4F46E5" />
          <path d="M240 368 L280 356 L315 372 M485 372 L520 356 L560 368" stroke="#FDE047" strokeWidth="1.4" opacity="0.45" fill="none" />
        </g>
      )}

      {/* ═══════════ 3. SUNSET BOBA BEACH ═══════════ */}
      {themeId === 'boba-beach' && (
        <g>
          <rect width="800" height="190" fill={`url(#${id('beach-sky')})`} />
          {/* Pulsing Golden Sun */}
          <circle cx="400" cy="146" r="82" fill="#FEF08A" fillOpacity="0.28" className="qv-room-glow" />
          <circle cx="400" cy="146" r="54" fill="#FBBF24" />
          <circle cx="400" cy="146" r="44" fill="#FEF08A" opacity="0.4" />

          {/* Soaring Seagulls */}
          <g className="qv-room-drift" stroke="#9A3412" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.72">
            <path d="M236 62 Q244 54 252 62 Q260 54 268 62" />
            <path d="M532 76 Q539 69 546 76 Q553 69 560 76" />
          </g>

          {/* Swaying Palm Fronds on Top Corners */}
          <g transform="translate(24, 14)">
            <g className="qv-room-sway">
              <path d="M0 0 Q55 -8 102 26 Q54 18 0 10 Z" fill="#16A34A" />
              <path d="M0 4 Q42 22 72 64 Q36 42 0 14 Z" fill="#15803D" />
            </g>
          </g>
          <g transform="translate(776, 14)">
            <g className="qv-room-sway" style={{ animationDelay: '1.2s' }}>
              <path d="M0 0 Q-55 -8 -102 26 Q-54 18 0 10 Z" fill="#16A34A" />
              <path d="M0 4 Q-42 22 -72 64 Q-36 42 0 14 Z" fill="#15803D" />
            </g>
          </g>

          {/* Shimmering Gliding Ocean Waves */}
          <rect y="180" width="800" height="94" fill={`url(#${id('beach-sea')})`} />
          <path d="M-40 205 Q60 190 160 205 T360 205 T560 205 T760 205 T860 205" stroke="#E0F2FE" strokeWidth="5" fill="none" className="qv-room-wave" />
          <path d="M-40 242 Q80 228 200 242 T440 242 T680 242 T860 242" stroke="#BAE6FD" strokeWidth="4" fill="none" className="qv-room-wave" style={{ animationDelay: '1.5s' }} />

          {/* Wooden Pier Deck Shelves */}
          <rect x="44" y="182" width="225" height="16" rx="8" fill="#D97706" stroke="#78350F" strokeWidth="2.5" />
          <rect x="531" y="182" width="225" height="16" rx="8" fill="#D97706" stroke="#78350F" strokeWidth="2.5" />
          <rect x="282" y="186" width="236" height="14" rx="7" fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" />

          {/* Golden Beach Sand & Foam Shoreline */}
          <rect y="272" width="800" height="178" fill={`url(#${id('beach-sand')})`} />
          <path d="M0 272 Q200 258 400 272 T800 272 L800 294 L0 294 Z" fill="#FFFBEB" opacity="0.8" />
          {/* Cute little starfish on sand */}
          <polygon points="88,308 92,316 100,316 94,321 96,329 88,324 80,329 82,321 76,316 84,316" fill="#FB7185" opacity="0.7" />

          {/* Striped Beach Cabana Mat */}
          <rect x="115" y="324" width="570" height="96" rx="26" fill="#B45309" opacity="0.16" />
          <rect x="115" y="320" width="570" height="96" rx="26" fill="#FB923C" stroke="#EA580C" strokeWidth="4" />
          <rect x="155" y="334" width="490" height="68" rx="18" fill="#FFF7ED" />
          <line x1="155" y1="356" x2="645" y2="356" stroke="#FDBA74" strokeWidth="8" />
          <line x1="155" y1="380" x2="645" y2="380" stroke="#38BDF8" strokeWidth="8" />
        </g>
      )}

      {/* ═══════════ 4. FAIRY TREEHOUSE ═══════════ */}
      {themeId === 'fairy-treehouse' && (
        <g>
          <rect width="800" height="450" fill="#D1FAE5" />
          {/* Swaying Leafy Forest Canopy */}
          <g className="qv-room-sway" style={{ animationDuration: '6s' }}>
            <circle cx="80" cy="30" r="76" fill="#34D399" />
            <circle cx="210" cy="18" r="64" fill="#10B981" />
            <circle cx="590" cy="18" r="68" fill="#10B981" />
            <circle cx="725" cy="32" r="78" fill="#34D399" />
          </g>
          {/* Treehouse Timber Walls */}
          <rect x="26" y="74" width="748" height="202" rx="24" fill={`url(#${id('tree-wall')})`} stroke="#92400E" strokeWidth="6" />
          {[116, 158, 224].map((wy) => (
            <line key={wy} x1="32" y1={wy} x2="768" y2={wy} stroke="#D97706" strokeWidth="1.2" opacity="0.22" />
          ))}

          {/* Hanging Ivy Vines (swaying gently) */}
          {[286, 514].map((vx, i) => (
            <g key={vx} transform={`translate(${vx}, 76)`}>
              <g className="qv-room-sway" style={{ animationDelay: `${i * 0.9}s` }}>
                <path d="M0 0 Q6 24 -4 48 Q4 66 -2 82" stroke="#16A34A" strokeWidth="2.5" fill="none" />
                <ellipse cx="-6" cy="24" rx="7" ry="4" fill="#34D399" />
                <ellipse cx="6" cy="46" rx="7" ry="4" fill="#10B981" />
                <ellipse cx="-5" cy="68" rx="6" ry="3.5" fill="#34D399" />
              </g>
            </g>
          ))}

          {/* Round Woodland Window with Sunbeam */}
          <circle cx="400" cy="134" r="54" fill={cozyLights ? '#1E3A8A' : '#A7F3D0'} stroke="#059669" strokeWidth="7" />
          <polygon points="366,118 436,118 474,268 326,268" fill="#FEF08A" opacity={cozyLights ? '0.08' : '0.22'} />
          <circle cx="384" cy="122" r="10" fill="#6EE7B7" opacity="0.8" />
          <circle cx="418" cy="144" r="14" fill="#34D399" opacity="0.7" />

          {/* Glowing Floating Forest Fireflies! */}
          {[
            [120, 120, '0s'],
            [250, 98, '1.1s'],
            [548, 108, '0.6s'],
            [682, 128, '1.8s'],
            [400, 96, '2.2s'],
          ].map(([fx, fy, d], i) => (
            <g key={i} className="qv-room-bubble" style={{ animationDelay: d as string }}>
              <circle cx={fx as number} cy={fy as number} r="10" fill={`url(#${id('warm-halo')})`} />
              <circle cx={fx as number} cy={fy as number} r="3.2" fill="#FEF08A" />
            </g>
          ))}

          {/* Carved Branch Shelves */}
          <rect x="46" y="182" width="224" height="16" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
          <rect x="530" y="182" width="224" height="16" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
          <rect x="284" y="186" width="232" height="14" rx="7" fill="#D97706" stroke="#78350F" strokeWidth="2.5" />

          {/* Mossy Meadow Floor */}
          <rect y="272" width="800" height="178" fill={`url(#${id('tree-floor')})`} />
          <line x1="0" y1="272" x2="800" y2="272" stroke="#059669" strokeWidth="4" />

          {/* Blooming Flower Meadow Rug */}
          <ellipse cx="400" cy="368" rx="284" ry="52" fill="#ECFDF5" stroke="#10B981" strokeWidth="5" />
          {[
            [172, 370, '#FDE047'],
            [628, 370, '#F9A8D4'],
            [400, 330, '#FDE047'],
            [284, 398, '#93C5FD'],
            [516, 398, '#FDA4AF'],
          ].map(([cx, cy, c], i) => (
            <g key={i} transform={`translate(${cx}, ${cy})`}>
              <circle cx="0" cy="0" r="8" fill={c as string} />
              <circle cx="0" cy="0" r="3" fill="#FFFFFF" />
            </g>
          ))}
        </g>
      )}

      {/* ═══════════ 5. SAKURA TEAHOUSE ═══════════ */}
      {themeId === 'sakura-teahouse' && (
        <g>
          <rect width="800" height="274" fill={`url(#${id('sakura-wall')})`} />
          {/* Cedar Wooden Beams */}
          <rect x="0" y="0" width="800" height="22" fill="#92400E" />
          <rect x="0" y="22" width="20" height="250" fill="#B45309" />
          <rect x="780" y="22" width="20" height="250" fill="#B45309" />

          {/* Shoji Lattice Side Panels with Warm Glow */}
          {[52, 628].map((sx) => (
            <g key={sx}>
              <rect x={sx} y="48" width="120" height="120" fill={cozyLights ? '#FEF3C7' : '#FFFDF8'} stroke="#D97706" strokeWidth="4" />
              <line x1={sx + 60} y1="48" x2={sx + 60} y2="168" stroke="#D97706" strokeWidth="2.5" />
              <line x1={sx} y1="108" x2={sx + 120} y2="108" stroke="#D97706" strokeWidth="2.5" />
            </g>
          ))}

          {/* Round Marumado Window with Cherry Blossoms & Falling Petals */}
          <circle cx="400" cy="120" r="72" fill={`url(#${id('sakura-sky')})`} />
          <g clipPath={`url(#${id('clip-sakura')})`}>
            <path d="M334 114 Q378 96 426 118 Q448 128 468 104" stroke="#78350F" strokeWidth="5.5" fill="none" strokeLinecap="round" />
            {[
              [364, 102, 14],
              [394, 96, 16],
              [424, 114, 15],
              [448, 102, 13],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#FBCFE8" stroke="#F472B6" strokeWidth="1.8" />
            ))}
            {/* Gently Falling Sakura Petals inside window */}
            {[
              [356, 126, '0s'],
              [404, 116, '1.4s'],
              [438, 128, '2.6s'],
            ].map(([px, py, d], i) => (
              <ellipse
                key={i}
                cx={px as number}
                cy={py as number}
                rx="4.5"
                ry="2.6"
                fill="#F472B6"
                className="qv-room-petal"
                style={{ animationDelay: d as string }}
              />
            ))}
          </g>
          <circle cx="400" cy="120" r="72" fill="none" stroke="#92400E" strokeWidth="9" />

          {/* Swaying Japanese Glass Wind Chime (Fūrin) */}
          <g transform="translate(274, 22)">
            <g className="qv-room-sway">
              <line x1="0" y1="0" x2="0" y2="20" stroke="#78350F" strokeWidth="1.8" />
              <circle cx="0" cy="28" r="10" fill="#BAE6FD" fillOpacity="0.75" stroke="#0284C7" strokeWidth="1.8" />
              <rect x="-4" y="42" width="8" height="22" rx="2" fill="#FBCFE8" stroke="#EC4899" strokeWidth="1.2" />
            </g>
          </g>

          {/* Drifting Sakura Petals in the Room */}
          {[
            [194, 86, '0.4s'],
            [560, 74, '2.0s'],
            [642, 114, '3.1s'],
          ].map(([px, py, d], i) => (
            <ellipse
              key={i}
              cx={px as number}
              cy={py as number}
              rx="5"
              ry="3"
              fill="#F9A8D4"
              className="qv-room-petal"
              style={{ animationDelay: d as string }}
            />
          ))}

          {/* Cedar Display Shelves */}
          <rect x="44" y="182" width="225" height="16" rx="6" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
          <rect x="531" y="182" width="225" height="16" rx="6" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
          <rect x="278" y="186" width="244" height="14" rx="6" fill="#D97706" stroke="#78350F" strokeWidth="2.5" />

          {/* Stitched Tatami Floor */}
          <rect y="272" width="800" height="178" fill="#DCFCE7" />
          <line x1="0" y1="272" x2="800" y2="272" stroke="#15803D" strokeWidth="5" />
          <line x1="266" y1="272" x2="266" y2="450" stroke="#16A34A" strokeWidth="5" opacity="0.55" />
          <line x1="534" y1="272" x2="534" y2="450" stroke="#16A34A" strokeWidth="5" opacity="0.55" />

          {/* Sakura Blossom Rug */}
          <ellipse cx="400" cy="368" rx="284" ry="52" fill="#FCE7F3" stroke="#EC4899" strokeWidth="5" />
          <ellipse cx="400" cy="368" rx="236" ry="36" fill="#FFF1F2" />
        </g>
      )}

      {/* ═══════════ 6. RAINBOW CLOUD CASTLE ═══════════ */}
      {themeId === 'rainbow-cloud-castle' && (
        <g>
          <rect width="800" height="274" fill={`url(#${id('castle-sky')})`} />
          {/* Shimmering 5-Band Rainbow Arch */}
          <g className="qv-room-glow">
            <path d="M120 260 A280 220 0 0 1 680 260" fill="none" stroke="#FDA4AF" strokeWidth="18" />
            <path d="M138 260 A262 204 0 0 1 662 260" fill="none" stroke="#FDE047" strokeWidth="18" />
            <path d="M156 260 A244 188 0 0 1 644 260" fill="none" stroke="#86EFAC" strokeWidth="18" />
            <path d="M174 260 A226 172 0 0 1 626 260" fill="none" stroke="#93C5FD" strokeWidth="18" />
            <path d="M192 260 A208 156 0 0 1 608 260" fill="none" stroke="#DDD6FE" strokeWidth="18" />
          </g>

          {/* Drifting Fluffy Sky Clouds */}
          <g className="qv-room-drift">
            <ellipse cx="268" cy="86" rx="30" ry="14" fill="#FFFFFF" opacity="0.92" />
            <circle cx="256" cy="80" r="13" fill="#FFFFFF" />
            <circle cx="280" cy="79" r="14" fill="#FFFFFF" />
            <ellipse cx="534" cy="96" rx="28" ry="13" fill="#FFFFFF" opacity="0.9" />
            <circle cx="524" cy="90" r="12" fill="#FFFFFF" />
            <circle cx="546" cy="90" r="13" fill="#FFFFFF" />
          </g>

          {/* Twin Fairytale Castle Turrets with Fluttering Flags */}
          {[
            [64, 94],
            [676, 706],
          ].map(([rx, cx], idx) => (
            <g key={rx}>
              <rect x={rx} y="92" width="60" height="90" fill="#FFFFFF" stroke="#A78BFA" strokeWidth="3" />
              <rect x={cx - 8} y="114" width="16" height="24" rx="8" fill="#C4B5FD" />
              <polygon
                points={`${rx - 8},92 ${cx},38 ${rx + 68},92`}
                fill="#F472B6"
                stroke="#7C3AED"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <g transform={`translate(${cx}, 22)`}>
                <g className="qv-room-sway" style={{ animationDelay: `${idx * 0.8}s` }}>
                  <line x1="0" y1="0" x2="0" y2="18" stroke="#7C3AED" strokeWidth="2.2" />
                  <polygon points="0,0 20,6 0,12" fill="#FDE047" stroke="#D97706" strokeWidth="1.2" />
                </g>
              </g>
            </g>
          ))}

          {/* Twinkling Castle Stardust */}
          {[
            [340, 126, '0s'],
            [460, 122, '0.9s'],
            [400, 90, '1.6s'],
          ].map(([sx, sy, d], i) => (
            <polygon
              key={i}
              points={`${sx},${(sy as number) - 7} ${(sx as number) + 2},${(sy as number) - 2} ${(sx as number) + 7},${sy} ${(sx as number) + 2},${(sy as number) + 2} ${sx},${(sy as number) + 7} ${(sx as number) - 2},${(sy as number) + 2} ${(sx as number) - 7},${sy} ${(sx as number) - 2},${(sy as number) - 2}`}
              fill="#FDE047"
              className="qv-room-twinkle"
              style={{ animationDelay: d as string }}
            />
          ))}

          {/* Fluffy Cloud Shelves */}
          <rect x="44" y="182" width="225" height="18" rx="9" fill="#FFFFFF" stroke="#A78BFA" strokeWidth="2.8" />
          <rect x="531" y="182" width="225" height="18" rx="9" fill="#FFFFFF" stroke="#A78BFA" strokeWidth="2.8" />
          <rect x="278" y="186" width="244" height="16" rx="8" fill="#FFFFFF" stroke="#EC4899" strokeWidth="2.8" />

          {/* Cloud Meadow Floor */}
          <rect y="272" width="800" height="178" fill="#EDE9FE" />
          <path d="M0 274 Q80 250 160 274 T320 274 T480 274 T640 274 T800 274 L800 296 L0 296 Z" fill="#FFFFFF" />

          {/* Starry Cloud Carpet */}
          <ellipse cx="400" cy="368" rx="286" ry="52" fill="#FDF2F8" stroke="#A855F7" strokeWidth="5" strokeDasharray="12 8" />
          <ellipse cx="400" cy="368" rx="224" ry="34" fill="#FFFFFF" />
        </g>
      )}

      {/* ═══════════ 7. CORAL PEARL PALACE ═══════════ */}
      {themeId === 'coral-pearl-palace' && (
        <g>
          <rect width="800" height="274" fill={`url(#${id('coral-wall')})`} />
          {/* Shimmering Underwater Caustic Light Beams */}
          <g className="qv-room-glow">
            <polygon points="170,0 265,0 330,270 130,270" fill="#99F6E4" fillOpacity="0.14" />
            <polygon points="475,0 585,0 660,270 455,270" fill="#99F6E4" fillOpacity="0.14" />
          </g>

          {/* Swaying Sea Kelp on Left & Right Walls */}
          {[32, 768].map((kx, i) => (
            <path
              key={kx}
              d={`M${kx} 272 Q${kx + (i === 0 ? 18 : -18)} 210 ${kx} 150 Q${kx + (i === 0 ? -14 : 14)} 102 ${kx} 64`}
              stroke="#5EEAD4"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
              opacity="0.45"
              className="qv-room-sway"
              style={{ animationDelay: `${i * 1.4}s` }}
            />
          ))}

          {/* Giant Pearl Arch Window with Swimming Little Fish! */}
          <path d="M312 192 L312 114 A88 68 0 0 1 488 114 L488 192 Z" fill="#164E63" />
          <g clipPath={`url(#${id('clip-coral')})`}>
            <g className="qv-room-drift">
              {/* Cute swimming tropical clownfish */}
              <ellipse cx="386" cy="122" rx="14" ry="8" fill="#FB923C" />
              <polygon points="370,122 360,115 360,129" fill="#F97316" />
              <rect x="382" y="114" width="4.5" height="16" fill="#FFFFFF" />
              <circle cx="394" cy="120" r="1.8" fill="#1C1917" />
              {/* Second tiny blue fish */}
              <ellipse cx="436" cy="146" rx="10" ry="6" fill="#38BDF8" />
              <polygon points="446,146 454,141 454,151" fill="#0EA5E9" />
              <circle cx="431" cy="145" r="1.4" fill="#1C1917" />
            </g>
          </g>
          <path d="M312 192 L312 114 A88 68 0 0 1 488 114 L488 192 Z" fill="none" stroke="#99F6E4" strokeWidth="8" />
          {[332, 366, 400, 434, 468].map((x, idx) => (
            <circle key={idx} cx={x} cy={idx === 2 ? 50 : idx === 1 || idx === 3 ? 60 : 82} r="7" fill="#FFFDF8" />
          ))}

          {/* Continuously Rising Translucent Pearl Bubbles */}
          {[
            [92, 92, 9, '0s'],
            [116, 122, 6, '1.2s'],
            [698, 88, 10, '0.7s'],
            [676, 124, 6, '2.0s'],
            [400, 128, 7, '1.5s'],
            [250, 102, 5.5, '2.8s'],
          ].map(([cx, cy, r, d], i) => (
            <circle
              key={i}
              cx={cx as number}
              cy={cy as number}
              r={r as number}
              fill="#CCFBF1"
              fillOpacity="0.48"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              className="qv-room-bubble"
              style={{ animationDelay: d as string }}
            />
          ))}

          {/* Pearlescent Coral Shelves */}
          <rect x="44" y="182" width="225" height="16" rx="8" fill="#FB7185" stroke="#FFF1F2" strokeWidth="2.5" />
          <rect x="531" y="182" width="225" height="16" rx="8" fill="#FB7185" stroke="#FFF1F2" strokeWidth="2.5" />
          <rect x="278" y="186" width="244" height="14" rx="7" fill="#5EEAD4" stroke="#CCFBF1" strokeWidth="2.5" />

          {/* Aqua Palace Tile Floor */}
          <rect y="272" width="800" height="178" fill={`url(#${id('coral-floor')})`} />
          <line x1="0" y1="272" x2="800" y2="272" stroke="#99F6E4" strokeWidth="4" />

          {/* Shell Mosaic Rug */}
          <ellipse cx="400" cy="368" rx="286" ry="52" fill="#CCFBF1" stroke="#0F766E" strokeWidth="5" />
          <ellipse cx="400" cy="368" rx="228" ry="34" fill="#F0FDFA" />
        </g>
      )}

      {/* ═══════════ 8. WINTER COCOA IGLOO ═══════════ */}
      {themeId === 'winter-cocoa-igloo' && (
        <g>
          <rect width="800" height="274" fill={`url(#${id('igloo-wall')})`} />
          {/* Igloo Ice Block Seams with Frost Highlights */}
          {[70, 140, 210].map((y) => (
            <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="#7DD3FC" strokeWidth="2.8" opacity="0.65" />
          ))}
          {[100, 240, 560, 700].map((x) => (
            <g key={x} stroke="#7DD3FC" strokeWidth="2.2" opacity="0.45">
              <line x1={x} y1="0" x2={x} y2="70" />
              <line x1={x + 40} y1="70" x2={x + 40} y2="140" />
            </g>
          ))}

          {/* Aurora Night Sky Window with Undulating Northern Lights */}
          <path d="M316 190 L316 112 A84 62 0 0 1 484 112 L484 190 Z" fill="#0F172A" />
          <g clipPath={`url(#${id('clip-igloo')})`}>
            <g className="qv-room-wave">
              <path d="M296 114 Q355 82 405 108 T510 92" stroke="#34D399" strokeWidth="13" fill="none" strokeLinecap="round" opacity="0.72" />
              <path d="M306 132 Q368 108 424 130 T512 120" stroke="#A78BFA" strokeWidth="10" fill="none" strokeLinecap="round" opacity="0.68" />
            </g>
            <circle cx="352" cy="86" r="2.2" fill="#FFFFFF" className="qv-room-twinkle" />
            <circle cx="446" cy="88" r="2.5" fill="#FEF08A" className="qv-room-twinkle" style={{ animationDelay: '1s' }} />
          </g>
          <path d="M316 190 L316 112 A84 62 0 0 1 484 112 L484 190 Z" fill="none" stroke="#38BDF8" strokeWidth="8" />

          {/* Gently Falling Animated Snowflakes */}
          {[
            [110, 58, '0s'],
            [220, 92, '1.4s'],
            [590, 84, '0.7s'],
            [700, 56, '2.2s'],
            [292, 66, '3.0s'],
          ].map(([cx, cy, d], i) => (
            <g
              key={i}
              stroke="#0EA5E9"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="qv-room-petal"
              style={{ animationDelay: d as string }}
            >
              <line x1={(cx as number) - 7} y1={cy as number} x2={(cx as number) + 7} y2={cy as number} />
              <line x1={cx as number} y1={(cy as number) - 7} x2={cx as number} y2={(cy as number) + 7} />
              <line x1={(cx as number) - 4.5} y1={(cy as number) - 4.5} x2={(cx as number) + 4.5} y2={(cy as number) + 4.5} />
              <line x1={(cx as number) - 4.5} y1={(cy as number) + 4.5} x2={(cx as number) + 4.5} y2={(cy as number) - 4.5} />
            </g>
          ))}

          {/* Frosted Pine Shelves */}
          <rect x="44" y="182" width="225" height="16" rx="8" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <rect x="531" y="182" width="225" height="16" rx="8" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <rect x="278" y="186" width="244" height="14" rx="7" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />

          {/* Warm Cabin Wood Floor Inside Igloo */}
          <rect y="272" width="800" height="178" fill={`url(#${id('cafe-floor')})`} />
          <line x1="0" y1="272" x2="800" y2="272" stroke="#0284C7" strokeWidth="4" />

          {/* Cozy Cocoa Tartan Rug */}
          <ellipse cx="400" cy="368" rx="284" ry="52" fill="#FB7185" stroke="#9F1239" strokeWidth="5" />
          <ellipse cx="400" cy="368" rx="236" ry="36" fill="#FFF1F2" stroke="#F43F5E" strokeWidth="3" strokeDasharray="10 6" />
        </g>
      )}

      {/* Optional Free Animated Furniture & Decor Stickers Layer */}
      {activeDecorItems.length > 0 && (
        <g>
          {activeDecorItems.map((decor) => (
            <g key={decor.id} transform={`translate(${decor.x}, ${decor.y})`}>
              {renderDecorStickerSvg(decor.id)}
            </g>
          ))}
        </g>
      )}

      {/* Cozy Night Lights Ambiance Overlay (toggleable lamp mode!) */}
      {cozyLights && (
        <g pointerEvents="none">
          <rect width="800" height="450" fill="#1E1B4B" opacity="0.34" />
          <circle cx="400" cy="140" r="145" fill={`url(#${id('warm-halo')})`} opacity="0.45" className="qv-room-glow" />
          <circle cx="150" cy="290" r="95" fill={`url(#${id('warm-halo')})`} opacity="0.32" className="qv-room-glow" />
          <circle cx="650" cy="290" r="95" fill={`url(#${id('warm-halo')})`} opacity="0.32" className="qv-room-glow" />
        </g>
      )}

      {/* Party Dance Disco Spotlight Cones */}
      {partyMode && (
        <g pointerEvents="none" className="qv-room-glow">
          <polygon points="100,0 240,0 440,450 220,450" fill="#F472B6" opacity="0.16" />
          <polygon points="560,0 700,0 580,450 360,450" fill="#38BDF8" opacity="0.16" />
          <polygon points="340,0 460,0 540,450 260,450" fill="#FDE047" opacity="0.14" />
        </g>
      )}
    </svg>
  );
};
