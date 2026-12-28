/**
 * Lazy-loaded Taiwan 108 Curriculum (G2–G5) OneStudy+ starter templates and
 * keyword-based QuestVault quest auto-matcher.
 *
 * IMPORTANT: Only dynamically import this module from lazy Parent views so it
 * never pulls subject catalogs into the Home entry chunk.
 */

import {
  mapExternalSubjectToCoreSubject,
  parseCustomFlashcardsText,
  sanitizeExternalUrl,
} from './externalCourses';
import { listAllSchedulableQuests, type SchedulableQuestOption } from './scheduleGenerator';
import type {
  DifficultyTier,
  ExternalCourseLesson,
  ExternalCourseTrack,
  ExternalCustomFlashcard,
  ExternalGradeLevel,
  ExternalSubjectId,
  PlayerState,
} from './types';

export const ONESTUDY_DEFAULT_URL = 'https://live-study.oneclass.com.tw/';

export interface ExternalTemplateLessonSeed {
  title: string;
  /** Optional explicit QuestVault questSetId hint (verified against live catalog at creation) */
  pairedQuestHint?: string;
  /** Optional starter Tier-2 vocab / Q&A flashcards for units without a direct built-in quest */
  starterFlashcards?: ExternalCustomFlashcard[];
}

export interface ExternalCourseTemplate {
  id: string;
  platformName: string;
  subjectId: ExternalSubjectId;
  gradeLevel: ExternalGradeLevel;
  title: string;
  subtitleZh: string;
  defaultLessonsPerWeek: number;
  baseUrl: string;
  lessons: readonly ExternalTemplateLessonSeed[];
}

export function gradeLevelToDifficultyTier(gradeLevel: ExternalGradeLevel): DifficultyTier {
  if (gradeLevel === 'g2-1' || gradeLevel === 'g2-2') return 1;
  if (gradeLevel === 'g3-1' || gradeLevel === 'g3-2') return 2;
  if (gradeLevel === 'g4-1' || gradeLevel === 'g4-2') return 3;
  return 4;
}

