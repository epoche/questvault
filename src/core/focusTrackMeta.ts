import type { FocusTrackId, SubjectId } from './types';

export const MAX_WEEKLY_FOCUS_TRACKS = 2;

export interface FocusTrackMeta {
  id: FocusTrackId;
  emoji: string;
  titleEn: string;
  titleZh: string;
  subtitleZh: string;
  accentHex: string;
  bgHex: string;
  primarySubject: SubjectId | 'logic' | 'explore';
}

export const FOCUS_TRACK_CATALOG: readonly FocusTrackMeta[] = [
  {
    id: 'clock-measure',
    emoji: '⏰',
    titleEn: 'Clock & Measure',
    titleZh: '時鐘＆度量衡',
    subtitleZh: '指針撥鐘、經過時間、直尺量杯與美制／公制換算',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    primarySubject: 'math',
  },
  {
    id: 'math-bar',
    emoji: '📊',
    titleEn: 'Math Bar Models',
    titleZh: '數學畫圖解題',
    subtitleZh: '新加坡數學兩步驟線段圖應用題',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
    primarySubject: 'math',
  },
  {
    id: 'chinese-reading',
    emoji: '📖',
    titleEn: 'Chinese Reading',
    titleZh: '繁體中文閱讀',
    subtitleZh: '生活短篇故事閱讀理解＋注音開關',
    accentHex: '#DB2777',
    bgHex: '#FDF2F8',
    primarySubject: 'chinese',
  },
  {
    id: 'english-ela',
    emoji: '📘',
    titleEn: 'English ELA Vocab',
    titleZh: '英文讀寫核心字彙',
    subtitleZh: '小四核心字彙遷移例句＋造句寶箱',
    accentHex: '#0284C7',
    bgHex: '#F0F9FF',
    primarySubject: 'english',
  },
  {
    id: 'logic-spatial',
    emoji: '🧠',
    titleEn: 'Logic & Spatial',
    titleZh: '邏輯與空間思維',
    subtitleZh: '旋轉鏡像、3D 積木、天平代數與機器人積木',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    primarySubject: 'logic',
  },
  {
    id: 'explore-tw',
    emoji: '🔬',
    titleEn: 'Science & Taiwan Social',
    titleZh: '自然與台灣社會',
    subtitleZh: '台灣 108 課綱 G2–G5 自然科學實驗＋台灣史地公民',
    accentHex: '#0D9488',
    bgHex: '#F0FDFA',
    primarySubject: 'explore',
  },
] as const;

export const VALID_FOCUS_TRACK_IDS = new Set<string>(FOCUS_TRACK_CATALOG.map((t) => t.id));

export function sanitizeFocusTracks(raw: readonly unknown[] | undefined | null): FocusTrackId[] {
  if (!Array.isArray(raw)) return [];
  const out: FocusTrackId[] = [];
  for (const item of raw) {
    if (typeof item !== 'string' || !VALID_FOCUS_TRACK_IDS.has(item)) continue;
    const id = item as FocusTrackId;
    if (!out.includes(id)) {
      out.push(id);
      if (out.length >= MAX_WEEKLY_FOCUS_TRACKS) break;
    }
  }
  return out;
}
