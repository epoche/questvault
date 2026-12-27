import type { CritterRoomThemeId } from './types';

export const CRITTER_ROOM_MAX_DECOR = 6;

export interface CritterRoomThemeMeta {
  id: CritterRoomThemeId;
  name: string;
  zhName: string;
  emoji: string;
  accentHex: string;
  borderHex: string;
  badgeBg: string;
}

export const CRITTER_ROOM_THEMES: CritterRoomThemeMeta[] = [
  {
    id: 'strawberry-cafe',
    name: 'Strawberry Boba Café',
    zhName: '草莓珍珠咖啡廳',
    emoji: '🍓',
    accentHex: '#DB2777',
    borderHex: '#F9A8D4',
    badgeBg: '#FDF2F8',
  },
  {
    id: 'starlight-attic',
    name: 'Starlight Attic',
    zhName: '星光閣樓秘密基地',
    emoji: '🌙',
    accentHex: '#4F46E5',
    borderHex: '#A5B4FC',
    badgeBg: '#EEF2FF',
  },
  {
    id: 'boba-beach',
    name: 'Sunset Boba Beach',
    zhName: '夕陽珍珠海灘',
    emoji: '🏖️',
    accentHex: '#EA580C',
    borderHex: '#FDBA74',
    badgeBg: '#FFF7ED',
  },
  {
    id: 'fairy-treehouse',
    name: 'Fairy Treehouse',
    zhName: '奇幻森林樹屋',
    emoji: '🌿',
    accentHex: '#059669',
    borderHex: '#6EE7B7',
    badgeBg: '#ECFDF5',
  },
  {
    id: 'sakura-teahouse',
    name: 'Sakura Teahouse',
    zhName: '櫻花和室茶屋',
    emoji: '🌸',
    accentHex: '#EC4899',
    borderHex: '#FBCFE8',
    badgeBg: '#FDF2F8',
  },
  {
    id: 'rainbow-cloud-castle',
    name: 'Rainbow Cloud Castle',
    zhName: '雲端彩虹城堡',
    emoji: '🌈',
    accentHex: '#7C3AED',
    borderHex: '#DDD6FE',
    badgeBg: '#F5F3FF',
  },
  {
    id: 'coral-pearl-palace',
    name: 'Coral Pearl Palace',
    zhName: '深海珍珠宮殿',
    emoji: '🐚',
    accentHex: '#0D9488',
    borderHex: '#99F6E4',
    badgeBg: '#F0FDFA',
  },
  {
    id: 'winter-cocoa-igloo',
    name: 'Winter Cocoa Igloo',
    zhName: '冬日可可雪屋',
    emoji: '❄️',
    accentHex: '#0284C7',
    borderHex: '#BAE6FD',
    badgeBg: '#F0F9FF',
  },
];

export const VALID_CRITTER_ROOM_THEME_IDS: ReadonlySet<CritterRoomThemeId> = new Set(
  CRITTER_ROOM_THEMES.map((t) => t.id),
);

export interface RoomDecorItem {
  id: string;
  name: string;
  zhName: string;
  emoji: string;
  /** Center X in the 800x450 SVG coordinate space (chosen to avoid the 8 critter slots). */
  x: number;
  /** Center Y in the 800x450 SVG coordinate space (chosen to avoid the 8 critter slots). */
  y: number;
  /** Highlighted with a special golden Adventure Map crest once unlocked via 7-day full week. */
  adventureReward?: boolean;
}

/**
 * 16 cute original SVG furniture & decor stickers for My Critter Room (12 starter + 4 Phase 9B).
 * Coordinates are placed in open scenic zones clear of the 2.5D furniture critter slots.
 */
export const ROOM_DECOR_ITEMS: readonly RoomDecorItem[] = [
  { id: 'decor-boba-lamp', name: 'Boba Desk Lamp', zhName: '珍珠小檯燈', emoji: '🧋', x: 68, y: 168 },
  { id: 'decor-star-mobile', name: 'Starry Mobile', zhName: '星星吊飾', emoji: '⭐', x: 290, y: 52 },
  { id: 'decor-sakura-bonsai', name: 'Sakura Bonsai', zhName: '櫻花小盆栽', emoji: '🌸', x: 732, y: 166 },
  { id: 'decor-plush-cushion', name: 'Cloud Cushion', zhName: '雲朵抱枕', emoji: '☁️', x: 536, y: 420 },
  { id: 'decor-mini-bookshelf', name: 'Storybook Shelf', zhName: '迷你繪本架', emoji: '📚', x: 66, y: 294 },
  { id: 'decor-tea-set', name: 'Cozy Tea Set', zhName: '下午茶組', emoji: '🫖', x: 128, y: 182 },
  { id: 'decor-rainbow-banner', name: 'Rainbow Bunting', zhName: '彩虹掛旗', emoji: '🌈', x: 416, y: 46 },
  { id: 'decor-music-box', name: 'Star Music Box', zhName: '星星音樂盒', emoji: '🎵', x: 494, y: 162 },
  { id: 'decor-lantern-pair', name: 'Night Lanterns', zhName: '夜市小燈籠', emoji: '🏮', x: 566, y: 56 },
  { id: 'decor-shell-fountain', name: 'Pearl Shell Lamp', zhName: '珍珠貝殼燈', emoji: '🐚', x: 66, y: 354 },
  { id: 'decor-cocoa-mug', name: 'Warm Cocoa Mug', zhName: '熱可可杯', emoji: '☕', x: 648, y: 162 },
  { id: 'decor-flower-garland', name: 'Flower Garland', zhName: '四季花環', emoji: '💐', x: 424, y: 128 },
  {
    id: 'decor-golden-trophy',
    name: 'Golden Crown Trophy',
    zhName: '黃金皇冠獎盃',
    emoji: '🏆',
    x: 74,
    y: 56,
    adventureReward: true,
  },
  {
    id: 'decor-starlight-string',
    name: 'Rainbow Star Lights',
    zhName: '彩虹星星燈串',
    emoji: '🌟',
    x: 716,
    y: 56,
    adventureReward: true,
  },
  {
    id: 'decor-boba-bar',
    name: 'Mini Boba Bar',
    zhName: '迷你珍奶吧台',
    emoji: '🧋',
    x: 736,
    y: 416,
    adventureReward: true,
  },
  {
    id: 'decor-magic-orrery',
    name: 'Magic Star Orrery',
    zhName: '魔法星球儀',
    emoji: '🪐',
    x: 64,
    y: 414,
    adventureReward: true,
  },
];

export const VALID_ROOM_DECOR_IDS: ReadonlySet<string> = new Set(
  ROOM_DECOR_ITEMS.map((d) => d.id),
);

export const ADVENTURE_EXCLUSIVE_DECOR_IDS: ReadonlySet<string> = new Set(
  ROOM_DECOR_ITEMS.filter((d) => d.adventureReward).map((d) => d.id),
);