export const TAIWAN_EXTERNAL_COURSE_TEMPLATES: readonly ExternalCourseTemplate[] = [
  // ===================== 國語（小二上 ～ 小五下，完整彈性起點） =====================
  {
    id: 'tw-zh-g2-1',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g2-1',
    title: 'OneStudy+ 小二上國語（基礎認字與短文）',
    subtitleZh: '適合海外孩子從頭穩紮台灣國語字彙、量詞與生活短文',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      {
        title: '第 1 課：溫暖的家與日常語詞',
        starterFlashcards: [
          { prompt: '溫暖', answer: '唸出詞彙並口頭造一句話', isVocab: true },
          { prompt: '照顧', answer: '唸出詞彙並口頭造一句話', isVocab: true },
          { prompt: '陪伴', answer: '唸出詞彙並口頭造一句話', isVocab: true },
        ],
      },
      {
        title: '第 2 課：校園生活與好朋友',
        starterFlashcards: [
          { prompt: '分享', answer: '唸出詞彙並口頭造一句話', isVocab: true },
          { prompt: '合作', answer: '唸出詞彙並口頭造一句話', isVocab: true },
          { prompt: '禮貌', answer: '唸出詞彙並口頭造一句話', isVocab: true },
        ],
      },
      { title: '第 3 課：大自然的聲音（象聲詞與短文）' },
      { title: '第 4 課：常用部首家族（木、水、手、口）' },
      { title: '第 5 課：四季變化與天氣描寫' },
      { title: '第 6 課：動物小百科與量詞練習' },
      { title: '第 7 課：形近字辨析入門（請清晴情）' },
      { title: '第 8 課：看圖說故事與完整句型' },
    ],
  },
  {
    id: 'tw-zh-g2-2',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g2-2',
    title: 'OneStudy+ 小二下國語（進階詞彙與閱讀）',
    subtitleZh: '銜接小三前的閱讀理解、標點符號與四字語詞暖身',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '第 1 課：春天的旅行與寫景詞語' },
      { title: '第 2 課：標點符號總動員（逗號、句號、問號、驚嘆號）' },
      { title: '第 3 課：童話寓言閱讀理解' },
      { title: '第 4 課：生活動作詞與「把／被」字句' },
      { title: '第 5 課：台灣夜市與美食介紹短文' },
      { title: '第 6 課：容易寫錯的形近字特訓' },
      { title: '第 7 課：因果句型（因為……所以……）' },
      { title: '第 8 課：長段短文抓重點練習' },
    ],
  },
  {
    id: 'tw-zh-g3-1',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g3-1',
    title: 'OneStudy+ 小三上國語（中年級起步）',
    subtitleZh: '中年級標準課文結構：段落大意、成語入門、修辭與改錯字',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '第 1 課：開學新氣象與記敘文結構' },
      { title: '第 2 課：譬喻修辭與生動描寫' },
      { title: '第 3 課：自然觀察日記與說明文' },
      { title: '第 4 課：生活成語故事入門' },
      { title: '第 5 課：形近字與改錯字實戰' },
      { title: '第 6 課：節慶文化與台灣風情' },
      { title: '第 7 課：擬人法與童詩賞析' },
      { title: '第 8 課：關聯詞造句（雖然……但是……）' },
      { title: '第 9 課：人物特質描寫與閱讀推論' },
      { title: '第 10 課：學期綜合閱讀測驗策略' },
    ],
  },
  {
    id: 'tw-zh-g3-2',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g3-2',
    title: 'OneStudy+ 小三下國語（閱讀與成語強化）',
    subtitleZh: '為小四打底：四字成語、量詞搭配、長文摘要與寫作句型',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '第 1 課：探索家鄉與遊記寫作' },
      { title: '第 2 課：排比與誇飾修辭認識' },
      { title: '第 3 課：動物故事與成語典故' },
      { title: '第 4 課：科學小品文閱讀抓關鍵句' },
      { title: '第 5 課：多音字與破音字辨析' },
      { title: '第 6 課：書信格式與應用文入門' },
      { title: '第 7 課：量詞與精準動詞搭配' },
      { title: '第 8 課：名人成長故事與心得表達' },
      { title: '第 9 課：同義詞與反義詞辨析' },
      { title: '第 10 課：閱讀長文比較與推論' },
    ],
  },
  {
    id: 'tw-zh-g4-1',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g4-1',
    title: 'OneStudy+ 小四上國語（108 課綱核心）',
    subtitleZh: '小四重點：段落大意、記敘文六要素、台灣自然與文化長文',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '第 1 課：台灣山林與自然寫景' },
      { title: '第 2 課：記敘文六要素與事件順序' },
      { title: '第 3 課：成語應用與情境判斷' },
      { title: '第 4 課：科普說明文與圖表閱讀' },
      { title: '第 5 課：高頻易錯形近字大掃除' },
      { title: '第 6 課：古典寓言與白話翻譯' },
      { title: '第 7 課：對話描寫與標點進階' },
      { title: '第 8 課：人物傳記與觀點歸納' },
      { title: '第 9 課：假設與條件句型（如果……就……）' },
      { title: '第 10 課：議論文入門與舉例論證' },
    ],
  },
  {
    id: 'tw-zh-g4-2',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g4-2',
    title: 'OneStudy+ 小四下國語（進階閱讀銜接）',
    subtitleZh: '銜接高年級：長篇敘事推論、修辭綜合、古典故事與改錯字',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '第 1 課：海洋生態與環保議題閱讀' },
      { title: '第 2 課：設問、映襯與轉化修辭' },
      { title: '第 3 課：歷史人物故事與成語活用' },
      { title: '第 4 課：說明文結構（總分總）分析' },
      { title: '第 5 課：破音字與同音異字特訓' },
      { title: '第 6 課：台灣在地文化與工藝專題' },
      { title: '第 7 課：複雜複句（不但……而且……／既然……就……）' },
      { title: '第 8 課：跨文本比較閱讀技巧' },
      { title: '第 9 課：創意故事與轉折情節' },
      { title: '第 10 課：小四升小五綜合能力檢核' },
    ],
  },
  {
    id: 'tw-zh-g5-1',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g5-1',
    title: 'OneStudy+ 小五上國語（高年級銜接）',
    subtitleZh: '台灣高年級標準：文言文入門、長篇閱讀素養、論說文與進階成語',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '第 1 課：古典小說選讀（草船借箭／智謀故事）' },
      { title: '第 2 課：文言小品與古今詞義比較' },
      { title: '第 3 課：論說文論點與論據拆解' },
      { title: '第 4 課：科學探究與長篇資訊整合' },
      { title: '第 5 課：高年級成語與諺語運用' },
      { title: '第 6 課：借代、雙關與進階修辭' },
      { title: '第 7 課：台灣文學與鄉土散文賞析' },
      { title: '第 8 課：精準改錯字與詞性辨別' },
    ],
  },
  {
    id: 'tw-zh-g5-2',
    platformName: 'OneStudy+',
    subjectId: 'chinese',
    gradeLevel: 'g5-2',
    title: 'OneStudy+ 小五下國語（高年級強化）',
    subtitleZh: '深化長文推論、古典詩詞賞析與多文本素養題',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '第 1 課：唐詩宋詞賞析與意象理解' },
      { title: '第 2 課：世界文化與跨國視野說明文' },
      { title: '第 3 課：深度人物刻畫與側面描寫' },
      { title: '第 4 課：社會議題思辨與正反論述' },
      { title: '第 5 課：古今成語誤用辨析' },
      { title: '第 6 課：素養導向多文本閱讀實戰' },
    ],
  },

  // ===================== 數學（小二 ～ 小五，中文術語與 108 課綱銜接） =====================
  {
    id: 'tw-math-g2',
    platformName: 'OneStudy+',
    subjectId: 'math',
    gradeLevel: 'g2-2',
    title: 'OneStudy+ 小二數學（乘法、時間與長度基礎）',
    subtitleZh: '建立台灣中文數學名詞基礎：九九乘法、幾點幾分、公分公尺與分數入門',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：三位數的位值與加減' },
      { title: '單元 2：九九乘法與陣列應用', pairedQuestHint: 'math-t1-arrays' },
      { title: '單元 3：認識時鐘（幾點幾分與經過時間）' },
      { title: '單元 4：公分與公尺的長度測量' },
      { title: '單元 5：單位分數與平分概念', pairedQuestHint: 'math-t1-fractions-intro' },
      { title: '單元 6：平面圖形、周長與數格子面積', pairedQuestHint: 'math-t1-shapes' },
    ],
  },
  {
    id: 'tw-math-g3',
    platformName: 'OneStudy+',
    subjectId: 'math',
    gradeLevel: 'g3-2',
    title: 'OneStudy+ 小三數學（除法、等值分數、面積與度量衡）',
    subtitleZh: '核心銜接：直式除法與餘數、等值分數、長方形面積周長、公克公斤與公升毫升',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：除法與餘數應用題', pairedQuestHint: 'math-t2-division' },
      { title: '單元 2：分數的認識與等值分數', pairedQuestHint: 'math-t2-equiv-fractions' },
      { title: '單元 3：周長與面積的區別與逆推', pairedQuestHint: 'math-t2-area-perim-mix' },
      { title: '單元 4：公升與毫升的容量換算' },
      { title: '單元 5：公克與公斤的重量計算' },
      { title: '單元 6：兩步驟線段圖應用題' },
      { title: '單元 7：一位小數的加減運算' },
      { title: '單元 8：24 小時制與跨小時時間計算' },
    ],
  },
  {
    id: 'tw-math-g4',
    platformName: 'OneStudy+',
    subjectId: 'math',
    gradeLevel: 'g4-1',
    title: 'OneStudy+ 小四數學（108 課綱核心單元）',
    subtitleZh: '大數、角度、因數倍數、分數加減、小數乘法與四則混合計算',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：一億以內的數與概數（四捨五入）' },
      { title: '單元 2：因數、倍數與質數認識', pairedQuestHint: 'math-t3-factors-primes' },
      { title: '單元 3：角度測量、銳角鈍角與平角' },
      { title: '單元 4：真分數、假分數與帶分數互換' },
      { title: '單元 5：同分母與異分母分數加減' },
      { title: '單元 6：兩步驟四則運算與括號規則' },
      { title: '單元 7：二位小數與小數乘法' },
      { title: '單元 8：長條圖、折線圖與統計報讀' },
    ],
  },
  {
    id: 'tw-math-g5',
    platformName: 'OneStudy+',
    subjectId: 'math',
    gradeLevel: 'g5-1',
    title: 'OneStudy+ 小五數學（高年級銜接）',
    subtitleZh: '最大公因數與最小公倍數、異分母通分、多邊形面積、長方體體積與比率百分比',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：公因數、最大公因數與公倍數', pairedQuestHint: 'math-t3-factors-primes' },
      { title: '單元 2：擴分、約分與異分母分數加減' },
      { title: '單元 3：平行四邊形、三角形與梯形面積' },
      { title: '單元 4：長方體與正方體的體積與表面積' },
      { title: '單元 5：分數的乘法與應用題' },
      { title: '單元 6：小數的乘除與比率百分比' },
      { title: '單元 7：線對稱圖形與立體展開圖' },
      { title: '單元 8：時間的乘除與速率概念入門' },
    ],
  },

  // ===================== 自然科學（小三 ～ 小五，直接對齊台灣 108 課綱！） =====================
  {
    id: 'tw-sci-g3',
    platformName: 'OneStudy+',
    subjectId: 'science',
    gradeLevel: 'g3-1',
    title: 'OneStudy+ 小三自然（108 課綱分科起步）',
    subtitleZh: '台灣小學從小三開始分自然科：植物身體、空氣與水、動物運動、磁鐵奧秘',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：植物的身體（根莖葉花果實）', pairedQuestHint: 'sci-g3-plant-body' },
      { title: '單元 2：空氣與水的特性及三態變化', pairedQuestHint: 'sci-g3-air-water' },
      { title: '單元 3：動物的構造與運動方式', pairedQuestHint: 'sci-g3-animal-moves' },
      { title: '單元 4：磁鐵的磁極、磁力與生活應用', pairedQuestHint: 'sci-g3-magnet-lab' },
    ],
  },
  {
    id: 'tw-sci-g4',
    platformName: 'OneStudy+',
    subjectId: 'science',
    gradeLevel: 'g4-1',
    title: 'OneStudy+ 小四自然（電路、月亮、昆蟲與水的移動）',
    subtitleZh: '每單元直接配對 QuestVault 探索館 108 課綱互動科學圖解！',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：燈泡亮了！串聯與並聯電路', pairedQuestHint: 'sci-g4-circuits' },
      { title: '單元 2：水的毛細現象與虹吸移動', pairedQuestHint: 'sci-g4-water-move' },
      { title: '單元 3：月亮盈虧變化與觀星方位', pairedQuestHint: 'sci-g4-moon-sky' },
      { title: '單元 4：昆蟲的身體特徵與完全變態', pairedQuestHint: 'sci-g4-insects' },
    ],
  },
  {
    id: 'tw-sci-g5',
    platformName: 'OneStudy+',
    subjectId: 'science',
    gradeLevel: 'g5-1',
    title: 'OneStudy+ 小五自然（燃燒、太陽系、熱傳播與力）',
    subtitleZh: '高年級實驗重點：氧氣與燃燒、太陽四季、熱傳導對流輻射、力與植物繁殖',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：空氣組成、氧氣二氧化碳與燃燒', pairedQuestHint: 'sci-g5-air-fire' },
      { title: '單元 2：太陽視運動、四季與星空星座', pairedQuestHint: 'sci-g5-solar-stars' },
      { title: '單元 3：熱的傳播（傳導、對流、輻射）', pairedQuestHint: 'sci-g5-heat-transfer' },
      { title: '單元 4：力與運動、摩擦力與植物繁殖', pairedQuestHint: 'sci-g5-force-plants' },
    ],
  },

  // ===================== 台灣社會與史地（小三 ～ 小五，海歸必補！） =====================
  {
    id: 'tw-soc-g3',
    platformName: 'OneStudy+',
    subjectId: 'social',
    gradeLevel: 'g3-1',
    title: 'OneStudy+ 小三社會（班級自治、消費理財與家鄉認識）',
    subtitleZh: '認識台灣社區自治、聰明消費、台灣地名由來與家鄉特產',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：班級會議與民主自治規則', pairedQuestHint: 'soc-g3-class-democracy' },
      { title: '單元 2：需要與想要、儲蓄與聰明消費', pairedQuestHint: 'soc-g3-smart-shopping' },
      { title: '單元 3：台灣有趣的地名由來', pairedQuestHint: 'soc-g3-place-names' },
      { title: '單元 4：台灣家鄉產業與在地特產', pairedQuestHint: 'soc-g3-hometown-goods' },
    ],
  },
  {
    id: 'tw-soc-g4',
    platformName: 'OneStudy+',
    subjectId: 'social',
    gradeLevel: 'g4-1',
    title: 'OneStudy+ 小四社會（地圖、台灣地形、原住民與老街）',
    subtitleZh: '海歸孩子最關鍵的台灣地理與原住民族文化入門！',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：地圖比例尺、圖例與方位判讀', pairedQuestHint: 'soc-g4-map-skills' },
      { title: '單元 2：台灣五大地形與氣候特色', pairedQuestHint: 'soc-g4-taiwan-landforms' },
      { title: '單元 3：台灣原住民族文化與祭典', pairedQuestHint: 'soc-g4-indigenous-culture' },
      { title: '單元 4：台灣老街歷史與公共服務', pairedQuestHint: 'soc-g4-old-streets-services' },
    ],
  },
  {
    id: 'tw-soc-g5',
    platformName: 'OneStudy+',
    subjectId: 'social',
    gradeLevel: 'g5-1',
    title: 'OneStudy+ 小五社會（台灣史：荷西、明鄭、清領到現代民主）',
    subtitleZh: '完整串聯台灣歷史時間軸，每單元直連 QuestVault 社會探索館！',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：台灣的地理位置與東亞海域', pairedQuestHint: 'soc-g5-taiwan-position' },
      { title: '單元 2：大航海時代（荷西與明鄭時期）', pairedQuestHint: 'soc-g5-age-of-sail' },
      { title: '單元 3：清領時期開港通商（茶、糖、樟腦）', pairedQuestHint: 'soc-g5-qing-tea-sugar' },
      { title: '單元 4：日治時期建設到現代民主台灣', pairedQuestHint: 'soc-g5-modern-democracy' },
    ],
  },
];

