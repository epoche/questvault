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

export interface RoomSlotAnchor {
  slotIndex: number;
  label: string;
  zhLabel: string;
  /** Center X (% inside the 16:9 2.5D diorama room stage). */
  leftPct: number;
  /** Center Y (% inside the 16:9 2.5D diorama room stage). */
  topPct: number;
  /** Perspective depth scale (back shelves slightly smaller, front floor slightly larger). */
  scale: number;
  surface: 'shelf' | 'counter' | 'bench' | 'table' | 'pouf' | 'rug' | 'floor';
}

export interface RoomWindowHotspot {
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
}

interface RoomLampGlow {
  cx: number;
  cy: number;
  r: number;
  kind: 'warm' | 'cool' | 'rose';
}

interface RoomDioramaMeta {
  imageUrl: string;
  fallbackBg: string;
  nightTint: string;
  windowHotspot: RoomWindowHotspot;
  nightLamps: readonly RoomLampGlow[];
  sunbeamPoints?: string;
  sunbeamColor?: string;
}

/**
 * Per-room 2.5D furniture slot anchors calibrated to each diorama's real shelves,
 * counters, window benches, tables, velvet poufs, and woven rugs.
 * All 8 spots per room maintain clear pairwise separation across mobile, iPad, and desktop.
 */
