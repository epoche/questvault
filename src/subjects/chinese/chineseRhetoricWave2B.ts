import type { ChineseRhetoricDevice, ChineseRhetoricItem, ChineseRhetoricSet } from './twPracticalTypes';

function rq2b(
  id: string,
  passage: string,
  highlightPhrase: string,
  device: ChineseRhetoricDevice,
  distractors: [ChineseRhetoricDevice, ChineseRhetoricDevice, ChineseRhetoricDevice],
  explanation: string,
  englishBridge: string,
): ChineseRhetoricItem {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  const correctIndex = (hash % 4) as 0 | 1 | 2 | 3;
  const choices: ChineseRhetoricDevice[] = [...distractors];
  choices.splice(correctIndex, 0, device);
  return {
    id,
    prompt: '讀一讀畫線的句子，這裡主要運用了哪一種修辭技巧？',
    passage,
    highlightPhrase,
    device,
    choices: [choices[0], choices[1], choices[2], choices[3]],
    correctIndex,
    explanation,
    englishBridge,
    focusKey: `中文修辭：${device}`,
  };
}

/**
 * Wave 2B — 6 new Taiwan G4–G6 Chinese Rhetoric Lab Sets (24 items) covering the
 * 7 high-frequency Taiwan elementary & junior-high entrance rhetoric devices:
 * 摹寫（五感）、類疊、轉化（擬人／擬物／形象化）、借代、對偶、層遞、引用.
 *
 * Isolated in leaf chunk `subject-chinese-wave2b`.
 */