interface KeywordRule {
  keywords: string[];
  matchQuestIds?: string[];
  matchTitleKeywords?: string[];
}

const AUTO_MATCH_RULES: readonly KeywordRule[] = [
  // Science
  { keywords: ['電路', '串聯', '並聯', '燈泡', '電池'], matchQuestIds: ['sci-g4-circuits'] },
  { keywords: ['毛細', '虹吸', '水的移動'], matchQuestIds: ['sci-g4-water-move'] },
  { keywords: ['月亮', '月相', '盈虧'], matchQuestIds: ['sci-g4-moon-sky'] },
  { keywords: ['昆蟲', '蝴蝶', '變態'], matchQuestIds: ['sci-g4-insects'] },
  { keywords: ['植物', '根莖葉'], matchQuestIds: ['sci-g3-plant-body'] },
  { keywords: ['空氣', '三態', '水蒸氣'], matchQuestIds: ['sci-g3-air-water'] },
  { keywords: ['動物', '運動方式'], matchQuestIds: ['sci-g3-animal-moves'] },
  { keywords: ['磁鐵', '磁極', '磁力'], matchQuestIds: ['sci-g3-magnet-lab'] },
  { keywords: ['燃燒', '氧氣', '二氧化碳'], matchQuestIds: ['sci-g5-air-fire'] },
  { keywords: ['太陽', '星座', '星空', '四季'], matchQuestIds: ['sci-g5-solar-stars'] },
  { keywords: ['傳導', '對流', '輻射', '熱的傳播'], matchQuestIds: ['sci-g5-heat-transfer'] },
  { keywords: ['摩擦力', '力與運動', '繁殖'], matchQuestIds: ['sci-g5-force-plants'] },
  // Social
  { keywords: ['自治', '班級會議', '班規'], matchQuestIds: ['soc-g3-class-democracy'] },
  { keywords: ['消費', '儲蓄', '需要與想要'], matchQuestIds: ['soc-g3-smart-shopping'] },
  { keywords: ['地名'], matchQuestIds: ['soc-g3-place-names'] },
  { keywords: ['特產', '家鄉產業'], matchQuestIds: ['soc-g3-hometown-goods'] },
  { keywords: ['比例尺', '地圖', '圖例'], matchQuestIds: ['soc-g4-map-skills'] },
  { keywords: ['地形', '盆地', '平原', '山脈', '氣候'], matchQuestIds: ['soc-g4-taiwan-landforms'] },
  { keywords: ['原住民', '祭典'], matchQuestIds: ['soc-g4-indigenous-culture'] },
  { keywords: ['老街', '公共服務'], matchQuestIds: ['soc-g4-old-streets-services'] },
  { keywords: ['地理位置', '東亞', '海域'], matchQuestIds: ['soc-g5-taiwan-position'] },
  { keywords: ['大航海', '荷西', '明鄭', '鄭成功'], matchQuestIds: ['soc-g5-age-of-sail'] },
  { keywords: ['清領', '開港', '樟腦', '茶糖'], matchQuestIds: ['soc-g5-qing-tea-sugar'] },
  { keywords: ['日治', '現代', '民主'], matchQuestIds: ['soc-g5-modern-democracy'] },
  // Math
  { keywords: ['九九乘法', '陣列', '乘法'], matchTitleKeywords: ['array', 'multiply', 'multiplication'] },
  { keywords: ['除法', '餘數'], matchTitleKeywords: ['division', 'remainder'] },
  { keywords: ['等值分數', '擴分', '約分', '通分'], matchTitleKeywords: ['equiv', 'fraction'] },
  { keywords: ['單位分數', '真分數', '假分數', '帶分數', '分數'], matchTitleKeywords: ['fraction'] },
  { keywords: ['因數', '倍數', '質數'], matchQuestIds: ['math-t3-factors-primes'] },
  { keywords: ['面積', '周長'], matchTitleKeywords: ['area', 'perimeter'] },
  { keywords: ['體積', '表面積', '長方體', '正方體'], matchTitleKeywords: ['volume', 'prism'] },
  { keywords: ['時鐘', '幾點幾分', '24 小時', '經過時間'], matchTitleKeywords: ['clock', 'time', '24-hour'] },
  { keywords: ['公升', '毫升', '容量'], matchTitleKeywords: ['liter', 'liquid', 'capacity', 'volume'] },
  { keywords: ['公克', '公斤', '重量'], matchTitleKeywords: ['gram', 'mass', 'weight'] },
  { keywords: ['公分', '公尺', '長度'], matchTitleKeywords: ['meter', 'length', 'ruler'] },
  { keywords: ['角度', '銳角', '鈍角'], matchTitleKeywords: ['angle'] },
  { keywords: ['小數'], matchTitleKeywords: ['decimal'] },
  { keywords: ['線段圖', '兩步驟'], matchTitleKeywords: ['bar', 'step', 'share'] },
  // Chinese skill keywords (leave story-specific lessons unmapped so Tier 2/3 kick in cleanly!)
  { keywords: ['部首'], matchTitleKeywords: ['部首'] },
  { keywords: ['形近字', '改錯字', '錯別字'], matchTitleKeywords: ['形近字', '改錯字'] },
  { keywords: ['成語', '量詞'], matchTitleKeywords: ['成語', '量詞'] },
  { keywords: ['句型', '關聯詞', '因為', '雖然', '如果'], matchTitleKeywords: ['句型', '造句'] },
];