export const ROOM_SLOTS_BY_THEME: Record<CritterRoomThemeId, readonly RoomSlotAnchor[]> = {
  'strawberry-cafe': [
    { slotIndex: 0, label: 'Display Shelf', zhLabel: '原木展示架', leftPct: 26, topPct: 33, scale: 0.88, surface: 'shelf' },
    { slotIndex: 1, label: 'Boba Counter', zhLabel: '珍奶吧台', leftPct: 44, topPct: 48, scale: 0.92, surface: 'counter' },
    { slotIndex: 2, label: 'Sunny Window Seat', zhLabel: '陽光窗邊座', leftPct: 69, topPct: 52, scale: 0.9, surface: 'bench' },
    { slotIndex: 3, label: 'Sunny Corner', zhLabel: '粉牆暖木角', leftPct: 86, topPct: 72, scale: 0.98, surface: 'floor' },
    { slotIndex: 4, label: 'Café Floor', zhLabel: '吧台前地板', leftPct: 18, topPct: 76, scale: 1.04, surface: 'floor' },
    { slotIndex: 5, label: 'Lace Rug Left', zhLabel: '蕾絲地毯左', leftPct: 38, topPct: 77, scale: 1.04, surface: 'rug' },
    { slotIndex: 6, label: 'Lace Rug Front', zhLabel: '蕾絲地毯前', leftPct: 57, topPct: 78, scale: 1.04, surface: 'rug' },
    { slotIndex: 7, label: 'Pink Velvet Pouf', zhLabel: '粉色絲絨凳', leftPct: 72, topPct: 71, scale: 1.0, surface: 'pouf' },
  ],
  'starlight-attic': [
    { slotIndex: 0, label: 'Bookcase Perch', zhLabel: '星圖書櫃頂', leftPct: 21, topPct: 22, scale: 0.86, surface: 'shelf' },
    { slotIndex: 1, label: 'Moonlamp Desk', zhLabel: '月亮檯燈桌', leftPct: 43, topPct: 52, scale: 0.9, surface: 'counter' },
    { slotIndex: 2, label: 'Starlight Bench', zhLabel: '星空窗邊臥榻', leftPct: 66, topPct: 53, scale: 0.9, surface: 'bench' },
    { slotIndex: 3, label: 'Telescope Corner', zhLabel: '望遠鏡旁', leftPct: 87, topPct: 74, scale: 1.0, surface: 'floor' },
    { slotIndex: 4, label: 'Attic Study Floor', zhLabel: '書櫃前地板', leftPct: 25, topPct: 77, scale: 1.04, surface: 'floor' },
    { slotIndex: 5, label: 'Star Rug Left', zhLabel: '星座地毯左', leftPct: 44, topPct: 76, scale: 1.04, surface: 'rug' },
    { slotIndex: 6, label: 'Star Rug Front', zhLabel: '星座地毯前', leftPct: 58, topPct: 78, scale: 1.04, surface: 'rug' },
    { slotIndex: 7, label: 'Lavender Pouf', zhLabel: '薰衣草抱枕', leftPct: 74, topPct: 76, scale: 1.02, surface: 'pouf' },
  ],
  'boba-beach': [
    { slotIndex: 0, label: 'Driftwood Shelf', zhLabel: '漂流木貝殼架', leftPct: 27, topPct: 33, scale: 0.88, surface: 'shelf' },
    { slotIndex: 1, label: 'Bamboo Boba Bar', zhLabel: '竹編珍奶吧', leftPct: 43, topPct: 50, scale: 0.92, surface: 'counter' },
    { slotIndex: 2, label: 'Seaside Bench', zhLabel: '海景窗邊座', leftPct: 71, topPct: 54, scale: 0.9, surface: 'bench' },
    { slotIndex: 3, label: 'Golden Sand', zhLabel: '金色海灘沙', leftPct: 86, topPct: 77, scale: 1.04, surface: 'floor' },
    { slotIndex: 4, label: 'Beach Mat Left', zhLabel: '條紋海灘毯左', leftPct: 19, topPct: 77, scale: 1.04, surface: 'rug' },
    { slotIndex: 5, label: 'Beach Mat Right', zhLabel: '條紋海灘毯右', leftPct: 36, topPct: 78, scale: 1.04, surface: 'rug' },
    { slotIndex: 6, label: 'Surfboard Table', zhLabel: '衝浪板茶几', leftPct: 58, topPct: 66, scale: 0.96, surface: 'table' },
    { slotIndex: 7, label: 'Coral Beach Pouf', zhLabel: '珊瑚沙灘凳', leftPct: 71, topPct: 72, scale: 1.0, surface: 'pouf' },
  ],
  'fairy-treehouse': [
    { slotIndex: 0, label: 'Branch Shelf', zhLabel: '森林樹枝架', leftPct: 25, topPct: 30, scale: 0.88, surface: 'shelf' },
    { slotIndex: 1, label: 'Tree-Stump Desk', zhLabel: '樹幹手作桌', leftPct: 28, topPct: 54, scale: 0.92, surface: 'counter' },
    { slotIndex: 2, label: 'Window Nook Left', zhLabel: '樹洞窗邊座中', leftPct: 68, topPct: 54, scale: 0.9, surface: 'bench' },
    { slotIndex: 3, label: 'Window Nook Right', zhLabel: '樹洞窗邊座右', leftPct: 84, topPct: 62, scale: 0.94, surface: 'bench' },
    { slotIndex: 4, label: 'Mossy Floor', zhLabel: '苔蘚原木地', leftPct: 20, topPct: 77, scale: 1.04, surface: 'floor' },
    { slotIndex: 5, label: 'Daisy Rug Left', zhLabel: '雛菊地毯左', leftPct: 45, topPct: 77, scale: 1.04, surface: 'rug' },
    { slotIndex: 6, label: 'Toadstool Table', zhLabel: '原木小圓桌', leftPct: 58, topPct: 69, scale: 0.98, surface: 'table' },
    { slotIndex: 7, label: 'Sage Leaf Pouf', zhLabel: '鼠尾草圓凳', leftPct: 73, topPct: 76, scale: 1.02, surface: 'pouf' },
  ],
  'sakura-teahouse': [
    { slotIndex: 0, label: 'Cedar Tea Shelf', zhLabel: '雪杉茶具架', leftPct: 27, topPct: 30, scale: 0.88, surface: 'shelf' },
    { slotIndex: 1, label: 'Lantern Cabinet', zhLabel: '和紙燈籠櫃', leftPct: 30, topPct: 56, scale: 0.92, surface: 'counter' },
    { slotIndex: 2, label: 'Sakura Window Seat', zhLabel: '滿月櫻窗座', leftPct: 74, topPct: 55, scale: 0.9, surface: 'bench' },
    { slotIndex: 3, label: 'Tatami Corner', zhLabel: '和室榻榻米角', leftPct: 88, topPct: 74, scale: 1.0, surface: 'floor' },
    { slotIndex: 4, label: 'Shoji Tatami', zhLabel: '障子門前席', leftPct: 22, topPct: 77, scale: 1.04, surface: 'floor' },
    { slotIndex: 5, label: 'Blossom Cushion', zhLabel: '櫻花粉坐墊', leftPct: 51, topPct: 74, scale: 1.02, surface: 'pouf' },
    { slotIndex: 6, label: 'Chabudai Table', zhLabel: '和式矮茶几', leftPct: 64, topPct: 66, scale: 0.96, surface: 'table' },
    { slotIndex: 7, label: 'Matcha Cushion', zhLabel: '抹茶綠坐墊', leftPct: 75, topPct: 77, scale: 1.04, surface: 'pouf' },
  ],
  'rainbow-cloud-castle': [
    { slotIndex: 0, label: 'Palace Shelf', zhLabel: '宮廷星辰架', leftPct: 31, topPct: 32, scale: 0.88, surface: 'shelf' },
    { slotIndex: 1, label: 'Cloud Vanity', zhLabel: '雲朵雕花櫃', leftPct: 33, topPct: 52, scale: 0.92, surface: 'counter' },
    { slotIndex: 2, label: 'Rainbow Daybed', zhLabel: '彩虹貴妃窗榻', leftPct: 72, topPct: 55, scale: 0.9, surface: 'bench' },
    { slotIndex: 3, label: 'Cloud Arch Corner', zhLabel: '雲朵拱柱角', leftPct: 87, topPct: 74, scale: 1.0, surface: 'floor' },
    { slotIndex: 4, label: 'Marble Cloud Floor', zhLabel: '大理石雲地', leftPct: 19, topPct: 77, scale: 1.04, surface: 'floor' },
    { slotIndex: 5, label: 'Starry Rug Left', zhLabel: '彩虹星毯左', leftPct: 45, topPct: 77, scale: 1.04, surface: 'rug' },
    { slotIndex: 6, label: 'Pearl Tea Table', zhLabel: '珍珠金茶几', leftPct: 62, topPct: 67, scale: 0.96, surface: 'table' },
    { slotIndex: 7, label: 'Fluffy Cloud Pouf', zhLabel: '雪白雲朵凳', leftPct: 73, topPct: 77, scale: 1.04, surface: 'pouf' },
  ],
  'coral-pearl-palace': [
    { slotIndex: 0, label: 'Coral Reef Shelf', zhLabel: '珊瑚貝殼架', leftPct: 27, topPct: 33, scale: 0.88, surface: 'shelf' },
    { slotIndex: 1, label: 'Mother-of-Pearl Vanity', zhLabel: '珍珠母貝梳妝台', leftPct: 28, topPct: 57, scale: 0.92, surface: 'counter' },
    { slotIndex: 2, label: 'Clamshell Bench', zhLabel: '貝殼海底窗榻', leftPct: 71, topPct: 56, scale: 0.9, surface: 'bench' },
    { slotIndex: 3, label: 'Aqua Mosaic East', zhLabel: '海藍馬賽克右', leftPct: 86, topPct: 75, scale: 1.0, surface: 'floor' },
    { slotIndex: 4, label: 'Aqua Mosaic West', zhLabel: '海藍馬賽克左', leftPct: 20, topPct: 78, scale: 1.04, surface: 'floor' },
    { slotIndex: 5, label: 'Seafoam Rug', zhLabel: '海沫珍珠毯', leftPct: 51, topPct: 77, scale: 1.04, surface: 'rug' },
    { slotIndex: 6, label: 'Sand-Dollar Table', zhLabel: '海星貝殼茶几', leftPct: 63, topPct: 66, scale: 0.96, surface: 'table' },
    { slotIndex: 7, label: 'Coral Shell Pouf', zhLabel: '珊瑚粉圓凳', leftPct: 72, topPct: 76, scale: 1.02, surface: 'pouf' },
  ],
  'winter-cocoa-igloo': [
    { slotIndex: 0, label: 'Hearth Mantel', zhLabel: '暖磚壁爐架', leftPct: 37, topPct: 40, scale: 0.88, surface: 'shelf' },
    { slotIndex: 1, label: 'Hot Cocoa Bar', zhLabel: '熱可可吧台', leftPct: 18, topPct: 59, scale: 0.94, surface: 'counter' },
    { slotIndex: 2, label: 'Aurora Bench Left', zhLabel: '極光毛皮窗左', leftPct: 58, topPct: 54, scale: 0.9, surface: 'bench' },
    { slotIndex: 3, label: 'Aurora Bench Right', zhLabel: '極光毛皮窗右', leftPct: 84, topPct: 58, scale: 0.92, surface: 'bench' },
    { slotIndex: 4, label: 'Fireside Hearth', zhLabel: '壁爐取暖位', leftPct: 33, topPct: 76, scale: 1.04, surface: 'floor' },
    { slotIndex: 5, label: 'Tartan Rug Front', zhLabel: '蘇格蘭格紋毯', leftPct: 51, topPct: 78, scale: 1.04, surface: 'rug' },
    { slotIndex: 6, label: 'Pine Log Table', zhLabel: '原木點心桌', leftPct: 65, topPct: 68, scale: 0.96, surface: 'table' },
    { slotIndex: 7, label: 'Cable-Knit Pouf', zhLabel: '麻花針織凳', leftPct: 76, topPct: 76, scale: 1.02, surface: 'pouf' },
  ],
};

