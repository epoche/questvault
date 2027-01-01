/**
 * Lazy-loaded Taiwan 108 Curriculum (G2–G5) external course templates and
 * keyword-based QuestVault quest auto-matcher.
 *
 * Includes:
 * - Official verbatim OneStudy+ 115 學年度 public chapter lists (https://live-study.oneclass.com.tw)
 *   across all three Taiwan textbook publishers: 南一 (nani), 康軒 (kanghsuan), and 翰林 (hanlin),
 *   covering G2–G5 上／下學期 (國語、數學、小二生活、小三～小五自然與社會).
 * - Generic 108 課綱 starter templates (publisher: 'generic') clearly labeled as publisher-agnostic.
 *
 * IMPORTANT: Only dynamically import this module from lazy Parent views so it
 * never pulls subject catalogs into the Home entry chunk.
 */

import {
  EXTERNAL_GRADE_LABELS,
  EXTERNAL_PUBLISHER_META,
  EXTERNAL_SUBJECT_META,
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
  ExternalPublisherId,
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
  publisher: ExternalPublisherId;
  /** School year tag when sourced directly from official OneStudy+ public catalog */
  sourceNoteZh: string;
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
  if (gradeLevel === 'g5-1' || gradeLevel === 'g5-2') return 4;
  if (gradeLevel === 'g6-1' || gradeLevel === 'g6-2') return 5;
  return 4;
}

const ONESTUDY_PRODUCT_URL: Record<Exclude<ExternalGradeLevel, 'custom'>, string> = {
  'g2-1': 'https://live-study.oneclass.com.tw/product/115_02_01_E_00_SET',
  'g2-2': 'https://live-study.oneclass.com.tw/product/115_02_02_E_00_SET',
  'g3-1': 'https://live-study.oneclass.com.tw/product/115_03_01_E_00_SET',
  'g3-2': 'https://live-study.oneclass.com.tw/product/115_03_02_E_00_SET',
  'g4-1': 'https://live-study.oneclass.com.tw/product/115_04_01_E_00_SET',
  'g4-2': 'https://live-study.oneclass.com.tw/product/115_04_02_E_00_SET',
  'g5-1': 'https://live-study.oneclass.com.tw/product/115_05_01_E_00_SET',
  'g5-2': 'https://live-study.oneclass.com.tw/product/115_05_02_E_00_SET',
  'g6-1': 'https://live-study.oneclass.com.tw/product/115_06_01_E_00_SET',
  'g6-2': 'https://live-study.oneclass.com.tw/product/115_06_02_E_00_SET',
};

interface CompactOneStudySeed {
  publisher: Exclude<ExternalPublisherId, 'generic'>;
  gradeLevel: Exclude<ExternalGradeLevel, 'custom'>;
  subjectId: Exclude<ExternalSubjectId, 'english'>;
  subtitleZh?: string;
  lessons: readonly string[];
}

function makeOneStudyTemplate(seed: CompactOneStudySeed): ExternalCourseTemplate {
  const pub = EXTERNAL_PUBLISHER_META[seed.publisher];
  const subj = EXTERNAL_SUBJECT_META[seed.subjectId];
  const gradeLabel = EXTERNAL_GRADE_LABELS[seed.gradeLevel];
  const semLabel = seed.gradeLevel.endsWith('-1') ? '115上' : '115下';
  const defaultPace =
    seed.subjectId === 'chinese' || seed.subjectId === 'math' ? 2 : 1;

  return {
    id: `os115-${seed.publisher}-${seed.subjectId}-${seed.gradeLevel}`,
    platformName: 'OneStudy+',
    publisher: seed.publisher,
    sourceNoteZh: `對照 OneStudy+ 官網 ${semLabel} 公開章節`,
    subjectId: seed.subjectId,
    gradeLevel: seed.gradeLevel,
    title: `OneStudy+ ${gradeLabel}${subj.labelZh}（${pub.labelZh}）`,
    subtitleZh:
      seed.subtitleZh ??
      `對照 OneStudy+ 官網 ${semLabel} ${pub.labelZh}真實課目（共 ${seed.lessons.length} 單元），匯入後可隨時編輯課名或補生字卡。`,
    defaultLessonsPerWeek: defaultPace,
    baseUrl: ONESTUDY_PRODUCT_URL[seed.gradeLevel],
    lessons: seed.lessons.map((title) => ({ title })),
  };
}

const SOCIAL_NUMBERED_SUBTITLE =
  '已對齊台灣 108 課綱社會單元名稱並支援 QuestVault 社會探索館自動配對，匯入後仍可隨時自訂編輯。';

/**
 * Verbatim public chapter lists collected from https://live-study.oneclass.com.tw/product/115_*
 * across all three Taiwan elementary textbook publishers (南一 / 康軒 / 翰林), Grades 2–5.
 */