/**
 * Attempts a high-confidence match between an external lesson title and a built-in QuestVault
 * quest. Returns `undefined` when no strong match exists so the lesson cleanly falls back to
 * Tier-2 (custom vocab/Q&A flashcards) or Tier-3 (universal 30s blind recall voice check).
 */
export function autoMatchQuestVaultPair(
  lessonTitle: string,
  subjectId: ExternalSubjectId,
  gradeLevel: ExternalGradeLevel,
  catalog: readonly SchedulableQuestOption[],
  explicitHintId?: string,
): { questSetId: string; title: string } | undefined {
  if (explicitHintId) {
    const exact = catalog.find((q) => q.questSetId === explicitHintId);
    if (exact) return { questSetId: exact.questSetId, title: exact.title };
  }

  const normalized = lessonTitle.toLowerCase();
  const targetCoreSubject = mapExternalSubjectToCoreSubject(subjectId);
  const targetTier = gradeLevelToDifficultyTier(gradeLevel);

  // Filter catalog by compatible domain
  const domainCatalog = catalog.filter((q) => {
    if (subjectId === 'science') return q.questSetId.startsWith('sci-');
    if (subjectId === 'social') return q.questSetId.startsWith('soc-');
    if (subjectId === 'math') return q.subjectId === 'math' && !q.questSetId.startsWith('logic-');
    if (subjectId === 'english') return q.subjectId === 'english';
    return q.subjectId === targetCoreSubject && !q.questSetId.startsWith('sci-') && !q.questSetId.startsWith('soc-');
  });

  for (const rule of AUTO_MATCH_RULES) {
    const hit = rule.keywords.some((kw) => normalized.includes(kw.toLowerCase()));
    if (!hit) continue;

    if (rule.matchQuestIds) {
      for (const id of rule.matchQuestIds) {
        const found = domainCatalog.find((q) => q.questSetId === id);
        if (found) return { questSetId: found.questSetId, title: found.title };
      }
    }

    if (rule.matchTitleKeywords) {
      const candidates = domainCatalog.filter((q) => {
        const hay = `${q.questSetId} ${q.title} ${q.categoryZh}`.toLowerCase();
        return rule.matchTitleKeywords!.some((kw) => hay.includes(kw.toLowerCase()));
      });
      if (candidates.length > 0) {
        // Prefer closest grade tier
        candidates.sort(
          (a, b) => Math.abs((a.tier ?? targetTier) - targetTier) - Math.abs((b.tier ?? targetTier) - targetTier),
        );
        return { questSetId: candidates[0].questSetId, title: candidates[0].title };
      }
    }
  }

  return undefined;
}