/** Per-theme coordinate overrides for decor items that would sit near a specific room's foreground furniture. */
const ROOM_DECOR_POSITION_OVERRIDES: Partial<
  Record<CritterRoomThemeId, Record<string, { x: number; y: number }>>
> = {
  'boba-beach': {
    'decor-boba-bar': { x: 736, y: 242 },
  },
  'starlight-attic': {
    'decor-paper-umbrella-lamp': { x: 244, y: 118 },
    'decor-coral-jelly-lamp': { x: 196, y: 170 },
  },
  'winter-cocoa-igloo': {
    'decor-strawberry-cake-case': { x: 404, y: 194 },
    'decor-record-player': { x: 192, y: 206 },
  },
};

export function getRoomDecorPosition(
  decor: Pick<RoomDecorItem, 'id' | 'x' | 'y'>,
  themeId: CritterRoomThemeId,
): { x: number; y: number } {
  const override = ROOM_DECOR_POSITION_OVERRIDES[themeId]?.[decor.id];
  return override ?? { x: decor.x, y: decor.y };
}

/**
 * Default 8 slot anchors (Strawberry Boba Café) preserved for backward compatibility.
 * Use `getRoomSlotPositions(themeId)` for theme-specific 2.5D furniture alignment.
 */
export const ROOM_SLOT_POSITIONS: readonly RoomSlotAnchor[] =
  ROOM_SLOTS_BY_THEME['strawberry-cafe'];

