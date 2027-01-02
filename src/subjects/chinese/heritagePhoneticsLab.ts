/**
 * Wave 2B — US-Raised Heritage Learner Zhuyin Phonetic Discrimination Lab
 * (華裔專屬注音辨音專訓：平捲舌・前後鼻音・二三聲).
 *
 * Targets the top 3 Taiwan MOE pronunciation contrasts for bilingual heritage learners:
 *   1. retroflex  — 平舌 (ㄗㄘㄙ) vs. 捲舌 (ㄓㄔㄕ)
 *   2. nasal      — 前鼻音 (ㄣ/ㄢ) vs. 後鼻音 (ㄥ/ㄤ)
 *   3. tone23     — 二聲陽平 (ˊ) vs. 三聲上聲 (ˇ)
 *
 * Isolated in leaf chunk `subject-chinese-wave2b` and consumed directly inside
 * the lazy-loaded `ChineseListeningView` so `index` adds zero bytes.
 */
export type HeritagePhoneticCategory = 'all' | 'retroflex' | 'nasal' | 'tone23';

export interface HeritagePhoneticChoice {
  word: string;
  zhuyin: string;
  isTarget: boolean;
}

export interface HeritagePhoneticItem {
  id: string;
  category: Exclude<HeritagePhoneticCategory, 'all'>;
  categoryLabel: string;
  contrastBadge: string;
  targetWord: string;
  targetZhuyin: string;
  englishMeaning: string;
  contextSentence: string;
  coachingTip: string;
  distractors: [
    { word: string; zhuyin: string },
    { word: string; zhuyin: string },
    { word: string; zhuyin: string },
  ];
}

export interface HeritagePhoneticQuestion {
  id: string;
  item: HeritagePhoneticItem;
  choices: HeritagePhoneticChoice[];
}