export function instantiateExternalTemplate(
  template: ExternalCourseTemplate,
  player: PlayerState,
  nowIso: string = new Date().toISOString(),
): ExternalCourseTrack {
  const catalog = listAllSchedulableQuests(player);
  const trackId = `ext-${template.id}-${Date.now().toString(36)}`;
  const lessons: ExternalCourseLesson[] = template.lessons.map((seed, idx) => {
    const hasStarterCards = Boolean(seed.starterFlashcards && seed.starterFlashcards.length > 0);
    const matched = hasStarterCards
      ? undefined
      : autoMatchQuestVaultPair(
          seed.title,
          template.subjectId,
          template.gradeLevel,
          catalog,
          seed.pairedQuestHint,
        );
    return {
      id: `${template.id}-l${idx + 1}`,
      title: seed.title,
      ...(matched ? { pairedQuestSetId: matched.questSetId, pairedQuestTitle: matched.title } : {}),
      ...(hasStarterCards ? { customFlashcards: seed.starterFlashcards } : {}),
    };
  });

  return {
    id: trackId,
    platformName: template.platformName,
    subjectId: template.subjectId,
    gradeLevel: template.gradeLevel,
    title: template.title,
    baseUrl: template.baseUrl,
    lessonsPerWeek: template.defaultLessonsPerWeek,
    lessons,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Parses a parent-pasted syllabus (one lesson per line) into an ExternalCourseTrack.
 * Supported line formats:
 *   - `第 1 課：草船借箭`
 *   - `第 1 課：草船借箭 | https://live-study.oneclass.com.tw/...`
 *   - `第 1 課：草船借箭 | https://... | 神機妙算、疑惑、承擔`
 *   - `單元 3：概數 | 四捨五入口訣 = 看下一位滿5進1`
 */
export function buildCustomExternalCourseTrack(
  params: {
    platformName?: string;
    subjectId: ExternalSubjectId;
    gradeLevel: ExternalGradeLevel;
    title: string;
    baseUrl?: string;
    lessonsPerWeek: number;
    rawSyllabusText: string;
  },
  player: PlayerState,
  nowIso: string = new Date().toISOString(),
): ExternalCourseTrack | null {
  const lines = params.rawSyllabusText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const catalog = listAllSchedulableQuests(player);
  const trackId = `ext-custom-${params.subjectId}-${Date.now().toString(36)}`;
  const lessons: ExternalCourseLesson[] = [];

  for (let i = 0; i < lines.length && lessons.length < 40; i++) {
    const parts = lines[i].split('|').map((p) => p.trim());
    const lessonTitle = parts[0]?.replace(/^[-•·]\s*/, '').trim().slice(0, 100);
    if (!lessonTitle) continue;

    let url: string | undefined;
    let flashcardRaw = '';
    for (let pIdx = 1; pIdx < parts.length; pIdx++) {
      const seg = parts[pIdx];
      if (!seg) continue;
      const safeUrl = sanitizeExternalUrl(seg);
      if (safeUrl && !url) {
        url = safeUrl;
      } else if (/^[a-z][a-z0-9+.-]*:/i.test(seg)) {
        // Rejected/unsafe URL scheme (e.g. javascript:, data:) — discard cleanly instead of parsing as flashcard
        continue;
      } else {
        flashcardRaw = flashcardRaw ? `${flashcardRaw}\n${seg}` : seg;
      }
    }

    const customFlashcards = flashcardRaw ? parseCustomFlashcardsText(flashcardRaw) : [];
    // When parent explicitly supplies custom flashcards/vocab for a lesson, honor them (Tier 2)
    // instead of letting an auto-matched built-in quest shadow the parent's flashcards.
    const matched =
      customFlashcards.length > 0
        ? undefined
        : autoMatchQuestVaultPair(
            lessonTitle,
            params.subjectId,
            params.gradeLevel,
            catalog,
          );

    lessons.push({
      id: `${trackId}-l${i + 1}`,
      title: lessonTitle,
      ...(url ? { url } : {}),
      ...(matched ? { pairedQuestSetId: matched.questSetId, pairedQuestTitle: matched.title } : {}),
      ...(customFlashcards.length > 0 ? { customFlashcards } : {}),
    });
  }

  if (lessons.length === 0) return null;

  const safeBaseUrl = sanitizeExternalUrl(params.baseUrl) ?? ONESTUDY_DEFAULT_URL;
  return {
    id: trackId,
    platformName: params.platformName?.trim().slice(0, 40) || 'OneStudy+',
    subjectId: params.subjectId,
    gradeLevel: params.gradeLevel,
    title: params.title.trim().slice(0, 80) || '自訂線上課程',
    baseUrl: safeBaseUrl,
    lessonsPerWeek: Math.max(0.5, Math.min(7, params.lessonsPerWeek || 1)),
    lessons,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