export function getRoomSlotPositions(themeId: CritterRoomThemeId): readonly RoomSlotAnchor[] {
  return ROOM_SLOTS_BY_THEME[themeId] ?? ROOM_SLOT_POSITIONS;
}

export const ROOM_DIORAMA_META: Record<CritterRoomThemeId, RoomDioramaMeta> = {
  'strawberry-cafe': {
    imageUrl: './art/rooms/strawberry-cafe.webp',
    fallbackBg: '#FCE7F3',
    nightTint: '#1E1B4B',
    windowHotspot: { leftPct: 72.5, topPct: 37, widthPct: 18, heightPct: 31 },
    sunbeamPoints: '520,85 650,85 450,410 270,410',
    sunbeamColor: '#FEF3C7',
    nightLamps: [
      { cx: 326, cy: 130, r: 105, kind: 'warm' },
      { cx: 580, cy: 170, r: 120, kind: 'cool' },
    ],
  },
  'starlight-attic': {
    imageUrl: './art/rooms/starlight-attic.webp',
    fallbackBg: '#1E1B4B',
    nightTint: '#0F172A',
    windowHotspot: { leftPct: 73, topPct: 39, widthPct: 19, heightPct: 32 },
    sunbeamPoints: '500,120 660,120 490,410 340,410',
    sunbeamColor: '#C7D2FE',
    nightLamps: [
      { cx: 286, cy: 236, r: 95, kind: 'warm' },
      { cx: 200, cy: 76, r: 78, kind: 'warm' },
      { cx: 620, cy: 78, r: 80, kind: 'warm' },
      { cx: 584, cy: 176, r: 115, kind: 'cool' },
    ],
  },
  'boba-beach': {
    imageUrl: './art/rooms/boba-beach.webp',
    fallbackBg: '#FFEDD5',
    nightTint: '#311B47',
    windowHotspot: { leftPct: 73, topPct: 39, widthPct: 17, heightPct: 32 },
    sunbeamPoints: '515,96 655,96 470,420 290,420',
    sunbeamColor: '#FDE68A',
    nightLamps: [
      { cx: 326, cy: 134, r: 110, kind: 'warm' },
      { cx: 584, cy: 180, r: 120, kind: 'rose' },
    ],
  },
  'fairy-treehouse': {
    imageUrl: './art/rooms/fairy-treehouse.webp',
    fallbackBg: '#DCFCE7',
    nightTint: '#132A2E',
    windowHotspot: { leftPct: 73.5, topPct: 39, widthPct: 20, heightPct: 34 },
    sunbeamPoints: '505,110 665,110 475,415 305,415',
    sunbeamColor: '#FEF08A',
    nightLamps: [
      { cx: 192, cy: 76, r: 90, kind: 'warm' },
      { cx: 414, cy: 128, r: 72, kind: 'warm' },
      { cx: 564, cy: 58, r: 76, kind: 'warm' },
      { cx: 688, cy: 96, r: 90, kind: 'warm' },
    ],
  },
  'sakura-teahouse': {
    imageUrl: './art/rooms/sakura-teahouse.webp',
    fallbackBg: '#FFF1F2',
    nightTint: '#2E1842',
    windowHotspot: { leftPct: 75.5, topPct: 40, widthPct: 19, heightPct: 33 },
    sunbeamPoints: '525,115 670,115 480,415 310,415',
    sunbeamColor: '#FDE68A',
    nightLamps: [
      { cx: 180, cy: 260, r: 88, kind: 'warm' },
      { cx: 286, cy: 252, r: 88, kind: 'warm' },
      { cx: 604, cy: 180, r: 115, kind: 'rose' },
    ],
  },
  'rainbow-cloud-castle': {
    imageUrl: './art/rooms/rainbow-cloud-castle.webp',
    fallbackBg: '#F3E8FF',
    nightTint: '#24184E',
    windowHotspot: { leftPct: 73.5, topPct: 34, widthPct: 17, heightPct: 38 },
    sunbeamPoints: '515,72 655,72 475,415 305,415',
    sunbeamColor: '#F5D0FE',
    nightLamps: [
      { cx: 424, cy: 64, r: 115, kind: 'warm' },
      { cx: 142, cy: 168, r: 70, kind: 'warm' },
      { cx: 736, cy: 146, r: 78, kind: 'warm' },
      { cx: 588, cy: 165, r: 118, kind: 'cool' },
    ],
  },
  'coral-pearl-palace': {
    imageUrl: './art/rooms/coral-pearl-palace.webp',
    fallbackBg: '#CCFBF1',
    nightTint: '#0B2838',
    windowHotspot: { leftPct: 72.5, topPct: 38, widthPct: 18, heightPct: 33 },
    sunbeamPoints: '515,92 655,92 480,415 315,415',
    sunbeamColor: '#99F6E4',
    nightLamps: [
      { cx: 92, cy: 162, r: 78, kind: 'warm' },
      { cx: 326, cy: 132, r: 105, kind: 'warm' },
      { cx: 718, cy: 162, r: 78, kind: 'warm' },
      { cx: 584, cy: 174, r: 115, kind: 'cool' },
    ],
  },
  'winter-cocoa-igloo': {
    imageUrl: './art/rooms/winter-cocoa-igloo.webp',
    fallbackBg: '#E0F2FE',
    nightTint: '#0F223D',
    windowHotspot: { leftPct: 73.5, topPct: 38, widthPct: 18, heightPct: 34 },
    sunbeamPoints: '520,100 660,100 500,410 350,410',
    sunbeamColor: '#A7F3D0',
    nightLamps: [
      { cx: 304, cy: 272, r: 135, kind: 'warm' },
      { cx: 136, cy: 136, r: 78, kind: 'warm' },
      { cx: 186, cy: 140, r: 78, kind: 'warm' },
      { cx: 450, cy: 152, r: 72, kind: 'warm' },
      { cx: 706, cy: 148, r: 78, kind: 'warm' },
    ],
  },
};