export const HERITAGE_PHONETIC_ITEMS: readonly HeritagePhoneticItem[] = [
  // ── 1. 平捲舌辨音 (ㄗㄘㄙ vs ㄓㄔㄕ) × 6 ─────────────────────────────────────
  {
    id: 'hp-ret-1',
    category: 'retroflex',
    categoryLabel: '平捲舌辨音',
    contrastBadge: 'ㄙ vs ㄕ',
    targetWord: '老師',
    targetZhuyin: 'ㄌㄠˇ ㄕ',
    englishMeaning: 'teacher',
    contextSentence: '早自習時，___溫柔地帶著全班朗讀課文。',
    coachingTip: '「師（ㄕ）」是捲舌音，舌尖要輕輕向上捲起靠近硬顎；「絲／司（ㄙ）」則是平舌音。',
    distractors: [
      { word: '老絲', zhuyin: 'ㄌㄠˇ ㄙ' },
      { word: '老資', zhuyin: 'ㄌㄠˇ ㄗ' },
      { word: '老詞', zhuyin: 'ㄌㄠˇ ㄘˊ' },
    ],
  },
  {
    id: 'hp-ret-2',
    category: 'retroflex',
    categoryLabel: '平捲舌辨音',
    contrastBadge: 'ㄗ vs ㄓ',
    targetWord: '尋找',
    targetZhuyin: 'ㄒㄩㄣˊ ㄓㄠˇ',
    englishMeaning: 'search for / look for',
    contextSentence: '小偵探拿著放大鏡，仔細___地上的腳印線索。',
    coachingTip: '「找（ㄓㄠˇ）」是捲舌音 ㄓ，和早上的「早（ㄗㄠˇ）」平舌音 ㄗ 舌尖位置不同喔！',
    distractors: [
      { word: '尋早', zhuyin: 'ㄒㄩㄣˊ ㄗㄠˇ' },
      { word: '尋草', zhuyin: 'ㄒㄩㄣˊ ㄘㄠˇ' },
      { word: '尋掃', zhuyin: 'ㄒㄩㄣˊ ㄙㄠˇ' },
    ],
  },
  {
    id: 'hp-ret-3',
    category: 'retroflex',
    categoryLabel: '平捲舌辨音',
    contrastBadge: 'ㄘ vs ㄔ',
    targetWord: '粗細',
    targetZhuyin: 'ㄘㄨ ㄒㄧˋ',
    englishMeaning: 'thickness (thick vs. thin)',
    contextSentence: '畫水墨畫時，運用毛筆筆尖力道就能控制線條的___。',
    coachingTip: '「粗（ㄘㄨ）」是平舌送氣音 ㄘ，舌尖輕抵門牙後方；「出（ㄔㄨ）」才是捲舌音 ㄔ。',
    distractors: [
      { word: '出細', zhuyin: 'ㄔㄨ ㄒㄧˋ' },
      { word: '租細', zhuyin: 'ㄗㄨ ㄒㄧˋ' },
      { word: '書細', zhuyin: 'ㄕㄨ ㄒㄧˋ' },
    ],
  },
  {
    id: 'hp-ret-4',
    category: 'retroflex',
    categoryLabel: '平捲舌辨音',
    contrastBadge: 'ㄙ vs ㄕ',
    targetWord: '雨傘',
    targetZhuyin: 'ㄩˇ ㄙㄢˇ',
    englishMeaning: 'umbrella',
    contextSentence: '午後天空飄起細雨，記得撐開___才不會淋溼。',
    coachingTip: '「傘（ㄙㄢˇ）」是平舌音 ㄙ，氣流從門牙縫流出；閃電的「閃（ㄕㄢˇ）」才是捲舌音 ㄕ。',
    distractors: [
      { word: '雨閃', zhuyin: 'ㄩˇ ㄕㄢˇ' },
      { word: '雨斬', zhuyin: 'ㄩˇ ㄓㄢˇ' },
      { word: '雨產', zhuyin: 'ㄩˇ ㄔㄢˇ' },
    ],
  },
  {
    id: 'hp-ret-5',
    category: 'retroflex',
    categoryLabel: '平捲舌辨音',
    contrastBadge: 'ㄗ vs ㄓ',
    targetWord: '知識',
    targetZhuyin: 'ㄓ ㄕˋ',
    englishMeaning: 'knowledge',
    contextSentence: '多閱讀科普繪本能幫我們累積豐富的海洋___。',
    coachingTip: '「知（ㄓ）」與「識（ㄕˋ）」兩個字都是捲舌音，念起來圓潤飽滿，別念成平舌的「資寺」。',
    distractors: [
      { word: '資寺', zhuyin: 'ㄗ ㄙˋ' },
      { word: '資識', zhuyin: 'ㄗ ㄕˋ' },
      { word: '知寺', zhuyin: 'ㄓ ㄙˋ' },
    ],
  },
  {
    id: 'hp-ret-6',
    category: 'retroflex',
    categoryLabel: '平捲舌辨音',
    contrastBadge: 'ㄘ vs ㄔ',
    targetWord: '出發',
    targetZhuyin: 'ㄔㄨ ㄈㄚ',
    englishMeaning: 'set out / depart',
    contextSentence: '校外教學遊覽車準時在上午八點___前往科博館。',
    coachingTip: '「出（ㄔㄨ）」是捲舌送氣音 ㄔ，嘴唇微圓向前突出；「粗（ㄘㄨ）」則是平舌音。',
    distractors: [
      { word: '粗發', zhuyin: 'ㄘㄨ ㄈㄚ' },
      { word: '蘇發', zhuyin: 'ㄙㄨ ㄈㄚ' },
      { word: '租發', zhuyin: 'ㄗㄨ ㄈㄚ' },
    ],
  },

  // ── 2. 前後鼻音辨音 (ㄣ/ㄥ & ㄢ/ㄤ) × 6 ─────────────────────────────────────
  {
    id: 'hp-nas-1',
    category: 'nasal',
    categoryLabel: '前後鼻音',
    contrastBadge: 'ㄣ vs ㄥ',
    targetWord: '認真',
    targetZhuyin: 'ㄖㄣˋ ㄓㄣ',
    englishMeaning: 'earnest / conscientious',
    contextSentence: '小宇上課非常___聽講，筆記寫得整齊又清楚。',
    coachingTip: '「真（ㄓㄣ）」是前鼻音 ㄣ，結尾時舌尖要輕碰上牙齦；「爭（ㄓㄥ）」則是舌根後縮的後鼻音 ㄥ。',
    distractors: [
      { word: '認爭', zhuyin: 'ㄖㄣˋ ㄓㄥ' },
      { word: '仍真', zhuyin: 'ㄖㄥˊ ㄓㄣ' },
      { word: '仍爭', zhuyin: 'ㄖㄥˊ ㄓㄥ' },
    ],
  },
  {
    id: 'hp-nas-2',
    category: 'nasal',
    categoryLabel: '前後鼻音',
    contrastBadge: 'ㄣ vs ㄥ',
    targetWord: '風景',
    targetZhuyin: 'ㄈㄥ ㄐㄧㄥˇ',
    englishMeaning: 'scenery / landscape',
    contextSentence: '沿著花東縱谷騎單車，一路上的稻田___美得像畫。',
    coachingTip: '「風（ㄈㄥ）」與「景（ㄐㄧㄥˇ）」都是後鼻音 ㄥ，口腔空間較開闊、帶鼻腔共鳴！',
    distractors: [
      { word: '分緊', zhuyin: 'ㄈㄣ ㄐㄧㄣˇ' },
      { word: '風緊', zhuyin: 'ㄈㄥ ㄐㄧㄣˇ' },
      { word: '分景', zhuyin: 'ㄈㄣ ㄐㄧㄥˇ' },
    ],
  },
  {
    id: 'hp-nas-3',
    category: 'nasal',
    categoryLabel: '前後鼻音',
    contrastBadge: 'ㄢ vs ㄤ',
    targetWord: '藍天',
    targetZhuyin: 'ㄌㄢˊ ㄊㄧㄢ',
    englishMeaning: 'blue sky',
    contextSentence: '雨後放晴，抬頭就能看見澄澈的___和白雲。',
    coachingTip: '「藍（ㄌㄢˊ）」是前鼻音 ㄢ（結尾舌尖頂上牙齦）；「狼／廊（ㄌㄤˊ）」是嘴張較大的後鼻音 ㄤ。',
    distractors: [
      { word: '狼天', zhuyin: 'ㄌㄤˊ ㄊㄧㄢ' },
      { word: '林天', zhuyin: 'ㄌㄧㄣˊ ㄊㄧㄢ' },
      { word: '鈴天', zhuyin: 'ㄌㄧㄥˊ ㄊㄧㄢ' },
    ],
  },
  {
    id: 'hp-nas-4',
    category: 'nasal',
    categoryLabel: '前後鼻音',
    contrastBadge: 'ㄢ vs ㄤ',
    targetWord: '幫忙',
    targetZhuyin: 'ㄅㄤ ㄇㄤˊ',
    englishMeaning: 'help out',
    contextSentence: '看見同學搬不動重書箱，我立刻跑過去___。',
    coachingTip: '「幫（ㄅㄤ）」和「忙（ㄇㄤˊ）」皆為後鼻音 ㄤ，發音時嘴巴打開、舌根向後抬起。',
    distractors: [
      { word: '搬蠻', zhuyin: 'ㄅㄢ ㄇㄢˊ' },
      { word: '幫蠻', zhuyin: 'ㄅㄤ ㄇㄢˊ' },
      { word: '搬忙', zhuyin: 'ㄅㄢ ㄇㄤˊ' },
    ],
  },
  {
    id: 'hp-nas-5',
    category: 'nasal',
    categoryLabel: '前後鼻音',
    contrastBadge: 'ㄣ vs ㄥ',
    targetWord: '誠懇',
    targetZhuyin: 'ㄔㄥˊ ㄎㄣˇ',
    englishMeaning: 'sincere and earnest',
    contextSentence: '他用___的態度向同學道歉，立刻獲得大家的諒解。',
    coachingTip: '「誠（ㄔㄥˊ）」是後鼻音 ㄥ，「懇（ㄎㄣˇ）」是前鼻音 ㄣ，一後一前正好練出清晰對比！',
    distractors: [
      { word: '陳肯', zhuyin: 'ㄔㄣˊ ㄎㄣˇ' },
      { word: '誠坑', zhuyin: 'ㄔㄥˊ ㄎㄥ' },
      { word: '陳坑', zhuyin: 'ㄔㄣˊ ㄎㄥ' },
    ],
  },
  {
    id: 'hp-nas-6',
    category: 'nasal',
    categoryLabel: '前後鼻音',
    contrastBadge: 'ㄢ vs ㄤ',
    targetWord: '傍晚',
    targetZhuyin: 'ㄅㄤ ㄨㄢˇ',
    englishMeaning: 'dusk / early evening',
    contextSentence: '___時分的淡水河畔染上一片橘紅晚霞，浪漫極了。',
    coachingTip: '教育部標準音「傍（ㄅㄤ）」是一聲後鼻音 ㄤ，「晚（ㄨㄢˇ）」是前鼻音 ㄢ。',
    distractors: [
      { word: '班晚', zhuyin: 'ㄅㄢ ㄨㄢˇ' },
      { word: '傍網', zhuyin: 'ㄅㄤ ㄨㄤˇ' },
      { word: '班網', zhuyin: 'ㄅㄢ ㄨㄤˇ' },
    ],
  },

  // ── 3. 二三聲辨調 (ˊ vs ˇ) × 6 ──────────────────────────────────────────────
  {
    id: 'hp-t23-1',
    category: 'tone23',
    categoryLabel: '二三聲辨調',
    contrastBadge: 'ˊ vs ˇ',
    targetWord: '鉛筆',
    targetZhuyin: 'ㄑㄧㄢ ㄅㄧˇ',
    englishMeaning: 'pencil',
    contextSentence: '考前請準備好兩枝削尖的 2B ___和橡皮擦。',
    coachingTip: '「筆（ㄅㄧˇ）」是三聲（先低沉再微微上揚）；「鼻（ㄅㄧˊ）」則是直接上揚的二聲。',
    distractors: [
      { word: '鉛鼻', zhuyin: 'ㄑㄧㄢ ㄅㄧˊ' },
      { word: '鉛壁', zhuyin: 'ㄑㄧㄢ ㄅㄧˋ' },
      { word: '鉛逼', zhuyin: 'ㄑㄧㄢ ㄅㄧ' },
    ],
  },
  {
    id: 'hp-t23-2',
    category: 'tone23',
    categoryLabel: '二三聲辨調',
    contrastBadge: 'ˊ vs ˇ',
    targetWord: '糖果',
    targetZhuyin: 'ㄊㄤˊ ㄍㄨㄛˇ',
    englishMeaning: 'candy / sweets',
    contextSentence: '過年時茶几上擺滿了鳳梨酥和各式水果___。',
    coachingTip: '「糖（ㄊㄤˊ）」是二聲直線往上揚；「躺（ㄊㄤˇ）」是三聲，起音要壓低！',
    distractors: [
      { word: '躺果', zhuyin: 'ㄊㄤˇ ㄍㄨㄛˇ' },
      { word: '湯果', zhuyin: 'ㄊㄤ ㄍㄨㄛˇ' },
      { word: '燙果', zhuyin: 'ㄊㄤˋ ㄍㄨㄛˇ' },
    ],
  },
  {
    id: 'hp-t23-3',
    category: 'tone23',
    categoryLabel: '二三聲辨調',
    contrastBadge: 'ˊ vs ˇ',
    targetWord: '球鞋',
    targetZhuyin: 'ㄑㄧㄡˊ ㄒㄧㄝˊ',
    englishMeaning: 'sneakers / athletic shoes',
    contextSentence: '明天有大隊接力比賽，記得穿上合腳的___。',
    coachingTip: '「鞋（ㄒㄧㄝˊ）」是二聲上揚；寫字的「寫（ㄒㄧㄝˇ）」是三聲低折調，別把鞋念成寫喔！',
    distractors: [
      { word: '球寫', zhuyin: 'ㄑㄧㄡˊ ㄒㄧㄝˇ' },
      { word: '球謝', zhuyin: 'ㄑㄧㄡˊ ㄒㄧㄝˋ' },
      { word: '球些', zhuyin: 'ㄑㄧㄡˊ ㄒㄧㄝ' },
    ],
  },
  {
    id: 'hp-t23-4',
    category: 'tone23',
    categoryLabel: '二三聲辨調',
    contrastBadge: 'ˊ vs ˇ',
    targetWord: '地圖',
    targetZhuyin: 'ㄉㄧˋ ㄊㄨˊ',
    englishMeaning: 'map',
    contextSentence: '社會課老師發下台灣地形___，讓我們找出五大山脈。',
    coachingTip: '「圖（ㄊㄨˊ）」是二聲陽平，聲音乾脆上揚；泥土的「土（ㄊㄨˇ）」是三聲低折音。',
    distractors: [
      { word: '地土', zhuyin: 'ㄉㄧˋ ㄊㄨˇ' },
      { word: '地兔', zhuyin: 'ㄉㄧˋ ㄊㄨˋ' },
      { word: '地禿', zhuyin: 'ㄉㄧˋ ㄊㄨ' },
    ],
  },
  {
    id: 'hp-t23-5',
    category: 'tone23',
    categoryLabel: '二三聲辨調',
    contrastBadge: 'ˊ vs ˇ',
    targetWord: '水果',
    targetZhuyin: 'ㄕㄨㄟˇ ㄍㄨㄛˇ',
    englishMeaning: 'fruit',
    contextSentence: '台灣四季盛產香甜多汁的___，有芒果、蓮霧和文旦。',
    coachingTip: '「水（ㄕㄨㄟˇ）」和「果（ㄍㄨㄛˇ）」都是三聲，連讀時前字自然變調像二聲，但單字注音仍是三聲 ㄕㄨㄟˇ！',
    distractors: [
      { word: '誰果', zhuyin: 'ㄕㄟˊ ㄍㄨㄛˇ' },
      { word: '睡果', zhuyin: 'ㄕㄨㄟˋ ㄍㄨㄛˇ' },
      { word: '衰果', zhuyin: 'ㄕㄨㄞ ㄍㄨㄛˇ' },
    ],
  },
  {
    id: 'hp-t23-6',
    category: 'tone23',
    categoryLabel: '二三聲辨調',
    contrastBadge: 'ˊ vs ˇ',
    targetWord: '升旗',
    targetZhuyin: 'ㄕㄥ ㄑㄧˊ',
    englishMeaning: 'flag-raising ceremony',
    contextSentence: '星期二早晨全校在操場集合參加___典禮。',
    coachingTip: '「旗（ㄑㄧˊ）」是二聲直接往上提；起床的「起（ㄑㄧˇ）」是三聲低抑上折，兩者調值清楚不同！',
    distractors: [
      { word: '升起', zhuyin: 'ㄕㄥ ㄑㄧˇ' },
      { word: '升氣', zhuyin: 'ㄕㄥ ㄑㄧˋ' },
      { word: '升漆', zhuyin: 'ㄕㄥ ㄑㄧ' },
    ],
  },
];

