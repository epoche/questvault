import type { DifficultyTier } from '../../core/types';
import type { ChineseRhetoricDevice, ChineseRhetoricItem, ChineseRhetoricSet } from './twPracticalTypes';
import { WAVE2B_CHINESE_RHETORIC_SETS } from './chineseRhetoricWave2B';

function rq(
  id: string,
  passage: string,
  highlightPhrase: string,
  device: ChineseRhetoricDevice,
  distractors: [ChineseRhetoricDevice, ChineseRhetoricDevice, ChineseRhetoricDevice],
  explanation: string,
  englishBridge: string,
): ChineseRhetoricItem {
  // Deterministic rotation so correctIndex is evenly spread across 0..3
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
 * 12 Taiwan G4–G6 (tiers 3–5) Chinese Rhetoric Lab Sets (48 items).
 * Covers the 7 core elementary & junior-high entrance rhetoric devices:
 * 譬喻、擬人、誇飾、排比、設問、映襯、頂真.
 */
export const BUILTIN_CHINESE_RHETORIC_SETS: ChineseRhetoricSet[] = [
  // ── G4 (tier 3) × 4 sets ────────────────────────────────────────────────────
  {
    id: 'zh-rh-g4-1',
    tier: 3,
    title: '魔法比喻與擬人：讓景物活起來',
    shortTag: '小四修辭',
    accentHex: '#EC4899',
    bgHex: '#FDF2F8',
    emblemCollectibleId: 'twnm-boba-bear',
    guides: [
      { name: '譬喻', zhuyin: 'ㄆㄧˋ ㄩˋ', tip: '用「像、彷彿、宛如、是」把甲比作乙', example: '彎彎的月亮像金色小船。' },
      { name: '擬人', zhuyin: 'ㄋㄧˇ ㄖㄣˊ', tip: '把動植物或物品寫成會笑、會說話的人', example: '向日葵笑著向太陽問好。' },
    ],
    items: [
      rq('rh-g4-1-1', '傍晚的天空飄著粉紅雲朵，遠看彷彿一團團蓬鬆的棉花糖。', '彷彿一團團蓬鬆的棉花糖', '譬喻', ['擬人', '設問', '排比'], '用「彷彿」把粉紅雲朵比作棉花糖，屬於譬喻（明喻）。', 'Simile (comparing clouds to cotton candy with "as if")'),
      rq('rh-g4-1-2', '清晨的微風輕輕搖醒樹葉，小草也伸著懶腰迎接陽光。', '小草也伸著懶腰迎接陽光', '擬人', ['譬喻', '誇飾', '頂真'], '「伸懶腰、迎接」把小草當成人來寫，生動可愛，屬於擬人。', 'Personification (grass stretching lazily like a person)'),
      rq('rh-g4-1-3', '圖書館是我們探索世界的寶藏船，每一本書都是一張航海圖。', '圖書館是我們探索世界的寶藏船', '譬喻', ['擬人', '映襯', '設問'], '不用「像」，直接用「是」把圖書館比作寶藏船，屬於譬喻中的暗喻。', 'Metaphor (directly calling the library a treasure ship)'),
      rq('rh-g4-1-4', '大雨停了，屋簷上的水珠調皮地跳起踢踏舞。', '屋簷上的水珠調皮地跳起踢踏舞', '擬人', ['譬喻', '排比', '誇飾'], '賦予水珠「調皮、跳踢踏舞」的人類動作與個性，屬於擬人。', 'Personification (raindrops mischievously tap-dancing)'),
    ],
  },
  {
    id: 'zh-rh-g4-2',
    tier: 3,
    title: '誇張與節奏：誇飾與排比初體驗',
    shortTag: '小四修辭',
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
    emblemCollectibleId: 'twnm-sweet-potato-hamster',
    guides: [
      { name: '誇飾', zhuyin: 'ㄎㄨㄚ ㄕˋ', tip: '把感受或現象大幅放大或縮小，超過現實程度', example: '餓得可以吞下一整頭牛。' },
      { name: '排比', zhuyin: 'ㄆㄞˊ ㄅㄧˇ', tip: '連用三句以上結構相似的句子增強氣勢', example: '有的唱歌，有的跳舞，有的畫畫。' },
    ],
    items: [
      rq('rh-g4-2-1', '爬了一整天山，回到家我餓得簡直能吞下一整座山！', '餓得簡直能吞下一整座山', '誇飾', ['譬喻', '排比', '設問'], '「吞下一整座山」大幅超過真實食量，突出非常飢餓，屬於誇飾。', 'Hyperbole (exaggerating hunger beyond reality)'),
      rq('rh-g4-2-2', '下課鐘響了，操場上有的跳繩，有的踢球，有的追逐嬉戲，好不熱鬧。', '有的跳繩，有的踢球，有的追逐嬉戲', '排比', ['擬人', '設問', '頂真'], '連續使用三個「有的……」結構相同的短句，讓節奏整齊活潑，屬於排比。', 'Parallelism (repeating three matching sentence structures)'),
      rq('rh-g4-2-3', '全班奪下接力冠軍那一刻，歡呼聲響得差點把屋頂掀翻！', '歡呼聲響得差點把屋頂掀翻', '誇飾', ['擬人', '映襯', '頂真'], '用「掀翻屋頂」極度誇張歡呼聲的響亮，屬於誇飾。', 'Hyperbole (cheering loud enough to lift the roof)'),
      rq('rh-g4-2-4', '愛護地球可以從小事做起：隨手關燈，自備水壺，減少使用免洗餐具。', '隨手關燈，自備水壺，減少使用免洗餐具', '排比', ['譬喻', '誇飾', '設問'], '三組結構整齊的行動短句並排，強調具體做法與氣勢，屬於排比。', 'Parallelism (three aligned action phrases)'),
    ],
  },
  {
    id: 'zh-rh-g4-3',
    tier: 3,
    title: '會問問題的句子：設問修辭小偵探',
    shortTag: '小四修辭',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    emblemCollectibleId: 'twnm-mango-penguin',
    guides: [
      { name: '設問', zhuyin: 'ㄕㄜˋ ㄨㄣˋ', tip: '故意發問吸引注意，包括自問自答（提問）與反問（激問）', example: '誰最愛喝珍奶？當然是我！' },
    ],
    items: [
      rq('rh-g4-3-1', '是什麼讓九份山城越夜越迷人？原來是一盞盞溫暖的紅燈籠！', '是什麼讓九份山城越夜越迷人？原來是一盞盞溫暖的紅燈籠！', '設問', ['譬喻', '排比', '誇飾'], '先提問引起讀者好奇，接著立刻自己回答，是設問中的「提問」。', 'Rhetorical Question / Self-answered question'),
      rq('rh-g4-3-2', '這麼簡單又清楚的規則，難道還有誰會忘記嗎？', '難道還有誰會忘記嗎？', '設問', ['擬人', '頂真', '映襯'], '用反問語氣強調「大家都不會忘記」，屬於設問中的「激問（反問）」。', 'Rhetorical Question (implying the opposite answer)'),
      rq('rh-g4-3-3', '夏天最消暑的點心是什麼呢？是一碗淋上黑糖的愛玉冰！', '夏天最消暑的點心是什麼呢？是一碗淋上黑糖的愛玉冰！', '設問', ['誇飾', '譬喻', '擬人'], '一問一答點出主角「愛玉冰」，讓文章開頭更有互動感，屬於設問。', 'Hypophora / Self-answered rhetorical question'),
      rq('rh-g4-3-4', '只要每天進步一點點，一年後怎能不看見驚人的成長呢？', '一年後怎能不看見驚人的成長呢？', '設問', ['排比', '映襯', '頂真'], '「怎能不……」以反問加強肯定語氣，屬於設問修辭。', 'Rhetorical Question for emphasis'),
    ],
  },
  {
    id: 'zh-rh-g4-4',
    tier: 3,
    title: '小四綜合：五大修辭混搭大挑戰',
    shortTag: '小四綜合',
    accentHex: '#0D9488',
    bgHex: '#F0FDFA',
    emblemCollectibleId: 'twwl-sika-fawn',
    guides: [
      { name: '譬喻', zhuyin: 'ㄆㄧˋ ㄩˋ', tip: '把甲比作乙', example: '白雪像棉被。' },
      { name: '擬人', zhuyin: 'ㄋㄧˇ ㄖㄣˊ', tip: '把物當成人寫', example: '風兒在唱歌。' },
      { name: '設問', zhuyin: 'ㄕㄜˋ ㄨㄣˋ', tip: '故意發問吸引注意', example: '答案是什麼？看下去！' },
    ],
    items: [
      rq('rh-g4-4-1', '池塘裡的荷葉撐起一把把綠色小傘，替青蛙遮風擋雨。', '荷葉撐起一把把綠色小傘', '譬喻', ['設問', '排比', '頂真'], '把荷葉比喻成綠色小傘，畫面立體鮮明，屬於譬喻。', 'Metaphor (lotus leaves as green umbrellas)'),
      rq('rh-g4-4-2', '鬧鐘一大早就急著大喊：「快起床，太陽公公已經上工啦！」', '鬧鐘一大早就急著大喊', '擬人', ['誇飾', '譬喻', '排比'], '把鬧鐘寫成會「急著大喊」的人，屬於擬人。', 'Personification (alarm clock shouting urgently)'),
      rq('rh-g4-4-3', '我等公車等了快半小時，雙腳痠得像灌了千斤鉛塊一樣！', '雙腳痠得像灌了千斤鉛塊一樣', '誇飾', ['設問', '排比', '頂真'], '用「千斤鉛塊」誇張形容雙腳極度痠重（兼有比喻感，重點在「千斤」極度誇張），屬於誇飾。', 'Hyperbole (legs feeling as heavy as a thousand pounds)'),
      rq('rh-g4-4-4', '春風吹綠了山坡，吹醒了溪水，吹開了滿樹櫻花。', '吹綠了山坡，吹醒了溪水，吹開了滿樹櫻花', '排比', ['設問', '誇飾', '映襯'], '連續三組「吹……了……」整齊並排，節奏感十足，屬於排比。', 'Parallelism (three rhythmic verb phrases)'),
    ],
  },

  // ── G5 (tier 4) × 4 sets ────────────────────────────────────────────────────
  {
    id: 'zh-rh-g5-1',
    tier: 4,
    title: '對比與接龍：映襯與頂真入門',
    shortTag: '小五修辭',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    emblemCollectibleId: 'twwl-blue-magpie',
    guides: [
      { name: '映襯', zhuyin: 'ㄧㄥˋ ㄔㄣˋ', tip: '把兩種相反或相對的概念放在一起互相凸顯', example: '小小的種子，藏著大大的力量。' },
      { name: '頂真', zhuyin: 'ㄉㄧㄥˇ ㄓㄣ', tip: '上一句結尾字詞接作下一句開頭（文字接龍）', example: '歸來見天子，天子坐明堂。' },
    ],
    items: [
      rq('rh-g5-1-1', '這間巷弄小店雖然門面樸素，卻賣著全城最華麗美味的甜點。', '雖然門面樸素，卻賣著全城最華麗美味的甜點', '映襯', ['譬喻', '頂真', '設問'], '將「樸素」與「華麗」兩種相反特質並列對比，讓反差更鮮明，屬於映襯。', 'Contrast / Antithesis (humble exterior vs. grand desserts)'),
      rq('rh-g5-1-2', '出門看夥伴，夥伴皆驚忙。', '出門看夥伴，夥伴皆驚忙', '頂真', ['排比', '誇飾', '映襯'], '前句結尾的「夥伴」立刻成為下句開頭，如接力相扣，是經典頂真。', 'Anadiplosis (repeating the end word at the next start)'),
      rq('rh-g5-1-3', '她在最漫長的黑夜裡，始終守著心裡最微亮的一道光。', '最漫長的黑夜裡，始終守著心裡最微亮的一道光', '映襯', ['擬人', '排比', '頂真'], '「黑夜」與「微亮的光」形成明暗對照，凸顯堅定希望，屬於映襯。', 'Contrast (darkest night vs. gentle light)'),
      rq('rh-g5-1-4', '風吹動樹梢，樹梢搖落花瓣，花瓣鋪滿了石階。', '風吹動樹梢，樹梢搖落花瓣，花瓣鋪滿了石階', '頂真', ['設問', '映襯', '誇飾'], '「樹梢→樹梢」「花瓣→花瓣」句尾接句首層層推進，屬於頂真。', 'Anadiplosis (chaining treetops -> petals seamlessly)'),
    ],
  },
  {
    id: 'zh-rh-g5-2',
    tier: 4,
    title: '寫景高手：台灣風景中的修辭',
    shortTag: '小五修辭',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'twwl-tung-owl',
    guides: [
      { name: '譬喻', zhuyin: 'ㄆㄧˋ ㄩˋ', tip: '善用聯想描繪自然風光', example: '瀑布宛如銀色絲帶。' },
      { name: '擬人', zhuyin: 'ㄋㄧˇ ㄖㄣˊ', tip: '賦予山海情感與動作', example: '海浪輕輕拍手。' },
    ],
    items: [
      rq('rh-g5-2-1', '清晨的日月潭平靜無波，宛如一面擦得雪亮的翠綠銅鏡。', '宛如一面擦得雪亮的翠綠銅鏡', '譬喻', ['擬人', '頂真', '設問'], '用喻詞「宛如」把湖面比作翠綠銅鏡，屬於譬喻。', 'Simile (lake compared to a polished emerald mirror)'),
      rq('rh-g5-2-2', '東北季風一來，海浪便興奮地拍打礁岩，唱起渾厚的交響曲。', '海浪便興奮地拍打礁岩，唱起渾厚的交響曲', '擬人', ['映襯', '設問', '頂真'], '「興奮、唱起交響曲」將海浪人格化，屬於擬人。', 'Personification (waves excitedly singing a symphony)'),
      rq('rh-g5-2-3', '太魯閣峽谷的峭壁高聳入雲，抬頭一看連帽子都要掉下來！', '抬頭一看連帽子都要掉下來', '誇飾', ['排比', '頂真', '設問'], '誇張形容峽谷峭壁極為高聳陡峭，屬於誇飾。', 'Hyperbole (cliffs so tall your hat falls off looking up)'),
      rq('rh-g5-2-4', '花東縱谷的稻浪金黃耀眼，山巒翠綠綿延，藍天清澈如洗。', '稻浪金黃耀眼，山巒翠綠綿延，藍天清澈如洗', '排比', ['設問', '頂真', '映襯'], '三句結構工整並列，全景展現花東色彩，屬於排比。', 'Parallelism (three balanced landscape descriptions)'),
    ],
  },
  {
    id: 'zh-rh-g5-3',
    tier: 4,
    title: '說服力升級：設問與映襯實戰',
    shortTag: '小五修辭',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
    emblemCollectibleId: 'twnm-lantern-fox',
    guides: [
      { name: '設問', zhuyin: 'ㄕㄜˋ ㄨㄣˋ', tip: '善用提問與反問引導思考', example: '誰不想住在乾淨的地球？' },
      { name: '映襯', zhuyin: 'ㄧㄥˋ ㄔㄣˋ', tip: '用鮮明對照強化論點', example: '寧可慢一步求準，也不要搶快出錯。' },
    ],
    items: [
      rq('rh-g5-3-1', '短短十分鐘的複習，就能省下考前一整晚的慌張，這筆時間帳不是很划算嗎？', '這筆時間帳不是很划算嗎？', '設問', ['頂真', '誇飾', '擬人'], '以反問引導讀者認同「每天複習很划算」，屬於設問。', 'Rhetorical Question persuading the reader'),
      rq('rh-g5-3-2', '失敗的苦澀，往往會釀出下一次成功最甘甜的果實。', '失敗的苦澀，往往會釀出下一次成功最甘甜的果實', '映襯', ['排比', '設問', '頂真'], '用「失敗／苦澀」對照「成功／甘甜」，深化道理，屬於映襯。', 'Antithesis (bitter failure vs. sweet success)'),
      rq('rh-g5-3-3', '小小的善意，也能點亮大大的溫暖。', '小小的善意，也能點亮大大的溫暖', '映襯', ['誇飾', '頂真', '設問'], '以「小小」對照「大大」，凸顯舉手之勞的巨大影響力，屬於映襯。', 'Contrast (small kindness sparking great warmth)'),
      rq('rh-g5-3-4', '為什麼候鳥每年秋天都要飛來台灣度冬？因為這裡有豐富的濕地與溫暖氣候。', '為什麼候鳥每年秋天都要飛來台灣度冬？因為這裡有豐富的濕地與溫暖氣候。', '設問', ['擬人', '排比', '誇飾'], '自問自答清楚點出科普重點，屬於設問中的提問。', 'Hypophora (posing and immediately answering a why-question)'),
    ],
  },
  {
    id: 'zh-rh-g5-4',
    tier: 4,
    title: '小五綜合：七大修辭全面辨識',
    shortTag: '小五綜合',
    accentHex: '#0284C7',
    bgHex: '#F0F9FF',
    emblemCollectibleId: 'twwl-alishan-squirrel',
    guides: [
      { name: '頂真', zhuyin: 'ㄉㄧㄥˇ ㄓㄣ', tip: '前尾接後頭', example: '山連水，水連天。' },
      { name: '誇飾', zhuyin: 'ㄎㄨㄚ ㄕˋ', tip: '放大或縮小超過現實', example: '一秒鐘像過了一整年。' },
    ],
    items: [
      rq('rh-g5-4-1', '書本打開視野，視野開闊心胸，心胸容納世界。', '書本打開視野，視野開闊心胸，心胸容納世界', '頂真', ['譬喻', '設問', '誇飾'], '「視野→視野」「心胸→心胸」環環相扣，語勢連貫，屬於頂真。', 'Anadiplosis (vision -> open mind -> the whole world)'),
      rq('rh-g5-4-2', '上台領獎前的十秒鐘，我緊張得覺得時間像過了一整年那麼長！', '覺得時間像過了一整年那麼長', '誇飾', ['頂真', '設問', '排比'], '把短短十秒鐘誇張成一整年，傳神表現等待時的緊張，屬於誇飾。', 'Hyperbole (ten seconds feeling like a whole year)'),
      rq('rh-g5-4-3', '閱讀是一把鑰匙，能為我們打開通往古今中外的時光大門。', '閱讀是一把鑰匙', '譬喻', ['擬人', '映襯', '頂真'], '直接將閱讀比作鑰匙（暗喻），形象點出閱讀的功能，屬於譬喻。', 'Metaphor (reading as a key)'),
      rq('rh-g5-4-4', '夜深了，路燈仍忠實地守在街角，默默照亮晚歸行人的路。', '路燈仍忠實地守在街角，默默照亮晚歸行人的路', '擬人', ['誇飾', '設問', '排比'], '以「忠實守候、默默照亮」賦予路燈守護者般的情感，屬於擬人。', 'Personification (streetlamp loyally standing guard)'),
    ],
  },

  // ── G6 (tier 5) × 4 sets ────────────────────────────────────────────────────
  {
    id: 'zh-rh-g6-1',
    tier: 5,
    title: '國一銜接：古詩名句中的修辭藝術',
    shortTag: '小六修辭',
    accentHex: '#BE123C',
    bgHex: '#FFF1F2',
    emblemCollectibleId: 'twwl-leopard-cat',
    guides: [
      { name: '誇飾', zhuyin: 'ㄎㄨㄚ ㄕˋ', tip: '古典詩歌常用極大數字寫壯闊氣勢', example: '飛流直下三千尺。' },
      { name: '映襯', zhuyin: 'ㄧㄥˋ ㄔㄣˋ', tip: '以靜襯動、以少襯多', example: '蟬噪林逾靜，鳥鳴山更幽。' },
    ],
    items: [
      rq('rh-g6-1-1', '李白寫廬山瀑布「飛流直下三千尺，疑是銀河落九天」，展現磅礴氣勢。', '飛流直下三千尺', '誇飾', ['設問', '頂真', '排比'], '用「三千尺」大幅誇張瀑布的落差與氣勢，是古典詩歌最著名的誇飾之一。', 'Hyperbole (a waterfall plunging three thousand feet)'),
      rq('rh-g6-1-2', '詩句「蟬噪林逾靜，鳥鳴山更幽」用細微聲響反而凸顯山林的寂靜。', '蟬噪林逾靜，鳥鳴山更幽', '映襯', ['誇飾', '頂真', '設問'], '以「噪／鳴」之動聲反襯「靜／幽」之寂靜，屬於極高明的映襯。', 'Contrast (subtle chirps deepening mountain silence)'),
      rq('rh-g6-1-3', '古詩云「春風又綠江南岸，明月何時照我還？」寄託濃濃思鄉情懷。', '明月何時照我還？', '設問', ['排比', '頂真', '誇飾'], '借問明月表達心中沒有確切答案的思歸之情，屬於設問中的「懸問」。', 'Rhetorical Question (wistful open question to the moon)'),
      rq('rh-g6-1-4', '詩句「蠟炬成灰淚始乾」把蠟燭融化的蠟油寫成流不盡的眼淚。', '蠟炬成灰淚始乾', '擬人', ['排比', '設問', '頂真'], '將蠟燭燃燒滴蠟擬人為含淚奉獻，情感真摯動人，屬於擬人。', 'Personification (candle shedding wax like tears)'),
    ],
  },
  {
    id: 'zh-rh-g6-2',
    tier: 5,
    title: '國一銜接：散文名篇的排比與頂真',
    shortTag: '小六修辭',
    accentHex: '#4F46E5',
    bgHex: '#EEF2FF',
    emblemCollectibleId: 'twwl-salmon-sprite',
    guides: [
      { name: '排比', zhuyin: 'ㄆㄞˊ ㄅㄧˇ', tip: '排比能營造如音樂般的抒情節奏', example: '燕子去了，有再來的時候……' },
      { name: '頂真', zhuyin: 'ㄉㄧㄥˇ ㄓㄣ', tip: '連鎖遞進讓論述環環相扣', example: '心靜則明，明則能定。' },
    ],
    items: [
      rq('rh-g6-2-1', '朱自清寫道：「燕子去了，有再來的時候；楊柳枯了，有再青的時候；桃花謝了，有再開的時候。」', '燕子去了，有再來的時候；楊柳枯了，有再青的時候；桃花謝了，有再開的時候', '排比', ['頂真', '誇飾', '設問'], '連用三組相同句式描寫萬物循環，襯托時光一去不復返，屬於排比。', 'Parallelism (three cyclical nature clauses)'),
      rq('rh-g6-2-2', '學習之道在於「讀而能思，思而能問，問而能行」，方能融會貫通。', '讀而能思，思而能問，問而能行', '頂真', ['譬喻', '誇飾', '映襯'], '「思→思」「問→問」首尾相銜，清楚呈現思考遞進脈絡，屬於頂真。', 'Anadiplosis (chaining reading -> thinking -> asking -> doing)'),
      rq('rh-g6-2-3', '時間就像指縫間滑落的細沙，越是握緊，越是悄悄流逝。', '時間就像指縫間滑落的細沙', '譬喻', ['頂真', '排比', '設問'], '把無形的時間比喻成指縫滑落的細沙，讓抽象概念具象化，屬於譬喻。', 'Simile (time as fine sand slipping through fingers)'),
      rq('rh-g6-2-4', '友誼需要真誠灌溉，需要耐心傾聽，需要彼此成全。', '需要真誠灌溉，需要耐心傾聽，需要彼此成全', '排比', ['映襯', '誇飾', '頂真'], '連續三個「需要……」並列，強化友誼珍貴的節奏感，屬於排比。', 'Parallelism (three parallel phrases starting with "needs")'),
    ],
  },
  {
    id: 'zh-rh-g6-3',
    tier: 5,
    title: '國一銜接：辨析易混淆修辭',
    shortTag: '小六修辭',
    accentHex: '#047857',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'twwl-black-bear',
    guides: [
      { name: '映襯', zhuyin: 'ㄧㄥˋ ㄔㄣˋ', tip: '重點在「相反／相對兩端並列」', example: '外冷內熱的貓咪。' },
      { name: '譬喻', zhuyin: 'ㄆㄧˋ ㄩˋ', tip: '重點在「甲與乙不同類卻有相似點」', example: '笑聲如銀鈴般清脆。' },
    ],
    items: [
      rq('rh-g6-3-1', '看似平凡的石頭路，其實承載著百年來最不平凡的歷史足跡。', '看似平凡的石頭路，其實承載著百年來最不平凡的歷史足跡', '映襯', ['譬喻', '排比', '頂真'], '以「平凡」與「不平凡」形成強烈對比，凸顯歷史重量，屬於映襯。', 'Antithesis (ordinary path carrying extraordinary history)'),
      rq('rh-g6-3-2', '考卷發下來前，教室安靜得連一根針掉在地上都聽得清清楚楚。', '安靜得連一根針掉在地上都聽得清清楚楚', '誇飾', ['譬喻', '設問', '映襯'], '以「聽見針落地」極度誇張教室寂靜的程度，屬於誇飾。', 'Hyperbole (so quiet you could hear a pin drop)'),
      rq('rh-g6-3-3', '究竟是天賦決定了成就，還是日復一日的堅持造就了奇蹟？答案不言而喻。', '究竟是天賦決定了成就，還是日復一日的堅持造就了奇蹟？', '設問', ['頂真', '排比', '擬人'], '以選擇式發問引領讀者深思並導向答案，屬於設問。', 'Rhetorical Question framing a thoughtful thesis'),
      rq('rh-g6-3-4', '一盞微光照亮一顆心，一顆心溫暖一座城。', '一盞微光照亮一顆心，一顆心溫暖一座城', '頂真', ['誇飾', '設問', '映襯'], '上句末「一顆心」緊接下句首「一顆心」，前後呼應連綿，屬於頂真。', 'Anadiplosis (one heart linking light to the whole city)'),
    ],
  },
  {
    id: 'zh-rh-g6-4',
    tier: 5,
    title: '國一銜接：七大修辭終極實戰',
    shortTag: '小六總複習',
    accentHex: '#C2410C',
    bgHex: '#FFF7ED',
    emblemCollectibleId: 'twwl-mikado-pheasant',
    guides: [
      { name: '譬喻', zhuyin: 'ㄆㄧˋ ㄩˋ', tip: '比方聯想', example: '書海無涯。' },
      { name: '映襯', zhuyin: 'ㄧㄥˋ ㄔㄣˋ', tip: '正反對照', example: '越簡單越深奧。' },
      { name: '頂真', zhuyin: 'ㄉㄧㄥˇ ㄓㄣ', tip: '首尾接龍', example: '知行合一，合一生力。' },
    ],
    items: [
      rq('rh-g6-4-1', '夕陽把最後一抹金光收進行囊，輕輕向大海揮手道別。', '夕陽把最後一抹金光收進行囊，輕輕向大海揮手道別', '擬人', ['譬喻', '誇飾', '頂真'], '「收進行囊、揮手道別」把夕陽當成旅人描寫，溫柔細膩，屬於擬人。', 'Personification (sunset packing gold rays and waving goodbye)'),
      rq('rh-g6-4-2', '人生路上沒有永遠的順風，也沒有永遠的逆境，轉個彎就會遇見風景。', '沒有永遠的順風，也沒有永遠的逆境', '映襯', ['頂真', '設問', '誇飾'], '將「順風」與「逆境」成對反襯，表達豁達的人生觀，屬於映襯。', 'Contrast (tailwinds vs. adversity)'),
      rq('rh-g6-4-3', '勇氣不是不害怕，而是帶著害怕依然向前走；不是不跌倒，而是跌倒後依然站起來；不是不流淚，而是擦乾眼淚依然微笑。', '不是不害怕，而是帶著害怕依然向前走；不是不跌倒，而是跌倒後依然站起來；不是不流淚，而是擦乾眼淚依然微笑', '排比', ['頂真', '設問', '誇飾'], '三組結構完全一致的「不是……而是……」排開，氣勢磅礴感人，屬於排比。', 'Parallelism (three inspiring "not... but..." clauses)'),
      rq('rh-g6-4-4', '誰說夢想遙不可及？只要今天踏出第一步，遠方就離你更近了一步。', '誰說夢想遙不可及？', '設問', ['譬喻', '擬人', '頂真'], '以反問「誰說夢想遙不可及？」破除畏懼、激勵行動，屬於設問。', 'Rhetorical Question motivating action'),
    ],
  },
  ...WAVE2B_CHINESE_RHETORIC_SETS,
];

export function getChineseRhetoricSetsByTier(tier: DifficultyTier): ChineseRhetoricSet[] {
  return BUILTIN_CHINESE_RHETORIC_SETS.filter((s) => s.tier === tier);
}