export function getRoomWindowHotspot(themeId: CritterRoomThemeId): RoomWindowHotspot {
  return ROOM_DIORAMA_META[themeId]?.windowHotspot ?? ROOM_DIORAMA_META['strawberry-cafe'].windowHotspot;
}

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

export interface RoomDecorArtMeta {
  w: number;
  h: number;
  animClass?: string;
  animDuration?: string;
  glowRadius?: number;
  glowKind?: 'warm' | 'rose';
  grounded?: boolean;
  steam?: boolean;
}

export const ROOM_DECOR_ART_META: Record<string, RoomDecorArtMeta> = {
  'decor-boba-lamp': { w: 40, h: 74, glowRadius: 36, glowKind: 'warm', grounded: true },
  'decor-star-mobile': { w: 62, h: 80, animClass: 'qv-room-sway' },
  'decor-sakura-bonsai': { w: 66, h: 70, grounded: true },
  'decor-plush-cushion': { w: 74, h: 52, animClass: 'qv-critter-idle', grounded: true },
  'decor-mini-bookshelf': { w: 64, h: 56, grounded: true },
  'decor-tea-set': { w: 74, h: 52, grounded: true, steam: true },
  'decor-rainbow-banner': { w: 138, h: 58, animClass: 'qv-room-sway', animDuration: '5.5s' },
  'decor-music-box': { w: 62, h: 56, glowRadius: 24, glowKind: 'warm', grounded: true },
  'decor-lantern-pair': { w: 68, h: 78, animClass: 'qv-room-sway', animDuration: '4.6s', glowRadius: 44, glowKind: 'warm' },
  'decor-shell-fountain': { w: 56, h: 60, glowRadius: 36, glowKind: 'rose', grounded: true },
  'decor-cocoa-mug': { w: 54, h: 56, grounded: true, steam: true },
  'decor-flower-garland': { w: 76, h: 78 },
  'decor-golden-trophy': { w: 52, h: 76, glowRadius: 34, glowKind: 'warm' },
  'decor-starlight-string': { w: 132, h: 70, animClass: 'qv-room-sway', animDuration: '5.2s', glowRadius: 48, glowKind: 'warm' },
  'decor-boba-bar': { w: 66, h: 74, grounded: true },
  'decor-magic-orrery': { w: 54, h: 68, glowRadius: 32, glowKind: 'warm', grounded: true },
  // Wave E5: 12 Boutique Furniture Workshop transparent watercolor props
  'decor-hanging-terracotta': { w: 34, h: 48, animClass: 'qv-room-sway', animDuration: '5.4s' },
  'decor-brick-tea-shelf': { w: 48, h: 48, grounded: true },
  'decor-mini-bonsai': { w: 46, h: 48, grounded: true },
  'decor-star-telescope': { w: 40, h: 48, grounded: true },
  'decor-nightmarket-pinball': { w: 48, h: 46, grounded: true },
  'decor-mini-easel': { w: 36, h: 48, grounded: true },
  'decor-boba-plush-pillow': { w: 40, h: 48, animClass: 'qv-critter-idle', grounded: true },
  'decor-music-carousel': { w: 38, h: 48, glowRadius: 24, glowKind: 'warm', grounded: true },
  'decor-paper-umbrella-lamp': { w: 46, h: 48, animClass: 'qv-room-sway', animDuration: '5.0s', glowRadius: 34, glowKind: 'warm' },
  'decor-coral-jelly-lamp': { w: 36, h: 48, animClass: 'qv-room-sway', animDuration: '4.8s', glowRadius: 34, glowKind: 'rose' },
  'decor-strawberry-cake-case': { w: 40, h: 48, grounded: true },
  'decor-record-player': { w: 48, h: 48, grounded: true },
};