function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const out = [...arr];
  let s = seed >>> 0;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Builds a 9-question (or 6-question single-category) heritage phonetic drill session
 * with deterministically shuffled minimal-pair choices.
 */
export function buildHeritagePhoneticSession(
  category: HeritagePhoneticCategory = 'all',
  seed = 2027,
): HeritagePhoneticQuestion[] {
  const pool =
    category === 'all'
      ? [...HERITAGE_PHONETIC_ITEMS]
      : HERITAGE_PHONETIC_ITEMS.filter((item) => item.category === category);
  const picked =
    category === 'all'
      ? seededShuffle(pool, seed).slice(0, 9)
      : seededShuffle(pool, seed);

  return picked.map((item, idx) => {
    const rawChoices: HeritagePhoneticChoice[] = [
      { word: item.targetWord, zhuyin: item.targetZhuyin, isTarget: true },
      ...item.distractors.map((d) => ({ word: d.word, zhuyin: d.zhuyin, isTarget: false })),
    ];
    return {
      id: `${item.id}-${idx}`,
      item,
      choices: seededShuffle(rawChoices, seed + idx * 97 + item.id.length * 31),
    };
  });
}

/**
 * Rebuilds a single Heritage Phonetics minimal-pair question by itemId or targetWord
 * with freshly shuffled choices for authentic audio-first mistake retesting.
 */
export function buildHeritagePhoneticQuestionById(
  itemIdOrWord: string,
  seed = 2027,
): HeritagePhoneticQuestion | null {
  const clean = itemIdOrWord.trim();
  if (!clean) return null;
  const item = HERITAGE_PHONETIC_ITEMS.find((it) => it.id === clean || it.targetWord === clean);
  if (!item) return null;
  const rawChoices: HeritagePhoneticChoice[] = [
    { word: item.targetWord, zhuyin: item.targetZhuyin, isTarget: true },
    ...item.distractors.map((d) => ({ word: d.word, zhuyin: d.zhuyin, isTarget: false })),
  ];
  return {
    id: `${item.id}-retest-${seed % 997}`,
    item,
    choices: seededShuffle(rawChoices, seed + item.id.length * 41),
  };
}