export const WAVE2B_CHINESE_RHETORIC_SETS: ChineseRhetoricSet[] = [
  // ── G4 (tier 3) × 2 sets ────────────────────────────────────────────────────
  {
    id: 'zh-rh-w2b-g4-1',
    tier: 3,
    title: '五感魔法與節奏：摹寫與類疊',
    shortTag: '小四修辭',
    accentHex: '#0D9488',
    bgHex: '#F0FDFA',
    emblemCollectibleId: 'twnm-mango-penguin',
    guides: [
      { name: '摹寫', zhuyin: 'ㄇㄛˊ ㄒㄧㄝˇ', tip: '細膩寫出看到的顏色、聽到的聲音、聞到的香味、嚐到的味道或摸到的冷暖（五感）', example: '剛烤好的菠蘿麵包金黃酥脆，撲鼻而來濃濃奶香。' },
      { name: '類疊', zhuyin: 'ㄌㄟˋ ㄉㄧㄝˊ', tip: '重複出現同一個字詞或短句，讓節奏更鮮明、情感更強烈', example: '盼望著，盼望著，春天的腳步終於近了！' },
    ],
    items: [
      rq2b('rh-w2b-g4-1-1', '清晨打開窗戶，金黃色的陽光灑在草地上，空氣中飄著淡淡青草香與清脆鳥鳴。', '金黃色的陽光灑在草地上，空氣中飄著淡淡青草香與清脆鳥鳴', '摹寫', ['設問', '頂真', '借代'], '同時寫出視覺（金黃色）、嗅覺（青草香）與聽覺（清脆鳥鳴）五感細節，屬於摹寫。', 'Sensory imagery (sight, smell, and sound details)'),
      rq2b('rh-w2b-g4-1-2', '下課鐘快響了，大家數著秒針「嘀嗒、嘀嗒」地走，期待著、期待著園遊會開幕！', '期待著、期待著', '類疊', ['譬喻', '映襯', '對偶'], '反覆使用相同的詞語「期待著」，加強迫不及待的情感節奏，屬於類疊。', 'Repetition / reduplication to intensify anticipation'),
      rq2b('rh-w2b-g4-1-3', '咬一口冰涼爽脆的蓮霧，清甜多汁的滋味立刻在嘴裡化開，消去了所有暑氣。', '冰涼爽脆的蓮霧，清甜多汁的滋味立刻在嘴裡化開', '摹寫', ['排比', '設問', '頂真'], '細膩描繪觸覺（冰涼爽脆）與味覺（清甜多汁），讓讀者口水直流，屬於摹寫。', 'Gustatory & tactile imagery (cool, crisp, sweet flavor)'),
      rq2b('rh-w2b-g4-1-4', '海浪輕輕拍打岸邊，一層又一層，一層又一層，把貝殼溫柔地送上沙灘。', '一層又一層，一層又一層', '類疊', ['借代', '引用', '誇飾'], '連續重複相同語句「一層又一層」，摹擬海浪綿延不斷的韻律，屬於類疊。', 'Rhythmic repetition mimicking gentle ocean waves'),
    ],
  },
  {
    id: 'zh-rh-w2b-g4-2',
    tier: 3,
    title: '化靜為動：轉化修辭全攻略',
    shortTag: '小四修辭',
    accentHex: '#EC4899',
    bgHex: '#FDF2F8',
    emblemCollectibleId: 'twwl-sika-fawn',
    guides: [
      { name: '轉化', zhuyin: 'ㄓㄨㄢˇ ㄏㄨㄚˋ', tip: '改變事物原本性質，包含「擬人（物當人）」「擬物（人當物）」與「形象化（把抽象變具體）」', example: '把滿肚子的委屈通通鎖進抽屜裡。（形象化）' },
    ],
    items: [
      rq2b('rh-w2b-g4-2-1', '夏天的午後，我把煩惱和疲倦通通打包丟進海風裡，讓波浪帶走。', '把煩惱和疲倦通通打包丟進海風裡', '轉化', ['設問', '對偶', '引用'], '「煩惱和疲倦」原本看不見摸不著，寫成能打包丟進風裡的具體物品，屬於轉化（形象化）。', 'Transformation / concretization (making abstract feelings tangible)'),
      rq2b('rh-w2b-g4-2-2', '聽到要宣布園遊會大獎，好勝的弟弟像隻準備起飛的小鷹，興奮地張開雙臂俯衝過去。', '興奮地張開雙臂俯衝過去', '轉化', ['頂真', '借代', '對偶'], '把人寫成展翅俯衝的小鷹，將人的動作物化（擬物），屬於轉化修辭。', 'Zoomorphism / transformation (describing a child with bird-like motion)'),
      rq2b('rh-w2b-g4-2-3', '悠揚的笛聲順著晚風飄過屋頂，輕輕地把整個山村的夜色縫補得暖烘烘的。', '把整個山村的夜色縫補得暖烘烘的', '轉化', ['排比', '層遞', '設問'], '把抽象的夜色寫成可以「縫補」的布料，化虛為實，屬於轉化（形象化）。', 'Transformation (turning night air into cloth that can be stitched)'),
      rq2b('rh-w2b-g4-2-4', '一聽到媽媽端出熱騰騰的滷肉飯，全家立刻化身成三隻敏捷的小餓狼撲向餐桌。', '立刻化身成三隻敏捷的小餓狼撲向餐桌', '轉化', ['引用', '對偶', '頂真'], '把人轉化為動物動作與姿態（擬物），生動展現飢腸轆轆的畫面，屬於轉化。', 'Transformation (turning eager diners into swift little wolves)'),
    ],
  },

  // ── G5 (tier 4) × 2 sets ────────────────────────────────────────────────────
  {
    id: 'zh-rh-w2b-g5-1',
    tier: 4,
    title: '特徵代稱與工整對稱：借代與對偶',
    shortTag: '小五修辭',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    emblemCollectibleId: 'twwl-blue-magpie',
    guides: [
      { name: '借代', zhuyin: 'ㄐㄧㄝˋ ㄉㄞˋ', tip: '不直接說出本名，借用最有關聯的特徵詞代替原本對象（沒有「像／是」）', example: '「白衣天使」細心照顧每一位病患。（代稱護理師）' },
      { name: '對偶', zhuyin: 'ㄉㄨㄟˋ ㄡˇ', tip: '上下兩句字數相等、詞性相對、結構工整對稱', example: '白日依山盡，黃河入海流。' },
    ],
    items: [
      rq2b('rh-w2b-g5-1-1', '颱風夜裡停電了，幸好有英勇的「台電英雄」與無私的「白衣天使」堅守崗位守護市民。', '白衣天使', '借代', ['對偶', '層遞', '頂真'], '不直接寫「護理師」，改用制服顏色與守護形象「白衣天使」代替，屬於借代。', 'Metonymy ("angels in white" standing in for nurses)'),
      rq2b('rh-w2b-g5-1-2', '唐詩名句「明月松間照，清泉石上流」，讀起來畫面對稱優美、節奏和諧。', '明月松間照，清泉石上流', '對偶', ['借代', '設問', '誇飾'], '「明月對清泉、松間對石上、照對流」，兩句字數相同、詞性工整相對，屬於對偶。', 'Antithetical couplet (symmetric 5-character parallel lines)'),
      rq2b('rh-w2b-g5-1-3', '古人常說「化干戈為玉帛」，期盼各國能放下衝突、攜手和平交流。', '化干戈為玉帛', '借代', ['層遞', '摹寫', '類疊'], '以古代兵器「干戈」代稱戰爭，以禮品「玉帛」代稱和平友好，屬於經典借代。', 'Metonymy (shields & spears for war; jade & silk for peace)'),
      rq2b('rh-w2b-g5-1-4', '走進書院大門，柱上刻著「風聲雨聲讀書聲聲聲入耳，家事國事天下事事事關心」。', '風聲雨聲讀書聲聲聲入耳，家事國事天下事事事關心', '對偶', ['誇飾', '設問', '轉化'], '上下聯皆為十一字且詞性與結構完全兩兩相對，是名聞遐邇的工整對偶。', 'Symmetric couplet carved on traditional academy pillars'),
    ],
  },
  {
    id: 'zh-rh-w2b-g5-2',
    tier: 4,
    title: '步步推進與名言加持：層遞與引用',
    shortTag: '小五修辭',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
    emblemCollectibleId: 'twwl-tung-owl',
    guides: [
      { name: '層遞', zhuyin: 'ㄘㄥˊ ㄉㄧˋ', tip: '按照大小、遠近、輕重或時間順序，由低到高（或由高到低）逐層遞進', example: '從愛護一株小草、守護校園，到保護整座地球。' },
      { name: '引用', zhuyin: 'ㄧㄣˇ ㄩㄥˋ', tip: '在文章裡援引古詩名言、諺語或俗話來增加說服力與文采', example: '古人說「讀萬卷書，行萬里路」，旅行是最好的教室。' },
    ],
    items: [
      rq2b('rh-w2b-g5-2-1', '學習任何新技能都是一步一腳印：從個人練習、小組切磋，到站上全國舞台發光發熱。', '從個人練習、小組切磋，到站上全國舞台發光發熱', '層遞', ['引用', '借代', '設問'], '範圍從「個人 → 小組 → 全國舞台」由小到大逐層遞增，屬於層遞修辭。', 'Climax / graded progression (individual -> team -> national stage)'),
      rq2b('rh-w2b-g5-2-2', '面對繁重的期末準備，老師微笑提醒我們：「俗話說『一分耕耘，一分收穫』，努力絕不會白費。」', '俗話說『一分耕耘，一分收穫』', '引用', ['對偶', '層遞', '頂真'], '明確援引流傳已久的俗諺來佐證鼓勵的話語，屬於引用（明引）。', 'Quotation / allusion (citing a classic proverb for support)'),
      rq2b('rh-w2b-g5-2-3', '遠遠望去，火車從一個小黑點、一條長線，慢慢放大成轟隆駛進月台的銀色巨龍。', '從一個小黑點、一條長線，慢慢放大成轟隆駛進月台的銀色巨龍', '層遞', ['引用', '對偶', '設問'], '視覺比例由遠到近、由小到大（「小黑點 → 長線 → 銀色巨龍」）逐層擴大，屬於層遞。', 'Spatial climax (zooming smoothly from dot -> line -> full train)'),
      rq2b('rh-w2b-g5-2-4', '走過失敗才懂得珍惜機會，正如孔子曾說：「溫故而知新，可以為師矣。」', '正如孔子曾說：「溫故而知新，可以為師矣。」', '引用', ['類疊', '摹寫', '借代'], '直接點名並引述《論語》名言增強文章論點與文采，屬於引用。', 'Direct quotation from Confucius to strengthen the argument'),
    ],
  },

  // ── G6 (tier 5) × 2 sets ────────────────────────────────────────────────────
  {
    id: 'zh-rh-w2b-g6-1',
    tier: 5,
    title: '國一銜接：摹寫、類疊與轉化綜合',
    shortTag: '小六進階',
    accentHex: '#E11D48',
    bgHex: '#FFF1F2',
    emblemCollectibleId: 'valentine-rose-swan',
    guides: [
      { name: '摹寫', zhuyin: 'ㄇㄛˊ ㄒㄧㄝˇ', tip: '善用視覺、聽覺、嗅覺、味覺、觸覺描繪臨場感', example: '細雨沙沙敲打傘面，帶來微涼泥土氣息。' },
      { name: '轉化', zhuyin: 'ㄓㄨㄢˇ ㄏㄨㄚˋ', tip: '包含擬人、擬物與化抽象為具體的形象化', example: '把思念折成紙鶴放飛天空。' },
      { name: '類疊', zhuyin: 'ㄌㄟˋ ㄉㄧㄝˊ', tip: '同字同詞重複出現，創造韻律與深刻印象', example: '走著走著，山路竟豁然開朗。' },
    ],
    items: [
      rq2b('rh-w2b-g6-1-1', '夏夜的稻田裡，蛙聲「咯咯、聒聒」此起彼落，晚風吹過臉頰帶著微涼的青草氣息。', '蛙聲「咯咯、聒聒」此起彼落，晚風吹過臉頰帶著微涼的青草氣息', '摹寫', ['借代', '對偶', '層遞'], '揉合聽覺（蛙聲）、觸覺（微涼晚風）與嗅覺（青草氣息），是標準多感官摹寫。', 'Multi-sensory imagery (sound, touch, and scent)'),
      rq2b('rh-w2b-g6-1-2', '外婆把對遠方孫子的牽掛，一針一線全都密密織進這件暖黃色毛衣裡。', '把對遠方孫子的牽掛，一針一線全都密密織進這件暖黃色毛衣裡', '轉化', ['對偶', '引用', '設問'], '「牽掛」原為抽象情感，作者將它形象化為可被織進毛衣的毛線，屬於轉化（形象化）。', 'Transformation (weaving abstract affection into a knitted sweater)'),
      rq2b('rh-w2b-g6-1-3', '山霧散去又聚攏，遠方那座古燈塔始終亮著、亮著，默默守望歸航的漁船。', '始終亮著、亮著', '類疊', ['借代', '層遞', '對偶'], '反覆疊用「亮著、亮著」，凸顯燈塔長久不滅的堅定守候，屬於類疊。', 'Repetition emphasizing the lighthouse’s steady endurance'),
      rq2b('rh-w2b-g6-1-4', '一走進鹿港百年餅舖，撲鼻的芝麻麥芽甜香迎面而來，熱呼呼的餅皮在指尖酥得直掉渣。', '撲鼻的芝麻麥芽甜香迎面而來，熱呼呼的餅皮在指尖酥得直掉渣', '摹寫', ['引用', '層遞', '設問'], '結合嗅覺（芝麻麥芽甜香）與觸覺（熱呼呼、指尖酥掉渣），生動逼真，屬於摹寫。', 'Olfactory & tactile imagery capturing a heritage pastry shop'),
    ],
  },
  {
    id: 'zh-rh-w2b-g6-2',
    tier: 5,
    title: '國一銜接：借代、對偶、層遞與引用',
    shortTag: '小六進階',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    emblemCollectibleId: 'deepsea-abyss-whale',
    guides: [
      { name: '借代', zhuyin: 'ㄐㄧㄝˋ ㄉㄞˋ', tip: '借密切特徵替代本名（如「絲竹」代音樂、「杏林」代醫界）', example: '無絲竹之亂耳。' },
      { name: '對偶', zhuyin: 'ㄉㄨㄟˋ ㄡˇ', tip: '上下兩句字數相等、詞性兩兩相對', example: '山重水複疑無路，柳暗花明又一村。' },
      { name: '層遞', zhuyin: 'ㄘㄥˊ ㄉㄧˋ', tip: '三層以上依序遞增或遞減推進', example: '知之者不如好之者，好之者不如樂之者。' },
      { name: '引用', zhuyin: 'ㄧㄣˇ ㄩㄥˋ', tip: '援引詩詞格言或典故佐證觀點', example: '「欲窮千里目，更上一層樓」激勵我挑戰極限。' },
    ],
    items: [
      rq2b('rh-w2b-g6-2-1', '在山林小屋靜心閱讀，「無絲竹之亂耳」，只聽得見山風拂過松葉的清響。', '無絲竹之亂耳', '借代', ['層遞', '類疊', '摹寫'], '以弦樂器「絲」和管樂器「竹」代稱世俗嘈雜的音樂，出自劉禹錫《陋室銘》，屬於借代。', 'Metonymy ("silk and bamboo" representing music)'),
      rq2b('rh-w2b-g6-2-2', '面對挫折別急著放棄，陸游詩句「山重水複疑無路，柳暗花明又一村」最能帶來勇氣。', '山重水複疑無路，柳暗花明又一村', '對偶', ['借代', '類疊', '設問'], '「山重水複對柳暗花明、疑無路對又一村」，字數相等且詞性工整相對，是千古對偶名句。', 'Classic Song-dynasty couplet with exact word-for-word symmetry'),
      rq2b('rh-w2b-g6-2-3', '孔子勉勵學子追求更高境界：「知之者不如好之者，好之者不如樂之者。」', '知之者不如好之者，好之者不如樂之者', '層遞', ['借代', '摹寫', '誇飾'], '從「知道（知）→ 喜愛（好）→ 享受其中（樂）」三層境界步步升高，屬於經典層遞。', 'Climax progression (knowing -> loving -> finding pure joy in learning)'),
      rq2b('rh-w2b-g6-2-4', '王之渙在《登鸛雀樓》寫下「欲窮千里目，更上一層樓」，成了我每次訂定新目標時的座右銘。', '王之渙在《登鸛雀樓》寫下「欲窮千里目，更上一層樓」', '引用', ['轉化', '類疊', '借代'], '清楚標出作者、篇名並援引經典詩句表達志向，屬於引用修辭。', 'Explicit literary quotation from Wang Zhihuan’s Tang poem'),
    ],
  },
];