export function getRoomDecorImageUrl(decorId: string): string {
  const safeId = Object.prototype.hasOwnProperty.call(ROOM_DECOR_ART_META, decorId)
    ? decorId
    : 'decor-boba-lamp';
  return `./art/decor/${safeId}.webp`;
}

function renderWatercolorDecorProp(
  decorId: string,
  id: (suffix: string) => string,
  cozyLights: boolean,
): React.ReactNode {
  const art = ROOM_DECOR_ART_META[decorId];
  if (!art) return null;
  const isLuminous = Boolean(art.glowRadius);
  const glowFill = art.glowKind === 'rose' ? `url(#${id('rose-lamp')})` : `url(#${id('warm-lamp')})`;
  const imgFilter = cozyLights
    ? isLuminous
      ? 'drop-shadow(0 3px 5px rgba(15, 23, 42, 0.42)) brightness(0.96) sepia(0.1)'
      : 'drop-shadow(0 4px 5px rgba(15, 23, 42, 0.48)) brightness(0.84) sepia(0.2)'
    : 'drop-shadow(0 3px 4px rgba(74, 52, 38, 0.28))';

  return (
    <g data-decor-prop={decorId}>
      {art.grounded && (
        <ellipse
          cx="0"
          cy={Math.round(art.h * 0.46)}
          rx={Math.round(art.w * 0.38)}
          ry={Math.max(4, Math.round(art.h * 0.09))}
          fill="#4A3426"
          opacity={cozyLights ? 0.36 : 0.22}
        />
      )}
      <g
        className={art.animClass}
        style={art.animDuration ? { animationDuration: art.animDuration } : undefined}
      >
        {art.glowRadius && (
          <circle
            cx="0"
            cy="0"
            r={cozyLights ? Math.round(art.glowRadius * 1.25) : art.glowRadius}
            fill={glowFill}
            opacity={cozyLights ? 0.78 : 0.34}
            className="qv-room-glow"
          />
        )}
        <image
          href={getRoomDecorImageUrl(decorId)}
          x={-art.w / 2}
          y={-art.h / 2}
          width={art.w}
          height={art.h}
          preserveAspectRatio="xMidYMid meet"
          style={{ filter: imgFilter }}
        />
        {art.steam && (
          <g stroke="#FFFDF8" strokeWidth="1.9" strokeLinecap="round" fill="none" opacity="0.72">
            <path d={`M -7 ${-Math.round(art.h * 0.36)} Q -10 ${-Math.round(art.h * 0.52)} -6 ${-Math.round(art.h * 0.66)}`} className="qv-room-steam" />
            <path
              d={`M 7 ${-Math.round(art.h * 0.3)} Q 4 ${-Math.round(art.h * 0.46)} 8 ${-Math.round(art.h * 0.6)}`}
              className="qv-room-steam"
              style={{ animationDelay: '0.85s' }}
            />
          </g>
        )}
      </g>
    </g>
  );
}

const DIORAMA_IMG_TEST_ID = 'room-diorama-img';