const ONESTUDY_115_SEEDS: readonly CompactOneStudySeed[] = [
  // =========================================================================
  // 國小二年級上學期（115上 · 115_02_01_E_00_SET）
  // =========================================================================
  {
    publisher: 'nani',
    gradeLevel: 'g2-1',
    subjectId: 'chinese',
    lessons: [
      'L01 打招呼',
      'L02 爬梯子',
      'L03 勇氣樹',
      'L04 一天的時間',
      'L05 小書蟲',
      'L06 從自己開始',
      'L07 等兔子來撞樹',
      'L08 角和腳',
      'L09 赤腳國王',
      'L10 去農場玩',
      'L11 幸福湯圓',
      'L12 到野外上課',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g2-1',
    subjectId: 'chinese',
    lessons: [
      'L01 新學年新希望',
      'L02 一起做早餐',
      'L03 走過小巷',
      'L04 運動會',
      'L05 坐竹籃船',
      'L06 小鎮的柿餅節',
      'L07 國王的新衣裳',
      'L08 「聰明」的小熊',
      'L09 大象有多重？',
      'L10 新年快樂',
      'L11 遠方來的黑皮',
      'L12 我愛冬天',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g2-1',
    subjectId: 'chinese',
    lessons: [
      'L01 我的心情',
      'L02 彩色的天空',
      'L03 國王做新衣',
      'L04 水草下的呱呱',
      'L05 沙灘上的畫',
      'L06 草叢裡的星星',
      'L07 不一樣的美食',
      'L08 美食分享日',
      'L09 好味道',
      'L10 加加減減',
      'L11 奇怪的門',
      'L12 詠鵝',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g2-1',
    subjectId: 'math',
    lessons: [
      '第1單元 數到300',
      '第2單元 二位數的加減',
      '第3單元 幾公分',
      '第4單元 加減的關係與應用',
      '第5單元 容量',
      '第6單元 兩步驟的加減',
      '第7單元 2、5、4、8的乘法',
      '第8單元 幾時幾分',
      '第9單元 3、6、7、9的乘法',
      '第10單元 平面圖形',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g2-1',
    subjectId: 'math',
    lessons: [
      '第1單元 200以內的數',
      '第2單元 二位數的直式加減',
      '第3單元 量長度',
      '第4單元 加減關係與應用',
      '第5單元 面積的大小比較',
      '第6單元 兩步驟的加減',
      '第7單元 2、5、4、8的乘法',
      '第8單元 幾時幾分',
      '第9單元 3、6、9、7的乘法',
      '第10單元 容量與重量',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g2-1',
    subjectId: 'math',
    lessons: [
      '第1單元 200以內的數',
      '第2單元 二位數的加減法',
      '第3單元 認識公分',
      '第4單元 加減應用',
      '第5單元 容量',
      '第6單元 加減兩步驟',
      '第7單元 乘法(一)',
      '第8單元 時間',
      '第9單元 乘法(二)',
      '第10單元 面的大小比較',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g2-1',
    subjectId: 'life',
    lessons: [
      '主題1 標誌與生活',
      '主題2 吸住了',
      '主題3 我愛泡泡',
      '主題4 大樹',
      '主題5 和風做朋友',
      '主題6 冬天',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g2-1',
    subjectId: 'life',
    subtitleZh: '對照 OneStudy+ 官網 115上康軒生活公開章節（官網目前列出主題3～主題6，生活科康軒版無內建測驗）。',
    lessons: [
      '主題3 玩泡泡',
      '主題4 學校附近',
      '主題5 歲末傳情',
      '主題6 米粒魔術師',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g2-1',
    subjectId: 'life',
    subtitleZh: '對照 OneStudy+ 官網 115上翰林生活公開章節（官網目前列出主題4～主題6，生活科翰林版無內建測驗）。',
    lessons: [
      '主題4 學校附近',
      '主題5 美麗的色彩',
      '主題6 溫暖過冬天',
    ],
  },

  // =========================================================================
  // 國小二年級下學期（115下 · 115_02_02_E_00_SET）
  // =========================================================================
  {
    publisher: 'nani',
    gradeLevel: 'g2-2',
    subjectId: 'chinese',
    lessons: [
      'L01 彩色心情',
      'L02 勇敢超人',
      'L03 小波氣球飛上天',
      'L04 小水珠，去哪裡',
      'L05 生日快樂',
      'L06 給地球的一封信',
      'L07 傘',
      'L08 老園丁的話',
      'L09 小小說書人',
      'L10 點金術',
      'L11 我喜歡你',
      'L12 如果，我的房間',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g2-2',
    subjectId: 'chinese',
    lessons: [
      'L01 春天的顏色',
      'L02 花衣裳',
      'L03 彩色王國',
      'L04 爸爸',
      'L05 我的家人',
      'L06 愛笑的大樹',
      'L07 月光河',
      'L08 黃狗生蛋',
      'L09 神筆馬良',
      'L10 小熊的邀請',
      'L11 小讀者樂園',
      'L12 巨人山',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g2-2',
    subjectId: 'chinese',
    lessons: [
      'L01 種子旅行真奇妙',
      'L02 小水滴愛上探險',
      'L03 紫斑蝶向北飛',
      'L04 一場雨',
      'L05 笑容回來了',
      'L06 好好的說話',
      'L07 色彩變變變',
      'L08 孵蛋的男孩',
      'L09 點亮世界的人',
      'L10 醜小鴨',
      'L11 蜘蛛救蛋',
      'L12 玉兔搗藥',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g2-2',
    subjectId: 'math',
    lessons: [
      '第1單元 數到1000',
      '第2單元 加加減減',
      '第3單元 幾公尺',
      '第4單元 年月日',
      '第5單元 0、1、10的乘法',
      '第6單元 重量',
      '第7單元 兩步驟的計算',
      '第8單元 分東西',
      '第9單元 單位分數',
      '第10單元 面的大小與立體',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g2-2',
    subjectId: 'math',
    lessons: [
      '第1單元 1000以內的數',
      '第2單元 三位數的加減',
      '第3單元 平面圖形',
      '第4單元 年、月、日',
      '第5單元 乘法',
      '第6單元 兩步驟應用問題',
      '第7單元 公尺與公分',
      '第8單元 分類與立體形體',
      '第9單元 分分看',
      '第10單元 分數',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g2-2',
    subjectId: 'math',
    lessons: [
      '第1單元 1000以內的數',
      '第2單元 重量',
      '第3單元 加加減減',
      '第4單元 平面圖形與立體形體',
      '第5單元 乘法',
      '第6單元 公尺與公分',
      '第7單元 乘與加減兩步驟',
      '第8單元 年、月、日',
      '第9單元 分裝與平分',
      '第10單元 認識分數',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g2-2',
    subjectId: 'life',
    lessons: [
      '主題1 有你真好',
      '主題2 小種子長大了',
      '主題3 美麗的彩色世界',
      '主題4 環保達人',
      '主題5 光和影',
      '主題6 成長與學習',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g2-2',
    subjectId: 'life',
    lessons: [
      '主題1 減塑行動家',
      '主題2 奇妙的種子',
      '主題3 磁鐵真好玩',
      '主題4 有您真好',
      '主題5 彩色的世界',
      '主題6 我的成長故事',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g2-2',
    subjectId: 'life',
    lessons: [
      '主題1 減塑大作戰',
      '主題2 奇妙的種子',
      '主題3 米食好好吃',
      '主題4 下雨了',
      '主題5 影子變變變',
      '主題6 升上三年級',
    ],
  },

  // =========================================================================
  // 國小三年級上學期（115上 · 115_03_01_E_00_SET）
  // =========================================================================
  {
    publisher: 'nani',
    gradeLevel: 'g3-1',
    subjectId: 'chinese',
    lessons: [
      'L01 你好，新朋友',
      'L02 我們的約定',
      'L03 下課十分鐘',
      'L04 一顆黑點',
      'L05 火大了',
      'L06 我該怎麼辦？',
      'L07 最年輕的奶奶',
      'L08 魔「髮」哥哥',
      'L09 穿白袍的醫生伯伯',
      'L10 唉呀！誤會大了',
      'L11 石虎的告白',
      'L12 昆蟲的保命妙招',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g3-1',
    subjectId: 'chinese',
    lessons: [
      'L01 字的小旅行',
      'L02 妙故事點點名',
      'L03 繞口令村',
      'L04 小丑魚和海葵',
      'L05 飛舞的絲帶',
      'L06 小女生',
      'L07 淡水小鎮',
      'L08 安平古堡參觀記',
      'L09 馬太鞍的巴拉告',
      'L10 狐狸的故事',
      'L11 巨人的花園',
      'L12 模仿貓',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g3-1',
    subjectId: 'chinese',
    lessons: [
      'L01 時間是什麼',
      'L02 妙用便利貼',
      'L03 提早五分鐘',
      'L04 水滾了',
      'L05 為梨花撐傘',
      'L06 小鉛筆大學問',
      'L07 風的味道',
      'L08 寄居蟹找新家',
      'L09 阿塱壹古道',
      'L10 秋千上的婚禮',
      'L11 一路平安',
      'L12 不一樣的團圓',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g3-1',
    subjectId: 'math',
    lessons: [
      '第1單元 數到10000',
      '第2單元 四位數的加減',
      '第3單元 乘法',
      '第4單元 幾毫米',
      '第5單元 角、正方形和長方形',
      '第6單元 除法',
      '第7單元 公升和毫升',
      '第8單元 分數',
      '第9單元 圓',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g3-1',
    subjectId: 'math',
    lessons: [
      '第1單元 10000以內的數',
      '第2單元 四位數的加減',
      '第3單元 毫米',
      '第4單元 乘法',
      '第5單元 角',
      '第6單元 面積',
      '第7單元 除法',
      '第8單元 公升和毫升',
      '第9單元 分數',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g3-1',
    subjectId: 'math',
    lessons: [
      '第1單元 10000以內的數',
      '第2單元 10000以內的加減',
      '第3單元 毫米與數線',
      '第4單元 乘法',
      '第5單元 角與形狀',
      '第6單元 除法',
      '第7單元 公斤與公克',
      '第8單元 分數',
      '第9單元 列表與規律',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g3-1',
    subjectId: 'science',
    lessons: [
      '第1單元 認識植物',
      '第2單元 空氣和水',
      '第3單元 認識動物',
      '第4單元 磁鐵',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g3-1',
    subjectId: 'science',
    lessons: [
      '第1單元 多采多姿的植物',
      '第2單元 生活中的力',
      '第3單元 奇妙的空氣',
      '第4單元 廚房裡的科學',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g3-1',
    subjectId: 'science',
    lessons: [
      '第1單元 植物大發現',
      '第2單元 磁鐵好好玩',
      '第3單元 風與空氣',
      '第4單元 奇妙的溶解',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g3-1',
    subjectId: 'social',
    lessons: [
      '第1單元 我的新學習',
      '第2單元 學校生活',
      '第3單元 我的家庭',
      '第4單元 與人共好',
      '第5單元 我可以學更多',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g3-1',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 快樂的校園生活',
      '第2單元 班級自治與學習',
      '第3單元 溫暖的家庭生活',
      '第4單元 家庭與倫理互動',
      '第5單元 快樂成長與分享',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g3-1',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 我的新生活與學習',
      '第2單元 班級會議與校園規範',
      '第3單元 和諧的家庭生活',
      '第4單元 尊重與關懷他人',
      '第5單元 探索校園與安全',
    ],
  },

  // =========================================================================
  // 國小三年級下學期（115下 · 115_03_02_E_00_SET）
  // =========================================================================
  {
    publisher: 'nani',
    gradeLevel: 'g3-2',
    subjectId: 'chinese',
    lessons: [
      'L01 最美的模樣',
      'L02 玩玩具',
      'L03 愛玉的變身術',
      'L04 楊修猜字',
      'L05 唱反調',
      'L06 一飛沖天',
      'L07 井仔腳鹽田',
      'L08 和魚一起游泳',
      'L09 三峽老街樂藍染',
      'L10 地球的眼淚',
      'L11 枯木是大飯店',
      'L12 騎樓',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g3-2',
    subjectId: 'chinese',
    lessons: [
      'L01 許願',
      'L02 下雨的時候',
      'L03 遇見美如奶奶',
      'L04 工匠之祖',
      'L05 學田鼠開路',
      'L06 神奇密碼',
      'L07 油桐花˙五月雪',
      'L08 大自然的美術館',
      'L09 臺灣的山椒魚',
      'L10 漁夫和金魚',
      'L11 聰明的鼠鹿',
      'L12 還要跌幾次',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g3-2',
    subjectId: 'chinese',
    lessons: [
      'L01 拔不起來的筆',
      'L02 還差一點',
      'L03 用膝蓋跳舞的女孩',
      'L04 靜靜的淡水河',
      'L05 茶香鹿谷',
      'L06 月世界之旅',
      'L07 做泡菜',
      'L08 行人的守護者',
      'L09 就愛兩兩在一起',
      'L10 飛行員和小王子',
      'L11 畫龍點睛',
      'L12 掉進一個兔子洞',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g3-2',
    subjectId: 'math',
    lessons: [
      '第1單元 除法',
      '第2單元 公升和毫升',
      '第3單元 時間',
      '第4單元 兩步驟的計算',
      '第5單元 面積',
      '第6單元 公斤和公克',
      '第7單元 分數的加減',
      '第8單元 乘除的應用',
      '第9單元 小數',
      '第10單元 報讀表格',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g3-2',
    subjectId: 'math',
    lessons: [
      '第1單元 分數的加減',
      '第2單元 除法',
      '第3單元 尋找規律',
      '第4單元 公斤和公克',
      '第5單元 小數',
      '第6單元 圓',
      '第7單元 乘法與除法',
      '第8單元 時間',
      '第9單元 統計表',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g3-2',
    subjectId: 'math',
    lessons: [
      '第1單元 除法',
      '第2單元 公升與毫升',
      '第3單元 分數與加減',
      '第4單元 圓',
      '第5單元 兩步驟應用問題',
      '第6單元 一位小數',
      '第7單元 時間',
      '第8單元 乘與除',
      '第9單元 面積',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g3-2',
    subjectId: 'science',
    lessons: [
      '第1單元 種菜好好玩',
      '第2單元 溫度與物質變化的關係',
      '第3單元 天氣特派員',
      '第4單元 廚房中的科學',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g3-2',
    subjectId: 'science',
    lessons: [
      '第1單元 田園樂',
      '第2單元 溫度變化對物質的影響',
      '第3單元 我是動物解說員',
      '第4單元 天氣變變變',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g3-2',
    subjectId: 'science',
    lessons: [
      '第1單元 快樂小農夫',
      '第2單元 千變萬化的水',
      '第3單元 天氣停看聽',
      '第4單元 動物王國',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g3-2',
    subjectId: 'social',
    lessons: [
      '第1單元 居住的地方',
      '第2單元 地方生活',
      '第3單元 生活理財',
      '第4單元 居住地方的地名與故事',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g3-2',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 認識居住的地方',
      '第2單元 地方的特色與環境',
      '第3單元 居住地方的地名故事',
      '第4單元 地方的組織與服務',
      '第5單元 聰明消費與生活理財',
      '第6單元 愛護地方與生活環境',
      '第7單元 地方的節慶與活動',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g3-2',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 我居住的地方',
      '第2單元 地方的生活與互助',
      '第3單元 地名背後的故事',
      '第4單元 需要與想要（生活消費）',
      '第5單元 聰明儲蓄與理財',
      '第6單元 打造美好家園',
    ],
  },

  // =========================================================================
  // 國小四年級上學期（115上 · 115_04_01_E_00_SET）
  // =========================================================================
  {
    publisher: 'nani',
    gradeLevel: 'g4-1',
    subjectId: 'chinese',
    lessons: [
      'L01 窗口邊的臺灣欒樹',
      'L02 奶奶的排骨粥',
      'L03 充滿希望的五味屋',
      'L04 玉山之歌',
      'L05 高舉臺灣之光',
      'L06 臺灣的驕傲',
      'L07 到此「藝」遊',
      'L08 四季的頭髮',
      'L09 阿白觀察記',
      'L10 老鼠嫁女兒',
      'L11 豆粥婆婆',
      'L12 戴斗笠的地藏',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g4-1',
    subjectId: 'chinese',
    lessons: [
      'L01 水陸小高手',
      'L02 放學後',
      'L03 我的籃球夢',
      'L04 永遠的馬偕',
      'L05 假如給我三天光明',
      'L06 攀登生命的高峰',
      'L07 美味的一堂課',
      'L08 建築界的長頸鹿',
      'L09 請到我的家鄉來',
      'L10 奇幻旋律',
      'L11 兔子先生等等我',
      'L12 老鞋匠和小精靈',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g4-1',
    subjectId: 'chinese',
    lessons: [
      'L01 美麗島',
      'L02 請到我的家鄉來',
      'L03 鏡頭下的家鄉',
      'L04 飛行夢',
      'L05 月光下',
      'L06 又遠又近的月亮',
      'L07 松鼠先生的麵包',
      'L08 平凡的大俠',
      'L09 王子折箭',
      'L10 海中的熱帶雨林',
      'L11 美食島',
      'L12 寧靜的音樂會',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g4-1',
    subjectId: 'math',
    lessons: [
      '第1單元 一億以內的數',
      '第2單元 乘法',
      '第3單元 角度',
      '第4單元 除法',
      '第5單元 三角形',
      '第6單元 分數',
      '第7單元 數量關係',
      '第8單元 整數四則',
      '第9單元 小數',
      '第10單元 長度',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g4-1',
    subjectId: 'math',
    lessons: [
      '第1單元 一億以內的數',
      '第2單元 整數的乘法',
      '第3單元 角度',
      '第4單元 整數的除法',
      '第5單元 公里',
      '第6單元 三角形',
      '第7單元 小數',
      '第8單元 整數四則計算',
      '第9單元 分數',
      '第10單元 統計圖',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g4-1',
    subjectId: 'math',
    lessons: [
      '第1單元 一億以內的數',
      '第2單元 乘法',
      '第3單元 角度',
      '第4單元 假分數與帶分數',
      '第5單元 公里',
      '第6單元 除法',
      '第7單元 三角形與全等',
      '第8單元 兩步驟問題',
      '第9單元 二位小數',
      '第10單元 統計圖表',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g4-1',
    subjectId: 'science',
    lessons: [
      '第1單元 地球的夥伴—日月星辰',
      '第2單元 水中世界',
      '第3單元 光和能源',
      '第4單元 電路好好玩',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g4-1',
    subjectId: 'science',
    lessons: [
      '第1單元 地表的靜與動',
      '第2單元 水生生物與環境',
      '第3單元 有趣的聲光現象',
      '第4單元 好玩的電路',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g4-1',
    subjectId: 'science',
    lessons: [
      '第1單元 閃亮的天空',
      '第2單元 水域環境',
      '第3單元 物質變變變',
      '第4單元 聲光世界真有趣',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g4-1',
    subjectId: 'social',
    lessons: [
      '第1單元 交通與訊息',
      '第2單元 地圖上的家鄉',
      '第3單元 認識家鄉景觀',
      '第4單元 家鄉的節慶',
      '第5單元 家鄉的生活',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g4-1',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 地圖上的家鄉與比例尺',
      '第2單元 家鄉的地形與氣候',
      '第3單元 家鄉的河川與聚落',
      '第4單元 台灣原住民族與多元文化',
      '第5單元 家鄉的傳統節慶與老街',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g4-1',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 看懂地圖與圖例',
      '第2單元 家鄉的自然環境與地形',
      '第3單元 家鄉的氣候與生活',
      '第4單元 原住民族的文化與祭典',
      '第5單元 家鄉的傳統建築與老街',
      '第6單元 家鄉的節慶與禮俗',
    ],
  },

  // =========================================================================
  // 國小四年級下學期（115下 · 115_04_02_E_00_SET）
  // =========================================================================
  {
    publisher: 'nani',
    gradeLevel: 'g4-2',
    subjectId: 'chinese',
    lessons: [
      'L01 𪹚龍慶元宵',
      'L02 看戲',
      'L03 舞吧！小飛魚',
      'L04 蝶之生',
      'L05 活出生命奇蹟',
      'L06 走過就知道',
      'L07 不一樣的母親花',
      'L08 屋頂上的小貓',
      'L09 用一公斤愛嘉明湖',
      'L10 想像與發明',
      'L11 小事物大驚奇',
      'L12 九蛙傳奇',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g4-2',
    subjectId: 'chinese',
    lessons: [
      'L01 一束鮮花',
      'L02 心動不如行動',
      'L03 選拔動物之星',
      'L04 米食飄香',
      'L05 讀書報告——藍色小洋裝',
      'L06 我愛鹿港',
      'L07 未來的模樣',
      'L08 動物老師的智慧',
      'L09 向太空出發',
      'L10 小青蛙想看海',
      'L11 窗前的月光',
      'L12 如來佛的手掌心',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g4-2',
    subjectId: 'chinese',
    lessons: [
      'L01 稻間鴨',
      'L02 綠色魔法學校',
      'L03 石虎兄妹',
      'L04 阿里棒棒',
      'L05 快樂兒童日',
      'L06 阿公的祕密',
      'L07 棒球英雄夢',
      'L08 夢幻全壘打',
      'L09 單車遊日月潭',
      'L10 孫悟空三借芭蕉扇',
      'L11 最後一片葉子',
      'L12 閱讀課',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g4-2',
    subjectId: 'math',
    lessons: [
      '第1單元 多位數的乘與除',
      '第2單元 四邊形',
      '第3單元 分數的加減和整數倍',
      '第4單元 概數',
      '第5單元 統計圖表',
      '第6單元 小數乘以整數',
      '第7單元 周長和面積',
      '第8單元 等值分數',
      '第9單元 時間的加減',
      '第10單元 立方公分',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g4-2',
    subjectId: 'math',
    lessons: [
      '第1單元 多位數的乘與除',
      '第2單元 四邊形',
      '第3單元 概數',
      '第4單元 數量規律',
      '第5單元 小數乘法',
      '第6單元 周長與面積',
      '第7單元 等值分數',
      '第8單元 簡化計算',
      '第9單元 時間的計算',
      '第10單元 立方公分',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g4-2',
    subjectId: 'math',
    lessons: [
      '第1單元 概數',
      '第2單元 四則運算',
      '第3單元 垂直、平行與四邊形',
      '第4單元 分數(一)',
      '第5單元 形體的大小',
      '第6單元 小數乘法',
      '第7單元 周長與面積',
      '第8單元 分數(二)',
      '第9單元 時間的計算',
      '第10單元 規律',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g4-2',
    subjectId: 'science',
    lessons: [
      '第1單元 生活中有趣的力',
      '第2單元 昆蟲家族',
      '第3單元 水的移動',
      '第4單元 了解臺灣的環境',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g4-2',
    subjectId: 'science',
    lessons: [
      '第1單元 白天與黑夜的天空',
      '第2單元 水的移動',
      '第3單元 昆蟲大解密',
      '第4單元 生活中的能源',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g4-2',
    subjectId: 'science',
    lessons: [
      '第1單元 生活中的力',
      '第2單元 水的奇妙現象',
      '第3單元 變動的大地',
      '第4單元 能源與電路',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g4-2',
    subjectId: 'social',
    lessons: [
      '第1單元 家鄉的地形與氣候',
      '第2單元 家鄉的產業與創新',
      '第3單元 家鄉的人口',
      '第4單元 多元文化與願景',
      '第5單元 想像家鄉的樣子',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g4-2',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 家鄉的產業與特產',
      '第2單元 家鄉的交通與訊息演變',
      '第3單元 家鄉的人口與公共服務',
      '第4單元 台灣史前文化與考古遺址',
      '第5單元 守護與創新家鄉文化',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g4-2',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 家鄉的農漁產業與特產',
      '第2單元 家鄉的工商業與創新',
      '第3單元 家鄉的交通與通訊工具',
      '第4單元 家鄉的人口與城鄉變遷',
      '第5單元 家鄉的公共服務與社區',
      '第6單元 台灣史前遺址與家鄉願景',
    ],
  },

  // =========================================================================
  // 國小五年級上學期（115上 · 115_05_01_E_00_SET）
  // =========================================================================
  {
    publisher: 'nani',
    gradeLevel: 'g5-1',
    subjectId: 'chinese',
    lessons: [
      'L01 幸福筆記本',
      'L02 做人做事做長久',
      'L03 孔雀錯了',
      'L04 特別的海',
      'L05 漫遊花東',
      'L06 護送螃蟹過馬路',
      'L07 高第的魔法建築',
      'L08 嘗嘗我的家鄉味',
      'L09 小小力量將世界照亮',
      'L10 男生說，女生說',
      'L11 耶誕禮物',
      'L12 漫遊詩情',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g5-1',
    subjectId: 'chinese',
    lessons: [
      'L01 蚊帳大使',
      'L02 從空中看臺灣',
      'L03 攀岩高手',
      'L04 恆久的美',
      'L05 它抓得住你——商標的故事',
      'L06 故事「動」起來',
      'L07 為生命找出口',
      'L08 最勇敢的女孩',
      'L09 在挫折中成長',
      'L10 山中寄情',
      'L11 與達駭熊走入山林',
      'L12 荒島上的國王',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g5-1',
    subjectId: 'chinese',
    lessons: [
      'L01 你我之間',
      'L02 風起，大家都在',
      'L03 廉頗與藺相如',
      'L04 來場快樂的桌遊',
      'L05 超級英雄',
      'L06 世足賽的贏家',
      'L07 美景閒情——詩兩首',
      'L08 葫蘆瓜',
      'L09 窗邊的鳴聲',
      'L10 敏銳觀察',
      'L11 你一定會聽見的',
      'L12 藍色連身裙',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g5-1',
    subjectId: 'math',
    lessons: [
      '第1單元 折線圖',
      '第2單元 因數和倍數',
      '第3單元 多邊形',
      '第4單元 擴分、約分和通分',
      '第5單元 線對稱圖形',
      '第6單元 異分母分數的加減',
      '第7單元 整數四則計算',
      '第8單元 平行四邊形、三角形和梯形的面積',
      '第9單元 時間的乘除',
      '第10單元 正方體和長方體',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g5-1',
    subjectId: 'math',
    lessons: [
      '第1單元 小數的加減',
      '第2單元 因數與公因數',
      '第3單元 倍數與公倍數',
      '第4單元 擴分、約分和通分',
      '第5單元 多邊形與扇形',
      '第6單元 異分母分數的加減',
      '第7單元 線對稱圖形',
      '第8單元 整數的四則計算',
      '第9單元 面積',
      '第10單元 柱體、錐體和球',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g5-1',
    subjectId: 'math',
    lessons: [
      '第1單元 折線圖',
      '第2單元 因數和倍數',
      '第3單元 平面圖形',
      '第4單元 公倍數與公因數',
      '第5單元 立體形體',
      '第6單元 整數四則計算',
      '第7單元 擴、約分與加減',
      '第8單元 面積',
      '第9單元 乘以幾分之一',
      '第10單元 扇形',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g5-1',
    subjectId: 'science',
    lessons: [
      '第1單元 太陽與光',
      '第2單元 植物世界',
      '第3單元 水溶液',
      '第4單元 力與運動',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g5-1',
    subjectId: 'science',
    lessons: [
      '第1單元 動物世界',
      '第2單元 探索聲光世界',
      '第3單元 神秘的天空',
      '第4單元 燃燒與生鏽',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g5-1',
    subjectId: 'science',
    lessons: [
      '第1單元 觀測太陽',
      '第2單元 千變萬化的植物',
      '第3單元 神奇的水溶液',
      '第4單元 力與運動',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g5-1',
    subjectId: 'social',
    lessons: [
      '第1單元 臺灣！我來了',
      '第2單元 島嶼上的生活樣貌',
      '第3單元 臺灣的物產資源',
      '第4單元 看見福爾摩沙',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g5-1',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 台灣的地理位置與海域',
      '第2單元 台灣的地形、氣候與環境',
      '第3單元 台灣的自然資源與防災',
      '第4單元 台灣史前文化與原住民族',
      '第5單元 大航海時代：荷西與明鄭時期',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g5-1',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 台灣在世界與東亞的位置',
      '第2單元 台灣的地形與氣候特色',
      '第3單元 台灣的物產資源與保育',
      '第4單元 史前台灣與原住民族生活',
      '第5單元 大航海時代與鄭成功時期',
    ],
  },

  // =========================================================================
  // 國小五年級下學期（115下 · 115_05_02_E_00_SET）
  // =========================================================================
  {
    publisher: 'nani',
    gradeLevel: 'g5-2',
    subjectId: 'chinese',
    lessons: [
      'L01 穿越時空的味道',
      'L02 在黑暗中乘著音樂飛翔',
      'L03 色香味的陽光',
      'L04 縣官審石頭',
      'L05 高明說話術',
      'L06 讀書報告——佐賀的超級阿嬤',
      'L07 魔術師爸爸',
      'L08 八歲，一個人去旅行',
      'L09 紅鼻子醫生',
      'L10 沉默的動物園',
      'L11 地下護衛軍',
      'L12 金字塔之謎',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g5-2',
    subjectId: 'chinese',
    lessons: [
      'L01 你會怎麼回答',
      'L02 智救養馬人',
      'L03 真正的「聰明」',
      'L04 小記者，出動！',
      'L05 奇幻光芒的祕密',
      'L06 人「聲」就是戲',
      'L07 題西林壁',
      'L08 海洋的殺手',
      'L09 你想做人魚嗎？',
      'L10 玉米人的奇蹟',
      'L11 幸福的火苗',
      'L12 神農嘗百草',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g5-2',
    subjectId: 'chinese',
    lessons: [
      'L01 鵝鑾鼻詩',
      'L02 山與海的交響樂──東海岸鐵道',
      'L03 我眼中的東方之最',
      'L04 滿修女採訪記',
      'L05 誰該被派去非洲',
      'L06 幸福的味道',
      'L07 生活有感──詩兩首',
      'L08 別把重點當全部',
      'L09 良言一句三冬暖',
      'L10 擅長推理的人',
      'L11 草船借箭',
      'L12 三個問題',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g5-2',
    subjectId: 'math',
    lessons: [
      '第1單元 分數的計算',
      '第2單元 數的十進位結構',
      '第3單元 小數的乘法',
      '第4單元 扇形',
      '第5單元 體積',
      '第6單元 整數、小數除以整數',
      '第7單元 生活中的大單位',
      '第8單元 比率和百分率',
      '第9單元 容積和容量',
      '第10單元 柱體、錐體和球體',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g5-2',
    subjectId: 'math',
    lessons: [
      'ch1 體積',
      'ch2 分數的計算',
      'ch3 容積',
      'ch4 小數的乘法',
      'ch5 大數與折線圖',
      'ch6 整數、小數除以整數',
      'ch7 表面積',
      'ch8 比率和百分率',
      'ch9 時間的乘除',
      'ch10 生活中的大單位',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g5-2',
    subjectId: 'math',
    lessons: [
      'ch1 數的十進位結構',
      'ch2 分數的計算',
      'ch3 長方體與正方體的體積',
      'ch4 小數',
      'ch5 生活中的大單位',
      'ch6 時間的乘除',
      'ch7 容積',
      'ch8 比率與百分率',
      'ch9 表面積',
      'ch10 線對稱圖形',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g5-2',
    subjectId: 'science',
    lessons: [
      '第1單元 星星的世界',
      '第2單元 認識燃燒與生鏽',
      '第3單元 動物的生活',
      '第4單元 聲音與樂器',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g5-2',
    subjectId: 'science',
    lessons: [
      '第1單元 力與運動',
      '第2單元 大地的奧祕',
      '第3單元 植物世界面面觀',
      '第4單元 熱的作用與傳播',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g5-2',
    subjectId: 'science',
    lessons: [
      '第1單元 探索星空的奧祕',
      '第2單元 空氣與燃燒',
      '第3單元 防止生鏽與保存食物',
      '第4單元 揭祕動物的世界',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g5-2',
    subjectId: 'social',
    lessons: [
      '第1單元 唐山到臺灣',
      '第2單元 開港通商後的臺灣',
      '第3單元 臺灣電力的發展',
      '第4單元 經濟與生活',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g5-2',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 清領前期的拓墾與水圳開發',
      '第2單元 清領時期的民間信仰與族群互動',
      '第3單元 開港通商後的茶糖樟腦貿易',
      '第4單元 現代交通、電力與產業轉型',
      '第5單元 日常經濟、消費與環境永續',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g5-2',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 唐山過台灣與拓墾水圳',
      '第2單元 清代社會、媽祖信仰與族群融合',
      '第3單元 開港通商與台灣新風貌',
      '第4單元 台灣基礎建設與產業發展',
      '第5單元 現代生活經濟與理財素養',
    ],
  },

  // ═══════════════════════════════════════════════════════════════
  // 小六上（115上）— 115_06_01_E_00_SET
  // ═══════════════════════════════════════════════════════════════
  {
    publisher: 'nani',
    gradeLevel: 'g6-1',
    subjectId: 'chinese',
    lessons: [
      'L01 在天晴了的時候',
      'L02 珍珠鳥',
      'L03 客至',
      'L04 贏得喝采的輸家',
      'L05 哇！原來如此',
      'L06 登月先鋒',
      'L07 明智的抉擇',
      'L08 飢渴好「火」伴',
      'L09 火燒連環船',
      'L10 戲術',
      'L11 紀念照',
      'L12 少年筆耕',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g6-1',
    subjectId: 'chinese',
    lessons: [
      'L01 跑道',
      'L02 朱子治家格言選',
      'L03 談遇見更好的自己',
      'L04 臺灣美食詩選',
      'L05 最好的味覺禮物',
      'L06 珍珠奶茶',
      'L07 大小剛好的鞋子',
      'L08 狐假虎威',
      'L09 空城計',
      'L10 耶誕節',
      'L11 下午茶風波',
      'L12 祕密花園',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g6-1',
    subjectId: 'chinese',
    lessons: [
      'L01 遇見自己',
      'L02 為什麼大家不理我？',
      'L03 孔子說的話',
      'L04 向大自然學習',
      'L05 樹',
      'L06 善用自嘲，展現幽默',
      'L07 跟著公共藝術去旅行',
      'L08 街頭藝術家',
      'L09 孫翠鳳和歌仔戲',
      'L10 過故人莊',
      'L11 走一段海岸',
      'L12 存根',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g6-1',
    subjectId: 'math',
    lessons: [
      '第1單元 質因數分解和短除法',
      '第2單元 分數的除法',
      '第3單元 小數的除法',
      '第4單元 圓周長和圓面積',
      '第5單元 比和比值',
      '第6單元 扇形的周長和面積',
      '第7單元 速率',
      '第8單元 數量關係',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g6-1',
    subjectId: 'math',
    lessons: [
      '第1單元 最大公因數與最小公倍數',
      '第2單元 分數除法',
      '第3單元 數量關係',
      '第4單元 小數的除法',
      '第5單元 比與比值',
      '第6單元 圓周長與扇形周長',
      '第7單元 圓面積與扇形面積',
      '第8單元 認識速率',
      '第9單元 放大圖、縮圖與比例尺',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g6-1',
    subjectId: 'math',
    lessons: [
      '第1單元 最大公因數與最小公倍數',
      '第2單元 分數的除法',
      '第3單元 小數的除法',
      '第4單元 比、比值',
      '第5單元 兩量關係與比',
      '第6單元 圓周長與扇形周長',
      '第7單元 放大、縮小與比例尺',
      '第8單元 怎樣解題',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g6-1',
    subjectId: 'science',
    lessons: [
      '第1單元 多樣的天氣變化',
      '第2單元 熱對物質的影響',
      '第3單元 變動的大地',
      '第4單元 奇妙的電磁世界',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g6-1',
    subjectId: 'science',
    lessons: [
      '第1單元 探索天氣的變化',
      '第2單元 水溶液',
      '第3單元 動物大解密',
      '第4單元 電磁作用',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g6-1',
    subjectId: 'science',
    lessons: [
      '第1單元 熱的影響與傳播',
      '第2單元 多變的天氣',
      '第3單元 發現大地的奧祕',
      '第4單元 電磁與生活',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g6-1',
    subjectId: 'social',
    lessons: [
      '第1單元 日治時期臺灣的發展與變遷',
      '第2單元 邁向民主的社會',
      '第3單元 戰後臺灣的經濟與城鄉發展',
      '第4單元 臺灣進行式',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g6-1',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 日治時期的現代化建設與教育',
      '第2單元 日治時期的社會與文化運動',
      '第3單元 戰後台灣的經濟發展與科學園區',
      '第4單元 邁向民主、憲法與五權分立',
      '第5單元 兒童權利公約（CRC）與法治生活',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g6-1',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 日治時期台灣的建設與生活變遷',
      '第2單元 日治時期的族群與文化表現',
      '第3單元 戰後台灣經濟奇蹟與城鄉發展',
      '第4單元 台灣民主化與憲法基本人權',
      '第5單元 現代法治社會與兒童權利公約',
    ],
  },

  // ═══════════════════════════════════════════════════════════════
  // 小六下（115下）— 115_06_02_E_00_SET
  // ═══════════════════════════════════════════════════════════════
  {
    publisher: 'nani',
    gradeLevel: 'g6-2',
    subjectId: 'chinese',
    lessons: [
      'L01 風中騎士',
      'L02 達駭黑熊',
      'L03 楊氏之子',
      'L04 談夢想',
      'L05 蒂烈娜',
      'L06 不怕',
      'L07 打開心中的窗',
      'L08 努力愛春華',
      'L09 每一個孩子都有一條自己的小路',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g6-2',
    subjectId: 'chinese',
    lessons: [
      'L01 馬達加斯加，出發！',
      'L02 沉睡的天空之城',
      'L03 走進太陽之城',
      'L04 送友人',
      'L05 蚵鄉風情',
      'L06 童年‧夏日‧棉花糖',
      'L07 我的少年夢',
      'L08 如何張開追夢的翅膀',
      'L09 成為人生的開拓者',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g6-2',
    subjectId: 'chinese',
    lessons: [
      'L01 遊走在世界的市場裡',
      'L02 到不來梅當個樂師吧',
      'L03 大小剛好的鞋子',
      'L04 王戎辨苦李',
      'L05 童年‧夏日‧棉花糖',
      'L06 兒童的保護傘',
      'L07 你為何而學',
      'L08 我的武俠大夢',
      'L09 雛鳥試飛',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g6-2',
    subjectId: 'math',
    lessons: [
      '第1單元 四則混合運算',
      '第2單元 柱體的體積和表面積',
      '第3單元 基準量和比較量',
      '第4單元 放大圖、縮圖和比例尺',
      '第5單元 怎樣解題',
      '第6單元 圓形圖',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g6-2',
    subjectId: 'math',
    lessons: [
      '第1單元 分數與小數的計算',
      '第2單元 速率的應用',
      '第3單元 柱體體積與表面積',
      '第4單元 基準量與比較量',
      '第5單元 怎樣解題',
      '第6單元 圓形圖',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g6-2',
    subjectId: 'math',
    lessons: [
      '第1單元 小數與分數的四則運算',
      '第2單元 圓面積與扇形面積',
      '第3單元 速率',
      '第4單元 圓形圖',
      '第5單元 怎樣解題',
      '第6單元 角柱與圓柱',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g6-2',
    subjectId: 'science',
    lessons: [
      '第1單元 巧妙的施力工具',
      '第2單元 地球的環境與生態',
      '第3單元 我們只有一個地球',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g6-2',
    subjectId: 'science',
    lessons: [
      '第1單元 簡單機械',
      '第2單元 能量與生活',
      '第3單元 地球的生態',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g6-2',
    subjectId: 'science',
    lessons: [
      '第1單元 簡單機械',
      '第2單元 生活中的聲音',
      '第3單元 寰宇永續護地球',
    ],
  },
  {
    publisher: 'nani',
    gradeLevel: 'g6-2',
    subjectId: 'social',
    lessons: [
      '第1單元 生活中的世界文化',
      '第2單元 科技與生活息息相關',
      '第3單元 關懷臺灣與國際議題',
    ],
  },
  {
    publisher: 'kanghsuan',
    gradeLevel: 'g6-2',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 認識世界各大洲與多元文化交流',
      '第2單元 科技與生活、媒體識讀與資訊安全',
      '第3單元 全球議題、氣候變遷與永續發展（SDGs）',
    ],
  },
  {
    publisher: 'hanlin',
    gradeLevel: 'g6-2',
    subjectId: 'social',
    subtitleZh: SOCIAL_NUMBERED_SUBTITLE,
    lessons: [
      '第1單元 放眼世界與多元文化特色',
      '第2單元 科技發展對生活的影響與媒體識讀',
      '第3單元 地球村與國際組織合作',
      '第4單元 關懷氣候變遷與國際公民（SDGs）',
    ],
  },
];

/**
 * Publisher-agnostic 108 課綱 starter templates — clearly labeled as generic (not tied to one publisher),
 * useful for families who mix multiple video platforms or haven't chosen a publisher yet.
 */
const GENERIC_108_TEMPLATES: readonly ExternalCourseTemplate[] = [
  {
    id: 'tw-zh-g2-1',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'chinese',
    gradeLevel: 'g2-1',
    title: '108 課綱通用 小二上國語（基礎認字與短文）',
    subtitleZh: '不限版本通用起步清單：穩紮台灣國語字彙、量詞與生活短文（可隨時改成自訂課名）',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      {
        title: '主題 1：溫暖的家與日常語詞',
        starterFlashcards: [
          { prompt: '溫暖', answer: '唸出詞彙並口頭造一句話', isVocab: true },
          { prompt: '照顧', answer: '唸出詞彙並口頭造一句話', isVocab: true },
          { prompt: '陪伴', answer: '唸出詞彙並口頭造一句話', isVocab: true },
        ],
      },
      {
        title: '主題 2：校園生活與好朋友',
        starterFlashcards: [
          { prompt: '分享', answer: '唸出詞彙並口頭造一句話', isVocab: true },
          { prompt: '合作', answer: '唸出詞彙並口頭造一句話', isVocab: true },
          { prompt: '禮貌', answer: '唸出詞彙並口頭造一句話', isVocab: true },
        ],
      },
      { title: '主題 3：常用部首家族（木、水、手、口）' },
      { title: '主題 4：動物小百科與量詞練習' },
      { title: '主題 5：形近字辨析入門（請清晴情）' },
      { title: '主題 6：看圖說故事與完整句型' },
    ],
  },
  {
    id: 'tw-zh-g2-2',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'chinese',
    gradeLevel: 'g2-2',
    title: '108 課綱通用 小二下國語（進階詞彙與閱讀）',
    subtitleZh: '不限版本通用清單：銜接小三前的閱讀理解、標點符號與四字語詞暖身',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '主題 1：標點符號總動員（逗號、句號、問號、驚嘆號）' },
      { title: '主題 2：童話寓言閱讀理解' },
      { title: '主題 3：生活動作詞與「把／被」字句' },
      { title: '主題 4：容易寫錯的形近字特訓' },
      { title: '主題 5：因果句型（因為……所以……）' },
      { title: '主題 6：長段短文抓重點練習' },
    ],
  },
  {
    id: 'tw-zh-g3-1',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'chinese',
    gradeLevel: 'g3-1',
    title: '108 課綱通用 小三上國語（中年級起步）',
    subtitleZh: '不限版本通用清單：段落大意、成語入門、修辭與改錯字',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '主題 1：記敘文結構（起因、經過、結果）' },
      { title: '主題 2：譬喻與擬人修辭入門' },
      { title: '主題 3：常見四字成語故事' },
      { title: '主題 4：改錯字與多音字小偵探' },
      { title: '主題 5：說明文閱讀與找重點' },
      { title: '主題 6：轉折與假設關聯詞句型' },
    ],
  },
  {
    id: 'tw-zh-g4-1',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'chinese',
    gradeLevel: 'g4-1',
    title: '108 課綱通用 小四國語（閱讀素養與進階語詞）',
    subtitleZh: '不限版本通用清單：銜接台灣小四閱讀理解、進階成語與論點整理',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '主題 1：遊記與景物摹寫技巧' },
      { title: '主題 2：進階成語活用與近反義詞' },
      { title: '主題 3：常見混淆形近字與改錯字' },
      { title: '主題 4：人物傳記與閱讀推論' },
      { title: '主題 5：複句結構與長句擴寫' },
      { title: '主題 6：議論文找論點與例子' },
    ],
  },
  {
    id: 'tw-zh-g5-1',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'chinese',
    gradeLevel: 'g5-1',
    title: '108 課綱通用 小五國語（高年級古典與深度閱讀）',
    subtitleZh: '不限版本通用清單：古詩詞賞析、古典名著改編與長文統整（附範例 3 天抽考卡）',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      {
        title: '主題 1：古典詩詞與意象賞析',
        starterFlashcards: [
          { prompt: '對偶修辭的核心特徵是什麼？', answer: '上下句字數相等、結構相似、詞性工整相對（如「白日依山盡，黃河入海流」）。' },
          { prompt: '古詩「孤帆遠影碧空盡」中的「孤帆」屬於哪種修辭？', answer: '借代修辭（以船的一部分「帆」代替整艘船）。' },
        ],
      },
      {
        title: '主題 2：歷史典故與經典成語',
        starterFlashcards: [
          { prompt: '「塞翁失馬」帶給我們什麼啟示？', answer: '眼前的得失未必是最終結局，面對挫折要保持開闊眼光。' },
          { prompt: '「毛遂自薦」現在常用來形容什麼？', answer: '平時充實實力，關鍵時刻勇敢主動推薦自己承擔任務。' },
        ],
      },
      { title: '主題 3：說明文圖表判讀與重點摘錄' },
      { title: '主題 4：高年級易錯字音字形總整' },
      { title: '主題 5：跨文本比較閱讀與觀點表達' },
    ],
  },
  {
    id: 'tw-math-g3',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'math',
    gradeLevel: 'g3-1',
    title: '108 課綱通用 小三數學核心單元',
    subtitleZh: '萬以內數、乘除法、分數小數與度量衡，直連 QuestVault 數學視覺單元',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：四位數加減與數線' },
      { title: '單元 2：乘法直式與除法餘數' },
      { title: '單元 3：公升與毫升、公斤與公克' },
      { title: '單元 4：分數的加減與一位小數' },
      { title: '單元 5：面積與周長基礎' },
      { title: '單元 6：24 小時制與時間計算' },
    ],
  },
  {
    id: 'tw-math-g4',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'math',
    gradeLevel: 'g4-1',
    title: '108 課綱通用 小四數學核心單元',
    subtitleZh: '大數、角度、等值分數、小數與立方公分，對齊 QuestVault 視覺互動題庫',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：一億以內的數與概數' },
      { title: '單元 2：角度與三角形、四邊形' },
      { title: '單元 3：真分數、假分數與等值分數' },
      { title: '單元 4：二位小數與小數乘法' },
      { title: '單元 5：周長與面積公式' },
      { title: '單元 6：整數四則運算與立方公分' },
    ],
  },
  {
    id: 'tw-sci-g4',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'science',
    gradeLevel: 'g4-1',
    title: '108 課綱通用 小四自然核心單元',
    subtitleZh: '每單元直接對應 QuestVault 自然探索館互動實驗！',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：月亮的盈虧與月相變化', pairedQuestHint: 'sci-g4-moon-sky' },
      { title: '單元 2：水的移動（毛細現象與虹吸）', pairedQuestHint: 'sci-g4-water-move' },
      { title: '單元 3：昆蟲的一生與完全變態', pairedQuestHint: 'sci-g4-insects' },
      { title: '單元 4：通路與燈泡串並聯電路', pairedQuestHint: 'sci-g4-circuits' },
    ],
  },
  {
    id: 'tw-soc-g4',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本',
    subjectId: 'social',
    gradeLevel: 'g4-1',
    title: '108 課綱通用 小四社會（台灣地形與文化）',
    subtitleZh: '直連 QuestVault 台灣社會探索館地圖與原住民族文化單元！',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      { title: '單元 1：看懂地圖與比例尺', pairedQuestHint: 'soc-g4-map-skills' },
      { title: '單元 2：台灣五大地形與氣候', pairedQuestHint: 'soc-g4-taiwan-landforms' },
      { title: '單元 3：台灣原住民族與多元文化祭典', pairedQuestHint: 'soc-g4-indigenous-culture' },
      { title: '單元 4：老街建築與家鄉公共服務', pairedQuestHint: 'soc-g4-old-streets-services' },
    ],
  },
  {
    id: 'tw-zh-g6-1',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本（銜接國一先修）',
    subjectId: 'chinese',
    gradeLevel: 'g6-1',
    title: '108 課綱通用 小六國語（文言入門與長文思辨）',
    subtitleZh: '不限版本通用清單：銜接台灣國一必備的古詩文選、論說文架構與成語修辭（附範例抽考卡）',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      {
        title: '主題 1：近體詩與古文選讀（客至、楊氏之子、王戎辨苦李）',
        pairedQuestHint: 'zh-read-g6-classical-wits',
        starterFlashcards: [
          { prompt: '王戎為什麼知道路旁的李樹一定是苦李？', answer: '「樹在道邊而多子，此必苦李」——因為在路邊卻結滿果實沒人摘，推斷必為苦李。' },
          { prompt: '「焉知非福」中的「焉」字相當於白話文什麼意思？', answer: '表示反問：「怎麼、哪裡」。' },
        ],
      },
      {
        title: '主題 2：議論文論點、論據與推論方法',
        pairedQuestHint: 'zh-read-g6-argument-debate',
        starterFlashcards: [
          { prompt: '議論文必備的三要素是哪三項？', answer: '論點（立場主張）、論據（事實或名言證據）、論證（推理過程）。' },
        ],
      },
      { title: '主題 3：古典小說改寫與人物刻畫（三國／武俠選讀）', pairedQuestHint: 'zh-read-g6-three-kingdoms' },
      { title: '主題 4：進階成語、格言與修辭綜合應用', pairedQuestHint: 'zh-g6-rhetoric-craft' },
      { title: '主題 5：跨文本閱讀比較與觀點摘要', pairedQuestHint: 'zh-g6-argument-core' },
      { title: '主題 6：高年級易錯字、多音字與標點總整理', pairedQuestHint: 'zh-g6-polyphone-g6' },
    ],
  },
  {
    id: 'tw-math-g6-1',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本（銜接國一先修）',
    subjectId: 'math',
    gradeLevel: 'g6-1',
    title: '108 課綱通用 小六數學（比與速率・銜接國一）',
    subtitleZh: '不限版本通用清單：質因數分解、分數小數四則、圓面積、比與比值、速率與柱體體積（附抽考卡）',
    defaultLessonsPerWeek: 2,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      {
        title: '單元 1：質因數分解、最大公因數與最小公倍數',
        pairedQuestHint: 'math-g6-prime-factors',
        starterFlashcards: [
          { prompt: '1 是質數嗎？最小的質數是誰？', answer: '1 不是質數也不是合數；最小的質數是 2（也是唯一的偶數質數）。' },
          { prompt: '36 的質因數分解寫法是什麼？', answer: '36 = 2 × 2 × 3 × 3（2² × 3²）。' },
        ],
      },
      { title: '單元 2：分數與小數的除法與四則混合運算', pairedQuestHint: 'math-g6-fraction-divide' },
      { title: '單元 3：比、比值、基準量與比較量', pairedQuestHint: 'math-g6-ratios-proportions' },
      {
        title: '單元 4：圓周長、圓面積與扇形計算',
        pairedQuestHint: 'math-g6-circles-sectors',
        starterFlashcards: [
          { prompt: '圓周長與圓面積的公式分別是什麼？', answer: '圓周長 = 直徑 × 3.14；圓面積 = 半徑 × 半徑 × 3.14。' },
        ],
      },
      { title: '單元 5：速率與放大縮小比例尺', pairedQuestHint: 'math-g6-speed-distance-time' },
      { title: '單元 6：柱體體積表面積與怎樣解題', pairedQuestHint: 'math-g6-prisms-cylinders' },
    ],
  },
  {
    id: 'tw-sci-g6-1',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本（銜接國一先修）',
    subjectId: 'science',
    gradeLevel: 'g6-1',
    title: '108 課綱通用 小六自然（氣象、地科、電磁與機械）',
    subtitleZh: '每單元直接對應 QuestVault 小六自然探索館互動實驗（附 3 天抽考卡）！',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      {
        title: '單元 1：天氣變化、氣團、鋒面與颱風',
        pairedQuestHint: 'sci-g6-weather-fronts',
        starterFlashcards: [
          { prompt: '台灣五、六月常見的「梅雨」是由哪一種鋒面造成的？', answer: '滯留鋒（冷暖氣團勢力相當、停留在台灣上空帶來連日降雨）。' },
        ],
      },
      { title: '單元 2：變動的大地、岩石、侵蝕與板塊地震', pairedQuestHint: 'sci-g6-earth-rocks' },
      {
        title: '單元 3：奇妙的電磁鐵與電流磁效應',
        pairedQuestHint: 'sci-g6-electromagnet',
        starterFlashcards: [
          { prompt: '如何增強電磁鐵的磁力？（舉出兩個方法）', answer: '增加線圈匝數、串聯更多電池，或改放鐵棒在線圈中間。' },
        ],
      },
      { title: '單元 4：簡單機械（槓桿、滑輪與輪軸）', pairedQuestHint: 'sci-g6-simple-machines' },
      { title: '單元 5：生態系、食物網與永續地球', pairedQuestHint: 'sci-g6-ecosystems-earth' },
    ],
  },
  {
    id: 'tw-soc-g6-1',
    platformName: '108 課綱通用',
    publisher: 'generic',
    sourceNoteZh: '不限出版社通用主題範本（銜接國一先修）',
    subjectId: 'social',
    gradeLevel: 'g6-1',
    title: '108 課綱通用 小六社會（現代台灣、世界文化與 SDGs）',
    subtitleZh: '直連 QuestVault 小六台灣與世界社會探索館（附 3 天抽考卡）！',
    defaultLessonsPerWeek: 1,
    baseUrl: ONESTUDY_DEFAULT_URL,
    lessons: [
      {
        title: '單元 1：日治時期台灣的現代化變遷',
        pairedQuestHint: 'soc-g6-japanese-era',
        starterFlashcards: [
          { prompt: '日治時期由八田與一主導興建、灌溉嘉南平原的大型水利工程是什麼？', answer: '嘉南大圳（含烏山頭水庫）。' },
        ],
      },
      { title: '單元 2：戰後台灣經濟奇蹟與科技轉型', pairedQuestHint: 'soc-g6-postwar-economy' },
      { title: '單元 3：世界各大洲與多元文化交流', pairedQuestHint: 'soc-g6-world-cultures' },
      { title: '單元 4：科技演進、媒體識讀與資訊安全', pairedQuestHint: 'soc-g6-tech-media' },
      {
        title: '單元 5：全球議題、氣候變遷與國際公民（SDGs）',
        pairedQuestHint: 'soc-g6-global-sdgs',
        starterFlashcards: [
          {
            prompt: '聯合國永續發展目標（SDGs）共有幾項？舉出兩個例子。',
            answer: '共有 17 項目標，例如消除貧窮、優質教育、氣候行動與保育海洋生態。',
          },
        ],
      },
    ],
  },
];

export const TAIWAN_EXTERNAL_COURSE_TEMPLATES: readonly ExternalCourseTemplate[] = [
  ...ONESTUDY_115_SEEDS.map(makeOneStudyTemplate),
  ...GENERIC_108_TEMPLATES,
];

interface KeywordRule {
  keywords: string[];
  matchQuestIds?: string[];
  matchTitleKeywords?: string[];
  /** Optional minimum grade tier so G6-only units never hijack G4/G5 lessons. */
  minTier?: DifficultyTier;
}

/** Maximum allowed tier gap between an external lesson and an auto-matched QuestVault unit (prevents G5/G6 downgrading to G2/G3). */
export const ONESTUDY_MAX_TIER_GAP = 1;

const AUTO_MATCH_RULES: readonly KeywordRule[] = [
  // G2 Life (生活領域 — specific everyday science/social keywords)
  { keywords: ['吸住了', '磁鐵', '磁極', '磁力'], matchQuestIds: ['sci-g3-magnet-lab'] },
  { keywords: ['泡泡', '和風', '風做朋友'], matchQuestIds: ['sci-g2-air-bubbles', 'sci-g3-air-water'] },
  { keywords: ['光和影', '影子', '色彩', '彩色世界', '彩色的世界'], matchQuestIds: ['sci-g2-light-shadow'] },
  { keywords: ['大樹', '小種子', '種子', '米粒', '米食'], matchQuestIds: ['sci-g2-senses-nature', 'sci-g3-plant-body'] },
  { keywords: ['冬天', '四季', '下雨'], matchQuestIds: ['sci-g2-seasons-weather', 'sci-g5-stars-seasons'] },
  { keywords: ['減塑', '環保'], matchQuestIds: ['soc-g2-eco-habits'] },
  { keywords: ['標誌與生活', '成長與學習', '成長故事', '升上三年級', '探索校園', '校園生活', '我的新學習', '新生活與學習'], matchQuestIds: ['soc-g2-school-rules', 'soc-g3-class-democracy'] },
  { keywords: ['學校附近', '居住的地方', '地方生活', '地方的特色', '地方的組織', '地方的生活', '愛護地方'], matchQuestIds: ['soc-g2-neighborhood', 'soc-g3-place-names', 'soc-g3-hometown-goods'] },
  { keywords: ['我的家庭', '溫暖的家庭', '和諧的家庭', '家庭與倫理'], matchQuestIds: ['soc-g2-family-home'] },
  { keywords: ['歲末傳情', '有你真好', '有您真好', '與人共好', '尊重與關懷', '快樂成長', '我可以學更多'], matchQuestIds: ['soc-g2-family-home', 'soc-g3-class-democracy'] },

  // Science (specific Wave 2A & G6/G5/G4 rules before broader G3 rules; maxTierGap=1 automatically picks nearest grade!)
  { keywords: ['電磁', '電流磁效應'], matchQuestIds: ['sci-g6-electromagnet', 'sci-g3-magnet-lab'] },
  { keywords: ['簡單機械', '施力工具', '槓桿', '滑輪', '輪軸'], matchQuestIds: ['sci-g6-simple-machines', 'sci-g5-force-plants'] },
  { keywords: ['變動的大地', '大地的奧祕', '岩石', '地層', '侵蝕', '板塊', '地表的靜與動'], matchQuestIds: ['sci-g6-earth-rocks', 'sci-g4-water-move'] },
  { keywords: ['生態', '食物網', '只有一個地球', '永續護地球', '環境與生態', '外來種', '了解臺灣的環境', '了解台灣的環境'], matchQuestIds: ['sci-g6-ecosystems-earth', 'sci-g4-aquatic-life'] },
  { keywords: ['天氣變化', '天氣的變化', '多變的天氣', '氣團', '鋒面', '颱風'], matchQuestIds: ['sci-g6-weather-fronts', 'sci-g2-seasons-weather'] },
  { keywords: ['食品保存', '防黴', '黴菌', '微生物', '食物的保存'], matchQuestIds: ['sci-g6-food-microbes'] },
  { keywords: ['光和能源'], matchQuestIds: ['sci-g4-light-optics'] },
  { keywords: ['熱脹冷縮', '物質變變變', '溫度與物質', '溫度變化', '熱對物質', '熱的影響'], matchQuestIds: ['sci-g6-thermal-states', 'sci-g5-heat-transfer', 'sci-g3-air-water'] },
  { keywords: ['能量與生活', '生活中的能源'], matchQuestIds: ['sci-g6-thermal-states', 'sci-g4-circuits'] },
  { keywords: ['水生生物', '水域環境', '水中世界'], matchQuestIds: ['sci-g4-aquatic-life'] },
  { keywords: ['水溶液', '酸鹼', '溶解', '石蕊', '廚房裡的科學', '廚房中的科學'], matchQuestIds: ['sci-g3-solutions-acids', 'sci-g3-air-water'] },
  { keywords: ['聲光'], matchQuestIds: ['sci-g4-light-optics', 'sci-g4-sound-music'] },
  { keywords: ['聲音', '樂器', '音調', '響度', '噪音'], matchQuestIds: ['sci-g4-sound-music'] },
  { keywords: ['光的反射', '光的折射', '彩虹', '色散', '三稜鏡', '奇妙的光', '光的世界'], matchQuestIds: ['sci-g4-light-optics', 'sci-g2-light-shadow'] },
  { keywords: ['燃燒', '生鏽', '氧氣', '二氧化碳'], matchQuestIds: ['sci-g5-air-fire'] },
  { keywords: ['電路', '串聯', '並聯', '燈泡', '電池'], matchQuestIds: ['sci-g4-circuits'] },
  { keywords: ['毛細', '虹吸', '水的移動', '水的奇妙現象'], matchQuestIds: ['sci-g4-water-move'] },
  { keywords: ['月亮', '月相', '盈虧', '日月星辰', '閃亮的天空', '白天與黑夜的天空'], matchQuestIds: ['sci-g4-moon-sky'] },
  { keywords: ['觀測太陽', '太陽'], matchQuestIds: ['sci-g5-solar-stars', 'sci-g5-stars-seasons'] },
  { keywords: ['星座', '星空', '星星', '神秘的天空'], matchQuestIds: ['sci-g5-stars-seasons', 'sci-g5-solar-stars'] },
  { keywords: ['傳導', '對流', '輻射', '熱的傳播', '熱的作用'], matchQuestIds: ['sci-g5-heat-transfer', 'sci-g6-thermal-states'] },
  { keywords: ['昆蟲', '蝴蝶', '變態'], matchQuestIds: ['sci-g4-insects'] },
  { keywords: ['摩擦力', '力與運動', '生活中的力', '有趣的力', '浮力'], matchQuestIds: ['sci-g5-force-plants'] },
  { keywords: ['植物', '繁殖', '光合作用', '根莖葉', '種菜', '田園', '小農夫'], matchQuestIds: ['sci-g5-plant-world', 'sci-g3-plant-body'] },
  { keywords: ['空氣', '三態', '水蒸氣', '千變萬化的水', '天氣'], matchQuestIds: ['sci-g3-air-water', 'sci-g6-weather-fronts'] },
  { keywords: ['動物', '脊椎', '運動方式'], matchQuestIds: ['sci-g5-animal-world', 'sci-g3-animal-moves'] },

  // Social (specific Wave 2A & G6/G5/G4 rules BEFORE broader G3 rules)
  { keywords: ['民法', '成年', '消保', '消費者保護', '五院'], matchQuestIds: ['soc-g6-civil-law-rights', 'soc-g6-constitution-crc'] },
  { keywords: ['憲法', '五權', '兒童權利', '人權', '法治', '民主與法治'], matchQuestIds: ['soc-g6-constitution-crc', 'soc-g6-civil-law-rights', 'soc-g5-modern-democracy'] },
  { keywords: ['等高線', '經緯度', '機會成本', '供需', '電子支付', '經濟與生活', '日常經濟', '理財素養', '現代生活經濟'], matchQuestIds: ['soc-g6-advanced-maps-econ', 'soc-g3-smart-shopping'] },
  { keywords: ['牡丹社', '馬關條約', '霧社', '二二八', '土地改革', '全民健保', '近代史'], matchQuestIds: ['soc-g5-modern-history-turns'] },
  { keywords: ['縣市', '六都', '國家公園', '河川', '自然資源', '防災'], matchQuestIds: ['soc-g4-taiwan-counties-parks', 'soc-g4-taiwan-landforms'] },
  { keywords: ['三級產業', '人口', '高齡', '少子化', '花東', '基礎建設', '產業發展', '物產資源', '臺灣的物產', '台灣的物產', '家鄉的工商業', '電力', '現代交通'], matchQuestIds: ['soc-g5-industry-population-rail', 'soc-g6-postwar-economy', 'soc-g3-hometown-goods'] },
  { keywords: ['日治時期'], matchQuestIds: ['soc-g6-japanese-era', 'soc-g5-modern-history-turns'] },
  { keywords: ['戰後臺灣', '戰後台灣', '經濟奇蹟', '經濟與城鄉', '臺灣進行式', '科學園區'], matchQuestIds: ['soc-g6-postwar-economy', 'soc-g5-industry-population-rail'] },
  { keywords: ['世界文化', '各大洲', '多元文化交流', '放眼世界'], matchQuestIds: ['soc-g6-world-cultures'] },
  { keywords: ['科技與生活', '媒體識讀', '資訊安全'], matchQuestIds: ['soc-g6-tech-media'] },
  { keywords: ['國際議題', '全球議題', '永續發展', 'sdgs', '國際公民', '地球村', '國際組織'], matchQuestIds: ['soc-g6-global-sdgs'] },
  { keywords: ['民主'], matchQuestIds: ['soc-g6-constitution-crc', 'soc-g5-modern-democracy'] },
  { keywords: ['日治', '現代化'], matchQuestIds: ['soc-g6-japanese-era', 'soc-g5-modern-history-turns'] },
  { keywords: ['水圳', '八堡圳', '瑠公圳', '民間信仰', '媽祖', '義民', '族群互動'], matchQuestIds: ['soc-g5-qing-beliefs-society', 'soc-g5-qing-tea-sugar'] },
  { keywords: ['清領', '開港', '樟腦', '茶糖', '唐山到臺灣'], matchQuestIds: ['soc-g5-qing-tea-sugar', 'soc-g5-qing-beliefs-society'] },
  { keywords: ['史前', '長濱', '大坌坑', '圓山', '卑南', '十三行'], matchQuestIds: ['soc-g4-prehistoric-taiwan'] },
  { keywords: ['大航海', '荷西', '明鄭', '鄭成功'], matchQuestIds: ['soc-g5-age-of-sail'] },
  { keywords: ['地理位置', '東亞', '海域', '福爾摩沙', '臺灣！我來了', '島嶼上的生活'], matchQuestIds: ['soc-g5-taiwan-position'] },
  { keywords: ['比例尺', '地圖', '圖例'], matchQuestIds: ['soc-g4-map-skills', 'soc-g6-advanced-maps-econ'] },
  { keywords: ['地形', '盆地', '平原', '山脈', '氣候', '景觀'], matchQuestIds: ['soc-g4-taiwan-landforms', 'soc-g4-taiwan-counties-parks'] },
  { keywords: ['原住民', '祭典', '節慶', '多元文化'], matchQuestIds: ['soc-g4-indigenous-culture'] },
  { keywords: ['老街', '公共服務', '交通與訊息', '交通', '家鄉的生活', '家鄉文化', '想像家鄉'], matchQuestIds: ['soc-g4-old-streets-services', 'soc-g5-industry-population-rail'] },
  { keywords: ['自治', '班級會議', '班規', '學校生活', '美好家園'], matchQuestIds: ['soc-g3-class-democracy', 'soc-g2-school-rules'] },
  { keywords: ['消費', '儲蓄', '需要與想要', '理財', '經濟'], matchQuestIds: ['soc-g3-smart-shopping', 'soc-g6-advanced-maps-econ'] },
  { keywords: ['地名'], matchQuestIds: ['soc-g3-place-names'] },
  { keywords: ['特產', '家鄉產業', '產業'], matchQuestIds: ['soc-g3-hometown-goods', 'soc-g5-industry-population-rail'] },

  // Math (specific Wave 2A & G6/G5/G4 rules before broader ones; maxTierGap=1 picks closest tier!)
  { keywords: ['質因數', '短除法'], matchQuestIds: ['math-g6-prime-factors', 'math-t3-factors-primes'] },
  { keywords: ['最大公因數', '最小公倍數'], matchQuestIds: ['math-g6-gcd-lcm', 'math-t3-factors-primes'] },
  { keywords: ['負數', '絕對值', '四象限'], matchQuestIds: ['math-g6-negatives-quadrants'] },
  { keywords: ['分數的除法', '分數除法', '分數與小數的計算', '小數與分數的四則'], matchQuestIds: ['math-g6-fraction-divide', 'math-g6-frac-remainder-sectors', 'math-g5-unlike-fractions'] },
  { keywords: ['乘以幾分之一', '分數的乘法', '分數乘法'], matchQuestIds: ['math-g5-frac-mult-mixed', 'math-t3-frac-times-whole'] },
  { keywords: ['生活中的大單位', '公噸', '公頃', '公畝', '數的十進位結構'], matchQuestIds: ['math-g5-decimal-mult-units', 'math-g4-large-numbers-tw'] },
  { keywords: ['小數的除法', '小數除法'], matchQuestIds: ['math-g6-decimal-divide', 'math-g5-decimal-ops'] },
  { keywords: ['小數的乘法', '小數乘法'], matchQuestIds: ['math-g5-decimal-mult-units', 'math-g5-decimal-ops'] },
  { keywords: ['圓周長', '圓面積'], matchQuestIds: ['math-g6-circles-sectors', 'math-g6-frac-remainder-sectors'] },
  { keywords: ['扇形'], matchQuestIds: ['math-g6-circles-sectors', 'math-g6-frac-remainder-sectors'], minTier: 5 },
  { keywords: ['扇形'], matchQuestIds: ['math-t4-angle-measure'] },
  { keywords: ['速率'], matchQuestIds: ['math-g6-speed-distance-time', 'math-g6-speed-ratio-trees'] },
  { keywords: ['基準量', '比較量'], matchQuestIds: ['math-g6-base-compare'] },
  { keywords: ['放大圖', '縮圖', '放大、縮小', '比例尺'], matchQuestIds: ['math-g6-prisms-cylinders'] },
  { keywords: ['比和比值', '比與比值', '比、比值', '兩量關係與比', '成正比'], matchQuestIds: ['math-g6-ratios-proportions', 'math-g6-speed-ratio-trees', 'math-g5-multi-step-ratios'] },
  { keywords: ['柱體', '角柱', '圓柱'], matchQuestIds: ['math-g6-prisms-cylinders', 'math-g6-volume-surface-thick', 'math-g5-volume-prisms'] },
  { keywords: ['怎樣解題'], matchQuestIds: ['math-g6-algebra-patterns', 'math-g6-speed-ratio-trees', 'math-t3-word-problems'] },
  { keywords: ['表面積', '容積'], matchQuestIds: ['math-g6-volume-surface-thick', 'math-g5-volume-prisms', 'math-g6-prisms-cylinders'] },
  { keywords: ['體積', '長方體', '正方體', '立方公分', '立體形體', '形體的大小'], matchQuestIds: ['math-g5-volume-prisms', 'math-g6-volume-surface-thick', 'math-g2-shapes-halves'] },
  { keywords: ['異分母', '擴分', '約分', '通分', '擴、約分'], matchQuestIds: ['math-g5-unlike-fractions', 'math-t2-equiv-fractions'] },
  { keywords: ['單位分數', '真分數', '假分數', '帶分數', '等值分數', '分數'], matchQuestIds: ['math-t1-fractions-intro', 'math-t2-equiv-fractions', 'math-t3-fraction-ops', 'math-g5-unlike-fractions', 'math-g5-frac-mult-mixed', 'math-g6-fraction-divide'] },
  { keywords: ['因數', '倍數', '公因數', '公倍數', '質數'], matchQuestIds: ['math-t3-factors-primes', 'math-g6-prime-factors', 'math-g6-gcd-lcm'] },
  { keywords: ['圓形圖'], matchQuestIds: ['math-g4-percent-pie'] },
  { keywords: ['圓心', '半徑', '直徑', '圓規', '圓'], matchQuestIds: ['math-g3-circles-radius', 'math-g6-circles-sectors'] },
  { keywords: ['平行四邊形', '三角形面積', '梯形面積', '多邊形面積'], matchQuestIds: ['math-g4-polygon-area', 'math-g4-quadrilaterals'] },
  { keywords: ['三角形'], matchQuestIds: ['math-g4-rounding-triangles', 'math-g4-polygon-area'] },
  { keywords: ['四邊形', '菱形', '梯形', '多邊形', '平面圖形'], matchQuestIds: ['math-g2-shapes-halves', 'math-t1-shapes', 'math-g4-quadrilaterals', 'math-g4-polygon-area'] },
  { keywords: ['比率', '百分率'], matchQuestIds: ['math-g4-percent-pie', 'math-g5-multi-step-ratios', 'math-g6-base-compare'] },
  { keywords: ['整數四則', '整數的四則', '四則運算', '四則計算', '四則混合', '簡化計算'], matchQuestIds: ['math-g5-order-of-ops', 'math-g6-algebra-patterns', 'math-t3-word-problems'] },
  { keywords: ['面積', '周長', '面的大小'], matchQuestIds: ['math-t1-shapes', 'math-t2-area-perim-mix', 'math-g4-polygon-area', 'bm-rect-perimeter-side'] },
  { keywords: ['年月日', '年、月、日', '時鐘', '幾點幾分', '幾時幾分', '24 小時', '經過時間', '時間'], matchQuestIds: ['clock-basic', 'clock-exact', 'clock-elapsed', 'clock-schedule', 'clock-24h-duration', 'math-t1-time-clock'] },
  { keywords: ['公升', '毫升', '容量'], matchQuestIds: ['measure-beaker-scale', 'measure-conversions', 'math-t3-units'] },
  { keywords: ['公克', '公斤', '重量'], matchQuestIds: ['measure-beaker-scale', 'measure-conversions', 'math-t3-units'] },
  { keywords: ['公分', '公尺', '毫米', '公里', '長度'], matchQuestIds: ['measure-ruler', 'measure-conversions', 'math-t3-units'] },
  { keywords: ['角度', '銳角', '鈍角', '量角器', '角'], matchQuestIds: ['math-t2-angles-lines', 'math-t4-angle-measure', 'math-g4-rounding-triangles'] },
  { keywords: ['小數'], matchQuestIds: ['math-t4-decimals', 'math-t4-decimal-ops', 'math-g5-decimal-ops', 'math-g5-decimal-mult-units', 'math-g6-decimal-divide'] },
  { keywords: ['線段圖', '兩步驟'], matchQuestIds: ['bm-mult-add', 'bm-add-div', 'math-t3-word-problems'] },
  { keywords: ['對稱'], matchQuestIds: ['math-t1-symmetry'] },
  { keywords: ['規律', '數量關係'], matchQuestIds: ['math-t1-patterns', 'math-g5-coord-patterns', 'math-g6-algebra-patterns'] },
  { keywords: ['折線圖', '統計圖', '報讀表格', '統計表'], matchQuestIds: ['math-g2-picture-bar-data', 'math-g4-rounding-triangles', 'math-t4-line-plots', 'math-g4-percent-pie', 'math-g6-ratios-proportions'] },
  { keywords: ['多位數的乘與除', '乘與除', '乘除的應用'], matchQuestIds: ['math-t2-division', 'math-t3-two-digit-mult', 'math-t4-area-model'] },
  { keywords: ['九九乘法', '陣列', '乘法'], matchQuestIds: ['math-g2-skip-count-arrays', 'math-t1-arrays', 'math-t3-two-digit-mult', 'math-t4-area-model'] },
  { keywords: ['除法', '餘數', '分東西', '分分看', '分裝與平分'], matchQuestIds: ['math-t2-division', 'math-t2-remainders'] },
  { keywords: ['概數'], matchQuestIds: ['math-t3-rounding-big', 'math-g4-rounding-triangles', 'math-g3-estimation-10k'] },
  { keywords: ['一億', '億以上', '大數'], matchQuestIds: ['math-g4-large-numbers-tw', 'math-g3-estimation-10k', 'math-t1-place-value'] },
  { keywords: ['十進位', '數到', '以內的數'], matchQuestIds: ['math-g2-place-value-100', 'math-t1-place-value', 'math-g3-estimation-10k', 'math-g5-decimal-mult-units'] },
  { keywords: ['加減'], matchQuestIds: ['math-g2-regrouping-add-sub', 'math-g2-one-step-stories'] },

  // Chinese Grade 6 direct curriculum & classical-bridge matches (minTier: 5 so G2-G5 stay untouched)
  { keywords: ['王戎辨苦李', '楊氏之子', '孔子說的話', '古文選讀'], matchQuestIds: ['zh-read-g6-classical-wits'], minTier: 5 },
  { keywords: ['客至', '過故人莊', '送友人', '近體詩'], matchQuestIds: ['zh-read-g6-poetry-friendship'], minTier: 5 },
  { keywords: ['空城計', '火燒連環船', '武俠大夢', '三國'], matchQuestIds: ['zh-read-g6-three-kingdoms'], minTier: 5 },
  { keywords: ['明智的抉擇', '談遇見更好的自己', '遇見自己', '你為何而學', '議論文', '論點'], matchQuestIds: ['zh-read-g6-argument-debate', 'zh-g6-argument-core'], minTier: 5 },
  { keywords: ['公共藝術', '街頭藝術家', '歌仔戲'], matchQuestIds: ['zh-g6-art-culture'], minTier: 5 },
  { keywords: ['談夢想', '少年夢', '追夢', '開拓者', '雛鳥試飛', '努力愛春華'], matchQuestIds: ['zh-g6-growth-dreams'], minTier: 5 },
  { keywords: ['馬達加斯加', '天空之城', '太陽之城', '走一段海岸', '世界的市場'], matchQuestIds: ['zh-g6-nature-journey'], minTier: 5 },
  { keywords: ['狐假虎威', '治家格言'], matchQuestIds: ['zh-idiom-g6-2', 'zh-g6-classical-bridge'], minTier: 5 },
  { keywords: ['保護傘', '自嘲', '為什麼大家不理我'], matchQuestIds: ['zh-g6-empathy-civic'], minTier: 5 },
  // Chinese G3-G6 thematic & skill matches (tier-proximate selection; story-specific lessons cleanly fall back to Tier 2/3)
  { keywords: ['修辭', '譬喻', '擬人'], matchQuestIds: ['zh-p2d-t4-writing-craft', 'zh-g6-rhetoric-craft'], minTier: 4 },
  { keywords: ['多音字'], matchQuestIds: ['zh-p11-g5-polyphones', 'zh-g6-polyphone-g6'], minTier: 4 },
  { keywords: ['易錯字', '字音字形'], matchQuestIds: ['zh-p11-g5-confusables', 'zh-g6-typo-traps', 'zh-la-17'], minTier: 4 },
  { keywords: ['古典詩詞', '古詩'], matchQuestIds: ['zh-read-g6-poetry-friendship', 'zh-read-t4-history-idioms'], minTier: 4 },
  { keywords: ['歷史典故', '經典成語'], matchQuestIds: ['zh-read-t4-history-idioms', 'zh-idiom-g6-2'], minTier: 3 },
  { keywords: ['跨文本', '觀點表達', '思辨'], matchQuestIds: ['zh-read-t4-creative-thinker', 'zh-read-g6-argument-debate'], minTier: 4 },
  { keywords: ['部首'], matchTitleKeywords: ['部首'] },
  { keywords: ['形近字', '改錯字', '錯別字'], matchTitleKeywords: ['形近字', '改錯字', '辛字家族', '喿字家族'] },
  { keywords: ['成語', '量詞'], matchTitleKeywords: ['成語', '量詞'] },
  { keywords: ['句型', '關聯詞', '因為', '雖然', '如果'], matchTitleKeywords: ['句型', '造句'] },
];

/**
 * Attempts a high-confidence, grade-proximate match (`|tier - targetTier| <= ONESTUDY_MAX_TIER_GAP`)
 * between an external lesson title and a built-in QuestVault quest. Returns `undefined` when no
 * tier-aligned match exists so the lesson cleanly falls back to Tier-2 (custom flashcards) or
 * Tier-3 (universal 30s blind recall voice check) rather than downgrading G5/G6 to G2/G3.
 */
export function autoMatchQuestVaultPair(
  lessonTitle: string,
  subjectId: ExternalSubjectId,
  gradeLevel: ExternalGradeLevel,
  catalog: readonly SchedulableQuestOption[],
  explicitHintId?: string,
): { questSetId: string; title: string } | undefined {
  const normalizeTw = (s: string) => s.toLowerCase().replace(/臺/g, '台');
  const normalized = normalizeTw(lessonTitle);
  const targetCoreSubject = mapExternalSubjectToCoreSubject(subjectId);
  const targetTier = gradeLevelToDifficultyTier(gradeLevel);

  // Filter catalog by compatible domain AND enforce maxTierGap = 1 guardrail (applies to explicit hints too!)
  const domainCatalog = catalog.filter((q) => {
    const tierGap = Math.abs((q.tier ?? targetTier) - targetTier);
    if (tierGap > ONESTUDY_MAX_TIER_GAP) return false;
    if (subjectId === 'science') return q.questSetId.startsWith('sci-');
    if (subjectId === 'social') return q.questSetId.startsWith('soc-');
    if (subjectId === 'life') {
      return (q.tier ?? 1) <= 2 && (q.questSetId.startsWith('sci-') || q.questSetId.startsWith('soc-'));
    }
    if (subjectId === 'math') return q.subjectId === 'math' && !q.questSetId.startsWith('logic-');
    if (subjectId === 'english') return q.subjectId === 'english';
    return q.subjectId === targetCoreSubject && !q.questSetId.startsWith('sci-') && !q.questSetId.startsWith('soc-');
  });

  if (explicitHintId) {
    const exact = domainCatalog.find((q) => q.questSetId === explicitHintId);
    if (exact) return { questSetId: exact.questSetId, title: exact.title };
  }

  for (const rule of AUTO_MATCH_RULES) {
    if (rule.minTier && targetTier < rule.minTier) continue;
    const hit = rule.keywords.some((kw) => normalized.includes(normalizeTw(kw)));
    if (!hit) continue;

    if (rule.matchQuestIds) {
      const matchedCandidates = rule.matchQuestIds
        .map((id) => domainCatalog.find((q) => q.questSetId === id))
        .filter((q): q is SchedulableQuestOption => Boolean(q));
      if (matchedCandidates.length > 0) {
        matchedCandidates.sort(
          (a, b) =>
            Math.abs((a.tier ?? targetTier) - targetTier) -
            Math.abs((b.tier ?? targetTier) - targetTier),
        );
        return {
          questSetId: matchedCandidates[0].questSetId,
          title: matchedCandidates[0].title,
        };
      }
    }

    if (rule.matchTitleKeywords) {
      const candidates = domainCatalog.filter((q) => {
        const hay = normalizeTw(`${q.questSetId} ${q.title} ${q.categoryZh}`);
        return rule.matchTitleKeywords!.some((kw) => hay.includes(normalizeTw(kw)));
      });
      if (candidates.length > 0) {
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
    // Preserve explicit pairedQuestHint (Tier-1 QuestVault pairing) even when starterFlashcards are also supplied as bonus flashcards.
    const matched =
      hasStarterCards && !seed.pairedQuestHint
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
    publisher: template.publisher,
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
    publisher?: ExternalPublisherId;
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
    ...(params.publisher ? { publisher: params.publisher } : {}),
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