export const CritterRoomBackdrop: React.FC<{
  themeId: CritterRoomThemeId;
  decorIds?: string[];
  cozyLights?: boolean;
  partyMode?: boolean;
}> = ({ themeId, decorIds = [], cozyLights = false, partyMode = false }) => {
  const uid = useId().replace(/:/g, '');
  const meta = ROOM_DIORAMA_META[themeId] ?? ROOM_DIORAMA_META['strawberry-cafe'];
  const activeDecorItems = ROOM_DECOR_ITEMS.filter((d) => decorIds.includes(d.id));
  const id = (suffix: string) => `${uid}-${suffix}`;

  return (
    <div
      className="absolute inset-0 h-full w-full overflow-hidden"
      style={{ backgroundColor: meta.fallbackBg }}
      aria-hidden="true"
    >
      {/* Layer 0: Hand-painted 2.5D Storybook Diorama WebP */}
      <img
        data-testid={DIORAMA_IMG_TEST_ID}
        src={meta.imageUrl}
        alt=""
        aria-hidden="true"
        decoding="async"
        draggable={false}
        className={`absolute inset-0 h-full w-full object-cover object-center transition-[filter] duration-500 ${
          cozyLights ? 'brightness-[0.66] saturate-[1.08] contrast-[1.06]' : 'brightness-100'
        }`}
      />

      {/* Layer 1: Dynamic Lighting, Ambient Particles, Decor Stickers & Cozy Night Glows (strictly useId()-isolated) */}
      <svg
        viewBox="0 0 800 450"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={id('warm-lamp')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.88" />
            <stop offset="45%" stopColor="#FDBA74" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id('cool-window')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E0E7FF" stopOpacity="0.58" />
            <stop offset="55%" stopColor="#93C5FD" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id('rose-lamp')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.72" />
            <stop offset="50%" stopColor="#F9A8D4" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#EC4899" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id('sunbeam-grad')} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={meta.sunbeamColor ?? '#FEF3C7'} stopOpacity="0.26" />
            <stop offset="52%" stopColor={meta.sunbeamColor ?? '#FEF3C7'} stopOpacity="0.1" />
            <stop offset="100%" stopColor={meta.sunbeamColor ?? '#FEF3C7'} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id('night-vignette')} cx="52%" cy="46%" r="68%">
            <stop offset="0%" stopColor={meta.nightTint} stopOpacity="0.14" />
            <stop offset="100%" stopColor={meta.nightTint} stopOpacity="0.62" />
          </radialGradient>
          <linearGradient id={id('aurora-grad')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0" />
            <stop offset="45%" stopColor="#34D399" stopOpacity="0.55" />
            <stop offset="75%" stopColor="#A78BFA" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
          <clipPath id={id('igloo-window-clip')}>
            <path d="M525 256 L525 145 A64 62 0 0 1 653 145 L653 256 Z" />
          </clipPath>
        </defs>

        {/* Silky Feathered Daylight Sunbeam / Moonlight Glow (zero hard polygon edges) */}
        {meta.sunbeamPoints && !cozyLights && (
          <g transform="translate(530, 218) rotate(-26)">
            <ellipse
              cx="0"
              cy="0"
              rx="185"
              ry="84"
              fill={`url(#${id('sunbeam-grad')})`}
              className="qv-room-glow"
            />
          </g>
        )}

        {/* Per-Theme Living Ambient Micro-Animations (strictly separating translate <g> from animated <g>) */}
        {themeId === 'strawberry-cafe' && (
          <g>
            {[
              [470, 175, 3.2, '0s'],
              [525, 215, 2.6, '1.1s'],
              [425, 240, 3, '2.2s'],
              [318, 228, 3.4, '0.7s'],
            ].map(([x, y, r, d], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <circle
                  cx="0"
                  cy="0"
                  r={r as number}
                  fill="#FFFBEB"
                  opacity="0.82"
                  className="qv-room-bubble"
                  style={{ animationDelay: d as string }}
                />
              </g>
            ))}
            <g transform="translate(326, 130)">
              <circle cx="0" cy="0" r="46" fill={`url(#${id('warm-lamp')})`} opacity="0.45" className="qv-room-glow" />
            </g>
          </g>
        )}

        {themeId === 'starlight-attic' && (
          <g>
            {/* Shooting Star gliding inside the round observatory porthole */}
            <g transform="translate(572, 162)">
              <g className="qv-room-shoot">
                <line x1="-22" y1="-12" x2="14" y2="8" stroke="#FEF08A" strokeWidth="2.6" strokeLinecap="round" opacity="0.9" />
                <circle cx="14" cy="8" r="3.4" fill="#FFFFFF" />
              </g>
            </g>
            {[
              [142, 42, '0s'],
              [265, 68, '0.6s'],
              [438, 92, '1.2s'],
              [555, 62, '0.9s'],
              [670, 82, '1.8s'],
            ].map(([x, y, d], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <circle cx="0" cy="0" r="14" fill={`url(#${id('warm-lamp')})`} className="qv-room-twinkle" style={{ animationDelay: d as string }} />
              </g>
            ))}
          </g>
        )}

        {themeId === 'boba-beach' && (
          <g>
            {[
              [548, 210, '0s'],
              [592, 196, '1.3s'],
              [618, 224, '2.1s'],
              [456, 250, '0.8s'],
            ].map(([x, y, d], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <circle cx="0" cy="0" r="3.2" fill="#FEF08A" opacity="0.85" className="qv-room-twinkle" style={{ animationDelay: d as string }} />
              </g>
            ))}
            <g transform="translate(326, 134)">
              <circle cx="0" cy="0" r="52" fill={`url(#${id('warm-lamp')})`} opacity="0.48" className="qv-room-glow" />
            </g>
          </g>
        )}

        {themeId === 'fairy-treehouse' && (
          <g>
            {[
              [158, 136, '0s'],
              [370, 178, '0.9s'],
              [485, 195, '1.7s'],
              [628, 165, '0.5s'],
              [702, 212, '2.3s'],
              [240, 290, '1.4s'],
            ].map(([x, y, d], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <g className="qv-room-bubble" style={{ animationDelay: d as string }}>
                  <circle cx="0" cy="0" r="12" fill={`url(#${id('warm-lamp')})`} />
                  <circle cx="0" cy="0" r="3" fill="#FEF9C3" />
                </g>
              </g>
            ))}
          </g>
        )}

        {themeId === 'sakura-teahouse' && (
          <g>
            {[
              [545, 128, '0s'],
              [608, 146, '1.3s'],
              [488, 185, '2.4s'],
              [648, 170, '0.8s'],
              [412, 224, '3.1s'],
            ].map(([x, y, d], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <ellipse
                  cx="0"
                  cy="0"
                  rx="5.2"
                  ry="2.8"
                  fill="#F9A8D4"
                  stroke="#F472B6"
                  strokeWidth="0.8"
                  className="qv-room-petal"
                  style={{ animationDelay: d as string }}
                />
              </g>
            ))}
          </g>
        )}

        {themeId === 'rainbow-cloud-castle' && (
          <g>
            {[
              [422, 82, 7, '0s'],
              [568, 138, 6, '0.8s'],
              [624, 186, 5.5, '1.6s'],
              [340, 152, 5.5, '2.2s'],
              [506, 225, 6, '1.1s'],
            ].map(([x, y, s, d], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <polygon
                  points={`0,${-(s as number)} 2,-2 ${s},0 2,2 0,${s} -2,2 ${-(s as number)},0 -2,-2`}
                  fill="#FEF08A"
                  opacity="0.92"
                  className="qv-room-twinkle"
                  style={{ animationDelay: d as string }}
                />
              </g>
            ))}
          </g>
        )}

        {themeId === 'coral-pearl-palace' && (
          <g>
            {[
              [554, 198, 6, '0s'],
              [612, 182, 4.8, '1.2s'],
              [582, 225, 5.2, '2.3s'],
              [122, 195, 5.5, '0.7s'],
              [466, 224, 4.4, '1.9s'],
              [708, 210, 5.8, '2.7s'],
            ].map(([x, y, r, d], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <circle
                  cx="0"
                  cy="0"
                  r={r as number}
                  fill="#CCFBF1"
                  fillOpacity="0.46"
                  stroke="#FFFFFF"
                  strokeWidth="1.4"
                  className="qv-room-bubble"
                  style={{ animationDelay: d as string }}
                />
              </g>
            ))}
          </g>
        )}

        {themeId === 'winter-cocoa-igloo' && (
          <g>
            {/* Shimmering Aurora ribbon visible through the arched frost window */}
            <g clipPath={`url(#${id('igloo-window-clip')})`}>
              <g className="qv-room-wave">
                <path
                  d="M500 144 Q558 112 605 138 T685 122"
                  stroke={`url(#${id('aurora-grad')})`}
                  strokeWidth="18"
                  fill="none"
                  strokeLinecap="round"
                />
              </g>
            </g>
            {/* Steaming hot cocoa wisps on left bar */}
            {[
              [160, 250, '0s'],
              [194, 254, '0.9s'],
            ].map(([x, y, d], i) => (
              <g key={i} transform={`translate(${x}, ${y})`}>
                <path
                  d="M0 4 Q-4 -4 1 -12 Q5 -18 0 -24"
                  stroke="#FFFFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.72"
                  className="qv-room-steam"
                  style={{ animationDelay: d as string }}
                />
              </g>
            ))}
            {/* Gentle fireplace flicker glow */}
            <g transform="translate(304, 272)">
              <circle cx="0" cy="0" r="78" fill={`url(#${id('warm-lamp')})`} opacity="0.52" className="qv-room-glow" />
            </g>
          </g>
        )}

        {/* Optional Free Animated Watercolor Furniture & Decor Props Layer */}
        {activeDecorItems.length > 0 && (
          <g>
            {activeDecorItems.map((decor) => {
              const pos = getRoomDecorPosition(decor, themeId);
              return (
                <g key={decor.id} transform={`translate(${pos.x}, ${pos.y})`}>
                  {renderWatercolorDecorProp(decor.id, id, cozyLights)}
                </g>
              );
            })}
          </g>
        )}

        {/* Cozy Night Lights Ambiance Overlay — real practical lamp halos aligned to each room's light fixtures */}
        {cozyLights && (
          <g pointerEvents="none">
            <rect width="800" height="450" fill={`url(#${id('night-vignette')})`} />
            {meta.nightLamps.map((lamp, idx) => {
              const fillUrl =
                lamp.kind === 'cool'
                  ? `url(#${id('cool-window')})`
                  : lamp.kind === 'rose'
                    ? `url(#${id('rose-lamp')})`
                    : `url(#${id('warm-lamp')})`;
              return (
                <g key={idx} transform={`translate(${lamp.cx}, ${lamp.cy})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r={lamp.r}
                    fill={fillUrl}
                    className="qv-room-glow"
                    style={{ animationDelay: `${idx * 0.55}s` }}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Party Dance Disco Spotlight Cones */}
        {partyMode && (
          <g pointerEvents="none" className="qv-room-glow">
            <polygon points="100,0 240,0 440,450 220,450" fill="#F472B6" opacity="0.2" />
            <polygon points="560,0 700,0 580,450 360,450" fill="#38BDF8" opacity="0.2" />
            <polygon points="340,0 460,0 540,450 260,450" fill="#FDE047" opacity="0.16" />
          </g>
        )}
      </svg>
    </div>
  );
};
