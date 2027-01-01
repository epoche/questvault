import type { ReadingQuestSet } from '../../core/readingTypes';

/**
 * Wave 2 — Grade 3 & Grade 4 Traditional Chinese Reading Expansion (4 sets · 8 passages · 24 questions)
 * Fills the G3 (tier 2) and G4 (tier 3) reading gap with authentic Taiwan practical & STEM texts:
 * - G3: School Activity Poster & Library Rules (非連續文本應用文); Letter to Grandma (台灣書信格式)
 * - G4: Taiwan Endemic Wildlife Science (石虎與台灣藍鵲保育); High-Speed & TRA Rail Timetable (生活圖表推理)
 * Strictly aligned with Taiwan MOE 1:1 Zhuyin & orthography.
 */
export const EXPANSION_CHINESE_READING_QUESTS: ReadingQuestSet[] = [
  // ── G3 (tier 2) Set 1: School Activity Poster & Library Notice ──
  {
    id: 'zh-read-g3-poster-notice',
    subjectId: 'chinese',
    tier: 2,
    title: '校園活動海報與公告',
    shortTag: '生活應用文',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    emblemCollectibleId: 'puppypark-dalmatian-spot',
    passages: [
      {
        id: 'zh-read-g3-pn-p1',
        title: '秋季校園閱讀嘉年華海報',
        titleZhuyin: 'ㄑㄧㄡ ㄐㄧˋ ㄒㄧㄠˋ ㄩㄢˊ ㄩㄝˋ ㄉㄨˊ ㄐㄧㄚ ㄋㄧㄢˊ ㄏㄨㄚˊ ㄏㄞˇ ㄅㄠˋ',
        sentences: [
          '時間：十月十八日星期六上午九點到下午兩點，地點在操場與圖書室。',
          '活動包含故事劇場、二手繪本交換攤位，以及集章換小書籤。',
          '想參加交換繪本的同學，請自備一本九成新以上的故事書並準時報到。',
        ],
        sentencesZhuyin: [
          'ㄕˊ ㄐㄧㄢ ㄕˊ ㄩㄝˋ ㄕˊ ㄅㄚ ㄖˋ ㄒㄧㄥ ㄑㄧˊ ㄌㄧㄡˋ ㄕㄤˋ ㄨˇ ㄐㄧㄡˇ ㄉㄧㄢˇ ㄉㄠˋ ㄒㄧㄚˋ ㄨˇ ㄌㄧㄤˇ ㄉㄧㄢˇ ㄉㄧˋ ㄉㄧㄢˇ ㄗㄞˋ ㄘㄠ ㄔㄤˇ ㄩˇ ㄊㄨˊ ㄕㄨ ㄕˋ',
          'ㄏㄨㄛˊ ㄉㄨㄥˋ ㄅㄠ ㄏㄢˊ ㄍㄨˋ ˙ㄕ ㄐㄩˋ ㄔㄤˇ ㄦˋ ㄕㄡˇ ㄏㄨㄟˋ ㄅㄣˇ ㄐㄧㄠ ㄏㄨㄢˋ ㄊㄢ ㄨㄟˋ ㄧˇ ㄐㄧˊ ㄐㄧˊ ㄓㄤ ㄏㄨㄢˋ ㄒㄧㄠˇ ㄕㄨ ㄑㄧㄢ',
          'ㄒㄧㄤˇ ㄘㄢ ㄐㄧㄚ ㄐㄧㄠ ㄏㄨㄢˋ ㄏㄨㄟˋ ㄅㄣˇ ˙ㄉㄜ ㄊㄨㄥˊ ㄒㄩㄝˊ ㄑㄧㄥˇ ㄗˋ ㄅㄟˋ ㄧ ㄅㄣˇ ㄐㄧㄡˇ ㄔㄥˊ ㄒㄧㄣ ㄧˇ ㄕㄤˋ ˙ㄉㄜ ㄍㄨˋ ˙ㄕ ㄕㄨ ㄅㄧㄥˋ ㄓㄨㄣˇ ㄕˊ ㄅㄠˋ ㄉㄠˋ',
        ],
        englishGist:
          'A school autumn reading carnival poster listing date, time, location, activities like story theater and picture-book swap, and participation rules.',
        spotlightVocab: [
          { word: '地點', zhuyin: 'ㄉㄧˋ ㄉㄧㄢˇ', hint: 'location / venue（活動舉辦的位置）' },
          { word: '自備', zhuyin: 'ㄗˋ ㄅㄟˋ', hint: 'bring your own（自己先準備好帶來）' },
          { word: '準時', zhuyin: 'ㄓㄨㄣˇ ㄕˊ', hint: 'on time / punctual（照規定時間不遲到）' },
        ],
        questions: [
          {
            id: 'zh-read-g3-pn-p1-q1',
            skillTag: '細節閱讀',
            prompt: '這場閱讀嘉年華是在星期幾的幾點開始？',
            choices: ['星期五下午兩點', '星期六上午九點', '星期日上午九點', '星期六下午三點'],
            correctIndex: 1,
            explanation: '海報第一句清楚寫明：「十月十八日星期六上午九點到下午兩點」。',
          },
          {
            id: 'zh-read-g3-pn-p1-q2',
            skillTag: '文意推論',
            prompt: '小安想參加「二手繪本交換」，他應該準備什麼？',
            choices: ['一本九成新以上的故事書', '一張空的電影票', '一把羽毛球拍', '五張舊考卷'],
            correctIndex: 0,
            explanation: '第三句提醒參加交換繪本的同學要「自備一本九成新以上的故事書」。',
          },
          {
            id: 'zh-read-g3-pn-p1-q3',
            skillTag: '細節閱讀',
            prompt: '在這次活動中集滿印章可以換到什麼紀念品？',
            choices: ['新書包', '鉛筆盒', '小書籤', '籃球'],
            correctIndex: 2,
            explanation: '海報第二句提到活動包含「集章換小書籤」。',
          },
        ],
      },
      {
        id: 'zh-read-g3-pn-p2',
        title: '社區圖書館借書須知',
        titleZhuyin: 'ㄕㄜˋ ㄑㄩ ㄊㄨˊ ㄕㄨ ㄍㄨㄢˇ ㄐㄧㄝˋ ㄕㄨ ㄒㄩ ㄓ',
        sentences: [
          '每位讀者持借閱證一次最多可借十本書，借期為二十八天。',
          '如果快到期卻還沒看完，只要無人預約，就能上網續借一次。',
          '館內請放輕腳步並禁止飲食，一起守護安靜整潔的閱讀空間。',
        ],
        sentencesZhuyin: [
          'ㄇㄟˇ ㄨㄟˋ ㄉㄨˊ ㄓㄜˇ ㄔˊ ㄐㄧㄝˋ ㄩㄝˋ ㄓㄥˋ ㄧ ㄘˋ ㄗㄨㄟˋ ㄉㄨㄛ ㄎㄜˇ ㄐㄧㄝˋ ㄕˊ ㄅㄣˇ ㄕㄨ ㄐㄧㄝˋ ㄑㄧˊ ㄨㄟˊ ㄦˋ ㄕˊ ㄅㄚ ㄊㄧㄢ',
          'ㄖㄨˊ ㄍㄨㄛˇ ㄎㄨㄞˋ ㄉㄠˋ ㄑㄧˊ ㄑㄩㄝˋ ㄏㄞˊ ㄇㄟˊ ㄎㄢˋ ㄨㄢˊ ㄓˇ ㄧㄠˋ ㄨˊ ㄖㄣˊ ㄩˋ ㄩㄝ ㄐㄧㄡˋ ㄋㄥˊ ㄕㄤˋ ㄨㄤˇ ㄒㄩˋ ㄐㄧㄝˋ ㄧ ㄘˋ',
          'ㄍㄨㄢˇ ㄋㄟˋ ㄑㄧㄥˇ ㄈㄤˋ ㄑㄧㄥ ㄐㄧㄠˇ ㄅㄨˋ ㄅㄧㄥˋ ㄐㄧㄣˋ ㄓˇ ㄧㄣˇ ㄕˊ ㄧ ㄑㄧˇ ㄕㄡˇ ㄏㄨˋ ㄢ ㄐㄧㄥˋ ㄓㄥˇ ㄐㄧㄝˊ ˙ㄉㄜ ㄩㄝˋ ㄉㄨˊ ㄎㄨㄥ ㄐㄧㄢ',
        ],
        englishGist:
          'A community library notice explaining borrowing limits, loan duration, online renewal rules, and quiet etiquette.',
        spotlightVocab: [
          { word: '借期', zhuyin: 'ㄐㄧㄝˋ ㄑㄧˊ', hint: 'loan period（可以借書的天數）' },
          { word: '預約', zhuyin: 'ㄩˋ ㄩㄝ', hint: 'reserve in advance（先登記等書回來）' },
          { word: '續借', zhuyin: 'ㄒㄩˋ ㄐㄧㄝˋ', hint: 'renew a loan（延長借書的時間）' },
        ],
        questions: [
          {
            id: 'zh-read-g3-pn-p2-q1',
            skillTag: '細節閱讀',
            prompt: '持借閱證一次最多能借幾本書、借幾天？',
            choices: ['五本書、十四天', '二十本書、七天', '三本書、三十天', '十本書、二十八天'],
            correctIndex: 3,
            explanation: '公告第一句說明一次最多可借「十本書」，借期為「二十八天」。',
          },
          {
            id: 'zh-read-g3-pn-p2-q2',
            skillTag: '文意推論',
            prompt: '書快到期卻還沒讀完時，在什麼條件下可以上網續借？',
            choices: ['只要把書借給同學就能續借', '必須沒有其他讀者預約那本書', '每天都要去櫃檯排隊', '只要帶點心到館內就能續借'],
            correctIndex: 1,
            explanation: '第二句提到「只要無人預約，就能上網續借一次」。',
          },
          {
            id: 'zh-read-g3-pn-p2-q3',
            skillTag: '細節閱讀',
            prompt: '下列哪一種行為符合這座社區圖書館的館內規定？',
            choices: ['輕聲走路、不在館內吃喝東西', '邊吃洋芋片邊大聲朗讀', '在書架旁追逐賽跑', '直接把書放進書包不刷借閱證'],
            correctIndex: 0,
            explanation: '第三句呼籲大家「放輕腳步並禁止飲食」，維持安靜整潔的閱讀環境。',
          },
        ],
      },
    ],
  },

  // ── G3 (tier 2) Set 2: Letters & Travel Postcards ──
  {
    id: 'zh-read-g3-letters-postcards',
    subjectId: 'chinese',
    tier: 2,
    title: '給外婆的一封信與明信片',
    shortTag: '溫暖書信',
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
    emblemCollectibleId: 'valentine-love-letter',
    passages: [
      {
        id: 'zh-read-g3-lp-p1',
        title: '從美國寄回台南的一封信',
        titleZhuyin: 'ㄘㄨㄥˊ ㄇㄟˇ ㄍㄨㄛˊ ㄐㄧˋ ㄏㄨㄟˊ ㄊㄞˊ ㄋㄢˊ ˙ㄉㄜ ㄧ ㄈㄥ ㄒㄧㄣˋ',
        sentences: [
          '親愛的外婆：最近台南天氣是不是很熱？記得多喝開水喔！',
          '我這學期學會了許多繁體中文字，還能在卡片上親手寫下您的名字。',
          '好期待今年暑假回台灣，陪您去巷口吃芒果冰！孫女小芸敬上。',
        ],
        sentencesZhuyin: [
          'ㄑㄧㄣ ㄞˋ ˙ㄉㄜ ㄨㄞˋ ㄆㄛˊ ㄗㄨㄟˋ ㄐㄧㄣˋ ㄊㄞˊ ㄋㄢˊ ㄊㄧㄢ ㄑㄧˋ ㄕˋ ㄅㄨˋ ㄕˋ ㄏㄣˇ ㄖㄜˋ ㄐㄧˋ ˙ㄉㄜ ㄉㄨㄛ ㄏㄜ ㄎㄞ ㄕㄨㄟˇ ˙ㄛ',
          'ㄨㄛˇ ㄓㄜˋ ㄒㄩㄝˊ ㄑㄧˊ ㄒㄩㄝˊ ㄏㄨㄟˋ ˙ㄌㄜ ㄒㄩˇ ㄉㄨㄛ ㄈㄢˊ ㄊㄧˇ ㄓㄨㄥ ㄨㄣˊ ㄗˋ ㄏㄞˊ ㄋㄥˊ ㄗㄞˋ ㄎㄚˇ ㄆㄧㄢˋ ㄕㄤˋ ㄑㄧㄣ ㄕㄡˇ ㄒㄧㄝˇ ㄒㄧㄚˋ ㄋㄧㄣˊ ˙ㄉㄜ ㄇㄧㄥˊ ㄗˋ',
          'ㄏㄠˇ ㄑㄧˊ ㄉㄞˋ ㄐㄧㄣ ㄋㄧㄢˊ ㄕㄨˇ ㄐㄧㄚˋ ㄏㄨㄟˊ ㄊㄞˊ ㄨㄢ ㄆㄟˊ ㄋㄧㄣˊ ㄑㄩˋ ㄒㄧㄤˋ ㄎㄡˇ ㄔ ㄇㄤˊ ㄍㄨㄛˇ ㄅㄧㄥ ㄙㄨㄣ ㄋㄩˇ ㄒㄧㄠˇ ㄩㄣˊ ㄐㄧㄥˋ ㄕㄤˋ',
        ],
        englishGist:
          'A warm letter written by Xiaoyun from the US to her grandma in Tainan, sharing her Traditional Chinese progress and excitement for summer mango shaved ice.',
        spotlightVocab: [
          { word: '親手', zhuyin: 'ㄑㄧㄣ ㄕㄡˇ', hint: 'with one’s own hands（自己動手完成）' },
          { word: '期待', zhuyin: 'ㄑㄧˊ ㄉㄞˋ', hint: 'look forward to（滿心盼望事情到來）' },
          { word: '敬上', zhuyin: 'ㄐㄧㄥˋ ㄕㄤˋ', hint: 'respectfully yours（寫給長輩的信末敬語）' },
        ],
        questions: [
          {
            id: 'zh-read-g3-lp-p1-q1',
            skillTag: '細節閱讀',
            prompt: '這封信是誰寫給誰的？',
            choices: ['外婆寫給小芸的老師', '小芸寫給住在台南的外婆', '外婆寫給台南的鄰居', '小芸寫給班上同學'],
            correctIndex: 1,
            explanation: '信的開頭稱呼「親愛的外婆」，結尾署名「孫女小芸敬上」，可知是小芸寫給外婆的信。',
          },
          {
            id: 'zh-read-g3-lp-p1-q2',
            skillTag: '語境理解',
            prompt: '信末寫上「敬上」，主要表達小芸對外婆的什麼心意？',
            choices: ['忘記寫日期的抱歉', '向長輩表達尊敬與禮貌', '提醒外婆回信要寄快遞', '表示兩人其實不熟'],
            correctIndex: 1,
            explanation: '中文書信中，晚輩寫信給長輩常在署名後加上「敬上」，展現尊敬與禮貌。',
          },
          {
            id: 'zh-read-g3-lp-p1-q3',
            skillTag: '細節閱讀',
            prompt: '小芸暑假回台灣最期待陪外婆去巷口做什麼？',
            choices: ['買新腳踏車', '去海邊放風箏', '一起吃芒果冰', '參觀動物園'],
            correctIndex: 2,
            explanation: '第三句寫著：「好期待今年暑假回台灣，陪您去巷口吃芒果冰！」',
          },
        ],
      },
      {
        id: 'zh-read-g3-lp-p2',
        title: '阿里山森林小火車明信片',
        titleZhuyin: 'ㄚ ㄌㄧˇ ㄕㄢ ㄙㄣ ㄌㄧㄣˊ ㄒㄧㄠˇ ㄏㄨㄛˇ ㄔㄜ ㄇㄧㄥˊ ㄒㄧㄣˋ ㄆㄧㄢˋ',
        sentences: [
          '清晨五點，我們搭上紅色森林小火車，沿著之字形鐵道緩緩上山。',
          '太陽從雲海跳出來那一刻，金色陽光把整片檜木林照得閃閃發亮。',
          '這張明信片蓋上了阿里山郵局的紀念章，寄給你分享高山的清新空氣！',
        ],
        sentencesZhuyin: [
          'ㄑㄧㄥ ㄔㄣˊ ㄨˇ ㄉㄧㄢˇ ㄨㄛˇ ˙ㄇㄣ ㄉㄚ ㄕㄤˋ ㄏㄨㄥˊ ㄙㄜˋ ㄙㄣ ㄌㄧㄣˊ ㄒㄧㄠˇ ㄏㄨㄛˇ ㄔㄜ ㄧㄢˊ ˙ㄓㄜ ㄓ ㄗˋ ㄒㄧㄥˊ ㄊㄧㄝˇ ㄉㄠˋ ㄏㄨㄢˇ ㄏㄨㄢˇ ㄕㄤˋ ㄕㄢ',
          'ㄊㄞˋ ㄧㄤˊ ㄘㄨㄥˊ ㄩㄣˊ ㄏㄞˇ ㄊㄧㄠˋ ㄔㄨ ㄌㄞˊ ㄋㄚˋ ㄧ ㄎㄜˋ ㄐㄧㄣ ㄙㄜˋ ㄧㄤˊ ㄍㄨㄤ ㄅㄚˇ ㄓㄥˇ ㄆㄧㄢˋ ㄍㄨㄟˋ ㄇㄨˋ ㄌㄧㄣˊ ㄓㄠˋ ˙ㄉㄜ ㄕㄢˇ ㄕㄢˇ ㄈㄚ ㄌㄧㄤˋ',
          'ㄓㄜˋ ㄓㄤ ㄇㄧㄥˊ ㄒㄧㄣˋ ㄆㄧㄢˋ ㄍㄞˋ ㄕㄤˋ ˙ㄌㄜ ㄚ ㄌㄧˇ ㄕㄢ ㄧㄡˊ ㄐㄩˊ ˙ㄉㄜ ㄐㄧˋ ㄋㄧㄢˋ ㄓㄤ ㄐㄧˋ ㄍㄟˇ ㄋㄧˇ ㄈㄣ ㄒㄧㄤˇ ㄍㄠ ㄕㄢ ˙ㄉㄜ ㄑㄧㄥ ㄒㄧㄣ ㄎㄨㄥ ㄑㄧˋ',
        ],
        englishGist:
          'A postcard from Alishan describing the red forest train climbing zigzag tracks at dawn to see the sunrise over a sea of clouds and cypress trees.',
        spotlightVocab: [
          { word: '緩緩', zhuyin: 'ㄏㄨㄢˇ ㄏㄨㄢˇ', hint: 'slowly and gently（慢慢地移動）' },
          { word: '雲海', zhuyin: 'ㄩㄣˊ ㄏㄞˇ', hint: 'sea of clouds（高山上像大海般寬廣的雲層）' },
          { word: '清新', zhuyin: 'ㄑㄧㄥ ㄒㄧㄣ', hint: 'fresh and crisp（乾淨涼爽、讓人精神一振）' },
        ],
        questions: [
          {
            id: 'zh-read-g3-lp-p2-q1',
            skillTag: '細節閱讀',
            prompt: '作者清晨五點搭乘阿里山森林小火車，主要看到了哪兩樣自然美景？',
            choices: ['瀑布與冰川', '雲海日出與檜木林', '沙漠與仙人掌', '珊瑚礁與熱帶魚'],
            correctIndex: 1,
            explanation: '第二句描寫「太陽從雲海跳出來」並照亮「整片檜木林」。',
          },
          {
            id: 'zh-read-g3-lp-p2-q2',
            skillTag: '語境理解',
            prompt: '句中「沿著之字形鐵道緩緩上山」的「緩緩」是什麼意思？',
            choices: ['慢慢地、不急不徐地', '非常快地衝上去', '突然停下來不動', '發出巨大的雷聲'],
            correctIndex: 0,
            explanation: '「緩緩」形容動作從容緩慢，描繪山區小火車平穩爬坡的樣子。',
          },
          {
            id: 'zh-read-g3-lp-p2-q3',
            skillTag: '細節閱讀',
            prompt: '作者特別在這張明信片上加了什麼旅行留念？',
            choices: ['一片壓乾的楓葉', '一張火車時刻表', '阿里山郵局的紀念章', '一顆檜木種子'],
            correctIndex: 2,
            explanation: '第三句提到「這張明信片蓋上了阿里山郵局的紀念章」。',
          },
        ],
      },
    ],
  },

  // ── G4 (tier 3) Set 3: Taiwan Endemic Wildlife Conservation (Science Reading) ──
  {
    id: 'zh-read-g4-tw-wildlife',
    subjectId: 'chinese',
    tier: 3,
    title: '台灣原生與特有保育筆記',
    shortTag: '生態科普',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'thanksgiving-maple-fox',
    passages: [
      {
        id: 'zh-read-g4-wl-p1',
        title: '淺山精靈：守護台灣石虎',
        titleZhuyin: 'ㄑㄧㄢˇ ㄕㄢ ㄐㄧㄥ ㄌㄧㄥˊ ㄕㄡˇ ㄏㄨˋ ㄊㄞˊ ㄨㄢ ㄕˊ ㄏㄨˇ',
        sentences: [
          '石虎是台灣現存唯一的原生貓科動物，耳背有白斑、額頭有兩條白色縱紋。',
          '牠們習慣在海拔較低的淺山農田活動，夜間幫忙捕捉田鼠，是農夫的好幫手。',
          '因為道路開發容易造成路殺，保育團隊設置生態廊道並推廣友善農法，讓石虎安心回家。',
        ],
        sentencesZhuyin: [
          'ㄕˊ ㄏㄨˇ ㄕˋ ㄊㄞˊ ㄨㄢ ㄒㄧㄢˋ ㄘㄨㄣˊ ㄨㄟˊ ㄧ ˙ㄉㄜ ㄩㄢˊ ㄕㄥ ㄇㄠ ㄎㄜ ㄉㄨㄥˋ ㄨˋ ㄦˇ ㄅㄟˋ ㄧㄡˇ ㄅㄞˊ ㄅㄢ ㄜˊ ㄊㄡˊ ㄧㄡˇ ㄌㄧㄤˇ ㄊㄧㄠˊ ㄅㄞˊ ㄙㄜˋ ㄗㄨㄥˋ ㄨㄣˊ',
          'ㄊㄚ ˙ㄇㄣ ㄒㄧˊ ㄍㄨㄢˋ ㄗㄞˋ ㄏㄞˇ ㄅㄚˊ ㄐㄧㄠˋ ㄉㄧ ˙ㄉㄜ ㄑㄧㄢˇ ㄕㄢ ㄋㄨㄥˊ ㄊㄧㄢˊ ㄏㄨㄛˊ ㄉㄨㄥˋ ㄧㄝˋ ㄐㄧㄢ ㄅㄤ ㄇㄤˊ ㄅㄨˇ ㄓㄨㄛ ㄊㄧㄢˊ ㄕㄨˇ ㄕˋ ㄋㄨㄥˊ ㄈㄨ ˙ㄉㄜ ㄏㄠˇ ㄅㄤ ㄕㄡˇ',
          'ㄧㄣ ㄨㄟˋ ㄉㄠˋ ㄌㄨˋ ㄎㄞ ㄈㄚ ㄖㄨㄥˊ ㄧˋ ㄗㄠˋ ㄔㄥˊ ㄌㄨˋ ㄕㄚ ㄅㄠˇ ㄩˋ ㄊㄨㄢˊ ㄉㄨㄟˋ ㄕㄜˋ ㄓˋ ㄕㄥ ㄊㄞˋ ㄌㄤˊ ㄉㄠˋ ㄅㄧㄥˋ ㄊㄨㄟ ㄍㄨㄤˇ ㄧㄡˇ ㄕㄢˋ ㄋㄨㄥˊ ㄈㄚˇ ㄖㄤˋ ㄕˊ ㄏㄨˇ ㄢ ㄒㄧㄣ ㄏㄨㄟˊ ㄐㄧㄚ',
        ],
        englishGist:
          'A science passage about Taiwan’s native leopard cat (Shihu), its distinguishing white ear spots and forehead stripes, its role in low-elevation farms, and eco-corridors protecting it.',
        spotlightVocab: [
          { word: '原生', zhuyin: 'ㄩㄢˊ ㄕㄥ', hint: 'native / indigenous species（原本就生於這片土地的）' },
          { word: '生態廊道', zhuyin: 'ㄕㄥ ㄊㄞˋ ㄌㄤˊ ㄉㄠˋ', hint: 'wildlife corridor（讓動物安全穿越馬路的專用通道）' },
          { word: '友善農法', zhuyin: 'ㄧㄡˇ ㄕㄢˋ ㄋㄨㄥˊ ㄈㄚˇ', hint: 'eco-friendly farming（不用毒藥、兼顧生態的耕作方式）' },
        ],
        questions: [
          {
            id: 'zh-read-g4-wl-p1-q1',
            skillTag: '細節閱讀',
            prompt: '依據文章說明，哪兩項外觀特徵最能幫助我們分辨台灣石虎？',
            choices: ['全身純白且沒有尾巴', '耳背有白斑、額頭有兩條白色縱紋', '長著一對藍色長尾羽', '背上有堅硬的六角形龜殼'],
            correctIndex: 1,
            explanation: '第一句明確指出石虎「耳背有白斑、額頭有兩條白色縱紋」。',
          },
          {
            id: 'zh-read-g4-wl-p1-q2',
            skillTag: '文意推論',
            prompt: '為什麼文章稱石虎是淺山農夫的「好幫手」？',
            choices: ['因為牠白天會幫忙澆水', '因為牠會把果實搬進倉庫', '因為牠夜間會捕捉危害農作物的田鼠', '因為牠能預測下週颱風路徑'],
            correctIndex: 2,
            explanation: '第二句說明石虎「夜間幫忙捕捉田鼠」，能自然減少鼠害。',
          },
          {
            id: 'zh-read-g4-wl-p1-q3',
            skillTag: '文意推論',
            prompt: '保育團隊設置「生態廊道」主要是為了改善石虎面臨的哪一項威脅？',
            choices: ['冬天太冷沒有雪洞', '道路開發造成的路殺意外', '溪流太深不會游泳', '缺乏玩具可玩'],
            correctIndex: 1,
            explanation: '第三句提到道路開發易造成路殺，因此設置生態廊道讓石虎能安全通行。',
          },
        ],
      },
      {
        id: 'zh-read-g4-wl-p2',
        title: '長尾山娘：團結的台灣藍鵲',
        titleZhuyin: 'ㄔㄤˊ ㄨㄟˇ ㄕㄢ ㄋㄧㄤˊ ㄊㄨㄢˊ ㄐㄧㄝˊ ˙ㄉㄜ ㄊㄞˊ ㄨㄢ ㄌㄢˊ ㄑㄩㄝˋ',
        sentences: [
          '台灣藍鵲有著寶藍色羽毛、鮮紅嘴喙與優雅長尾，古時被暱稱為長尾山娘。',
          '牠們是台灣特有種鳥類，最特別的是具有「幫手制度」的育雛習慣。',
          '當鳥媽媽孵蛋育兒時，去年長大的哥哥姊姊會留巢幫忙警戒與餵食，展現溫暖的家族凝聚力。',
        ],
        sentencesZhuyin: [
          'ㄊㄞˊ ㄨㄢ ㄌㄢˊ ㄑㄩㄝˋ ㄧㄡˇ ˙ㄓㄜ ㄅㄠˇ ㄌㄢˊ ㄙㄜˋ ㄩˇ ㄇㄠˊ ㄒㄧㄢ ㄏㄨㄥˊ ㄗㄨㄟˇ ㄏㄨㄟˋ ㄩˇ ㄧㄡ ㄧㄚˇ ㄔㄤˊ ㄨㄟˇ ㄍㄨˇ ㄕˊ ㄅㄟˋ ㄋㄧˋ ㄔㄥ ㄨㄟˊ ㄔㄤˊ ㄨㄟˇ ㄕㄢ ㄋㄧㄤˊ',
          'ㄊㄚ ˙ㄇㄣ ㄕˋ ㄊㄞˊ ㄨㄢ ㄊㄜˋ ㄧㄡˇ ㄓㄨㄥˇ ㄋㄧㄠˇ ㄌㄟˋ ㄗㄨㄟˋ ㄊㄜˋ ㄅㄧㄝˊ ˙ㄉㄜ ㄕˋ ㄐㄩˋ ㄧㄡˇ ㄅㄤ ㄕㄡˇ ㄓˋ ㄉㄨˋ ˙ㄉㄜ ㄩˋ ㄔㄨˊ ㄒㄧˊ ㄍㄨㄢˋ',
          'ㄉㄤ ㄋㄧㄠˇ ㄇㄚ ˙ㄇㄚ ㄈㄨ ㄉㄢˋ ㄩˋ ㄦˊ ㄕˊ ㄑㄩˋ ㄋㄧㄢˊ ㄓㄤˇ ㄉㄚˋ ˙ㄉㄜ ㄍㄜ ˙ㄍㄜ ㄐㄧㄝˇ ˙ㄐㄧㄝ ㄏㄨㄟˋ ㄌㄧㄡˊ ㄔㄠˊ ㄅㄤ ㄇㄤˊ ㄐㄧㄥˇ ㄐㄧㄝˋ ㄩˇ ㄨㄟˋ ㄕˊ ㄓㄢˇ ㄒㄧㄢˋ ㄨㄣ ㄋㄨㄢˇ ˙ㄉㄜ ㄐㄧㄚ ㄗㄨˊ ㄋㄧㄥˊ ㄐㄩˋ ㄌㄧˋ',
        ],
        englishGist:
          'An informational passage on the endemic Taiwan Blue Magpie, its cobalt feathers and red beak, and its cooperative “helper system” where older siblings guard and feed chicks.',
        spotlightVocab: [
          { word: '特有種', zhuyin: 'ㄊㄜˋ ㄧㄡˇ ㄓㄨㄥˇ', hint: 'endemic species（全世界只有台灣自然棲息的物種）' },
          { word: '育雛', zhuyin: 'ㄩˋ ㄔㄨˊ', hint: 'raising chicks（照顧剛孵化的小鳥長大）' },
          { word: '警戒', zhuyin: 'ㄐㄧㄥˇ ㄐㄧㄝˋ', hint: 'stay on guard（仔細觀察周圍防範危險）' },
        ],
        questions: [
          {
            id: 'zh-read-g4-wl-p2-q1',
            skillTag: '語境理解',
            prompt: '文章提到台灣藍鵲的「幫手制度」是指什麼行為？',
            choices: ['請其他不同種類的鳥幫忙築巢', '去年長大的兄姊留巢幫忙警戒與餵食幼鳥', '把鳥巢蓋在圖書館屋頂', '冬天飛去南極找幫手'],
            correctIndex: 1,
            explanation: '第三句解釋了「幫手制度」：去年長大的哥哥姊姊會留巢幫忙警戒與餵食幼鳥。',
          },
          {
            id: 'zh-read-g4-wl-p2-q2',
            skillTag: '細節閱讀',
            prompt: '台灣藍鵲在早期因為優雅的長尾巴，曾被大家暱稱為什麼？',
            choices: ['黑面琵鷺', '高山精靈', '長尾山娘', '五色鳥'],
            correctIndex: 2,
            explanation: '第一句提到台灣藍鵲「古時被暱稱為長尾山娘」。',
          },
          {
            id: 'zh-read-g4-wl-p2-q3',
            skillTag: '文意推論',
            prompt: '這篇文章最主要想讓讀者認識台灣藍鵲的哪項特色？',
            choices: ['牠只住在海底珊瑚礁', '牠完全不會飛行只能奔跑', '牠每年都會搬到歐洲過冬', '牠是台灣特有種，且有團結互助的家族育雛文化'],
            correctIndex: 3,
            explanation: '全文從外觀、台灣特有種身分一路聚焦到令人感動的「幫手制度」家族凝聚力。',
          },
        ],
      },
    ],
  },

  // ── G4 (tier 3) Set 4: Rail Timetable & Museum Guide (Practical Reasoning) ──
  {
    id: 'zh-read-g4-rail-schedule',
    subjectId: 'chinese',
    tier: 3,
    title: '搭高鐵與台鐵環島去',
    shortTag: '時刻表推理',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    emblemCollectibleId: 'dragonboat-paddle-otter',
    passages: [
      {
        id: 'zh-read-g4-rs-p1',
        title: '台北到高雄的高鐵直達車',
        titleZhuyin: 'ㄊㄞˊ ㄅㄟˇ ㄉㄠˋ ㄍㄠ ㄒㄩㄥˊ ˙ㄉㄜ ㄍㄠ ㄊㄧㄝˇ ㄓˊ ㄉㄚˊ ㄔㄜ',
        sentences: [
          '上午八點半發車的直達列車只停板橋、台中與左營，九十分鐘就能抵達高雄。',
          '另一班八點四十分的站站停列車從台北到左營沿途停靠十一站，需要兩小時十五分才會到達。',
          '爸爸看準行程表後選擇直達車，車程足足省下四十五分鐘，讓我們悠閒抵達左營轉搭捷運去駁二看展。',
        ],
        sentencesZhuyin: [
          'ㄕㄤˋ ㄨˇ ㄅㄚ ㄉㄧㄢˇ ㄅㄢˋ ㄈㄚ ㄔㄜ ˙ㄉㄜ ㄓˊ ㄉㄚˊ ㄌㄧㄝˋ ㄔㄜ ㄓˇ ㄊㄧㄥˊ ㄅㄢˇ ㄑㄧㄠˊ ㄊㄞˊ ㄓㄨㄥ ㄩˇ ㄗㄨㄛˇ ㄧㄥˊ ㄐㄧㄡˇ ㄕˊ ㄈㄣ ㄓㄨㄥ ㄐㄧㄡˋ ㄋㄥˊ ㄉㄧˇ ㄉㄚˊ ㄍㄠ ㄒㄩㄥˊ',
          'ㄌㄧㄥˋ ㄧ ㄅㄢ ㄅㄚ ㄉㄧㄢˇ ㄙˋ ㄕˊ ㄈㄣ ˙ㄉㄜ ㄓㄢˋ ㄓㄢˋ ㄊㄧㄥˊ ㄌㄧㄝˋ ㄔㄜ ㄘㄨㄥˊ ㄊㄞˊ ㄅㄟˇ ㄉㄠˋ ㄗㄨㄛˇ ㄧㄥˊ ㄧㄢˊ ㄊㄨˊ ㄊㄧㄥˊ ㄎㄠˋ ㄕˊ ㄧ ㄓㄢˋ ㄒㄩ ㄧㄠˋ ㄌㄧㄤˇ ㄒㄧㄠˇ ㄕˊ ㄕˊ ㄨˇ ㄈㄣ ㄘㄞˊ ㄏㄨㄟˋ ㄉㄠˋ ㄉㄚˊ',
          'ㄅㄚˋ ˙ㄅㄚ ㄎㄢˋ ㄓㄨㄣˇ ㄒㄧㄥˊ ㄔㄥˊ ㄅㄧㄠˇ ㄏㄡˋ ㄒㄩㄢˇ ㄗㄜˊ ㄓˊ ㄉㄚˊ ㄔㄜ ㄔㄜ ㄔㄥˊ ㄗㄨˊ ㄗㄨˊ ㄕㄥˇ ㄒㄧㄚˋ ㄙˋ ㄕˊ ㄨˇ ㄈㄣ ㄓㄨㄥ ㄖㄤˋ ㄨㄛˇ ˙ㄇㄣ ㄧㄡ ㄒㄧㄢˊ ㄉㄧˇ ㄉㄚˊ ㄗㄨㄛˇ ㄧㄥˊ ㄓㄨㄢˇ ㄉㄚ ㄐㄧㄝˊ ㄩㄣˋ ㄑㄩˋ ㄅㄛˊ ㄦˋ ㄎㄢˋ ㄓㄢˇ',
        ],
        englishGist:
          'Comparing an express Taiwan High Speed Rail train (90 min) with an all-stops train (2h 15m) from Taipei to Zuoying to reach Pier-2 Art Center on time.',
        spotlightVocab: [
          { word: '直達', zhuyin: 'ㄓˊ ㄉㄚˊ', hint: 'express / direct（中間少停站、快速到達）' },
          { word: '沿途', zhuyin: 'ㄧㄢˊ ㄊㄨˊ', hint: 'along the route（路線經過的地方）' },
          { word: '轉搭', zhuyin: 'ㄓㄨㄢˇ ㄉㄚ', hint: 'transfer to another ride（換搭另一種交通工具）' },
        ],
        questions: [
          {
            id: 'zh-read-g4-rs-p1-q1',
            skillTag: '文意推論',
            prompt: '上午八點半發車、車程九十分鐘的高鐵直達車，幾點會抵達高雄左營？',
            choices: ['上午十點整', '上午九點半', '上午十點半', '上午十一點'],
            correctIndex: 0,
            explanation: '八點三十分加上九十分鐘（一小時三十分），剛好是上午十點整抵達。',
          },
          {
            id: 'zh-read-g4-rs-p1-q2',
            skillTag: '文意推論',
            prompt: '直達車比站站停列車快了多少時間？',
            choices: ['十五分鐘', '三十分鐘', '四十五分鐘', '兩小時'],
            correctIndex: 2,
            explanation: '直達車需 90 分鐘，站站停需 2 小時 15 分（135 分鐘），兩者相差 135 − 90 = 45 分鐘。',
          },
          {
            id: 'zh-read-g4-rs-p1-q3',
            skillTag: '細節閱讀',
            prompt: '他們抵達左營站後，接著要轉搭什麼交通工具去駁二看展？',
            choices: ['渡輪', '纜車', '腳踏車', '高雄捷運'],
            correctIndex: 3,
            explanation: '第三句寫道「抵達左營轉搭捷運去駁二看展」。',
          },
        ],
      },
      {
        id: 'zh-read-g4-rs-p2',
        title: '台鐵南迴線看太平洋',
        titleZhuyin: 'ㄊㄞˊ ㄊㄧㄝˇ ㄋㄢˊ ㄏㄨㄟˊ ㄒㄧㄢˋ ㄎㄢˋ ㄊㄞˋ ㄆㄧㄥˊ ㄧㄤˊ',
        sentences: [
          '從屏東枋寮往台東的南迴鐵路穿越中央山脈，出隧道後右側就是蔚藍的太平洋。',
          '想拍下海天一線的風景，訂票時記得挑選靠海的右側座位，才不會錯過窗外奇景。',
          '列車經過多良車站附近時，紅色欄杆配上海浪與藍天，全車旅客都忍不住驚呼連連。',
        ],
        sentencesZhuyin: [
          'ㄘㄨㄥˊ ㄆㄧㄥˊ ㄉㄨㄥ ㄈㄤ ㄌㄧㄠˊ ㄨㄤˇ ㄊㄞˊ ㄉㄨㄥ ˙ㄉㄜ ㄋㄢˊ ㄏㄨㄟˊ ㄊㄧㄝˇ ㄌㄨˋ ㄔㄨㄢ ㄩㄝˋ ㄓㄨㄥ ㄧㄤ ㄕㄢ ㄇㄞˋ ㄔㄨ ㄙㄨㄟˋ ㄉㄠˋ ㄏㄡˋ ㄧㄡˋ ㄘㄜˋ ㄐㄧㄡˋ ㄕˋ ㄨㄟˋ ㄌㄢˊ ˙ㄉㄜ ㄊㄞˋ ㄆㄧㄥˊ ㄧㄤˊ',
          'ㄒㄧㄤˇ ㄆㄞ ㄒㄧㄚˋ ㄏㄞˇ ㄊㄧㄢ ㄧ ㄒㄧㄢˋ ˙ㄉㄜ ㄈㄥ ㄐㄧㄥˇ ㄉㄧㄥˋ ㄆㄧㄠˋ ㄕˊ ㄐㄧˋ ˙ㄉㄜ ㄊㄧㄠ ㄒㄩㄢˇ ㄎㄠˋ ㄏㄞˇ ˙ㄉㄜ ㄧㄡˋ ㄘㄜˋ ㄗㄨㄛˋ ㄨㄟˋ ㄘㄞˊ ㄅㄨˋ ㄏㄨㄟˋ ㄘㄨㄛˋ ㄍㄨㄛˋ ㄔㄨㄤ ㄨㄞˋ ㄑㄧˊ ㄐㄧㄥˇ',
          'ㄌㄧㄝˋ ㄔㄜ ㄐㄧㄥ ㄍㄨㄛˋ ㄉㄨㄛ ㄌㄧㄤˊ ㄔㄜ ㄓㄢˋ ㄈㄨˋ ㄐㄧㄣˋ ㄕˊ ㄏㄨㄥˊ ㄙㄜˋ ㄌㄢˊ ㄍㄢ ㄆㄟˋ ㄕㄤˋ ㄏㄞˇ ㄌㄤˋ ㄩˇ ㄌㄢˊ ㄊㄧㄢ ㄑㄩㄢˊ ㄔㄜ ㄌㄩˇ ㄎㄜˋ ㄉㄡ ㄖㄣˇ ㄅㄨˋ ㄓㄨˋ ㄐㄧㄥ ㄏㄨ ㄌㄧㄢˊ ㄌㄧㄢˊ',
        ],
        englishGist:
          'Riding the TRA South-Link Line from Fangliao to Taitung: choosing right-side seats for Pacific Ocean views past Duoliang Station’s famous red railings.',
        spotlightVocab: [
          { word: '穿越', zhuyin: 'ㄔㄨㄢ ㄩㄝˋ', hint: 'pass through（從中間穿過去）' },
          { word: '蔚藍', zhuyin: 'ㄨㄟˋ ㄌㄢˊ', hint: 'deep azure blue（像晴朗天空和大海般深藍）' },
          { word: '驚呼', zhuyin: 'ㄐㄧㄥ ㄏㄨ', hint: 'exclaim in amazement（因為驚喜而忍不住叫出聲）' },
        ],
        questions: [
          {
            id: 'zh-read-g4-rs-p2-q1',
            skillTag: '細節閱讀',
            prompt: '從屏東枋寮搭南迴鐵路前往台東，想看太平洋海景要選哪一側的座位？',
            choices: ['列車右側座位', '列車左側座位', '車廂正中央沒有窗戶處', '只能站在行李架旁'],
            correctIndex: 0,
            explanation: '第二句提醒由枋寮往台東「記得挑選靠海的右側座位」。',
          },
          {
            id: 'zh-read-g4-rs-p2-q2',
            skillTag: '細節閱讀',
            prompt: '南迴鐵路從西部屏東通往東部台東的途中，必須穿越哪一座山脈？',
            choices: ['大屯火山群', '海岸山脈', '中央山脈', '玉山主峰頂端'],
            correctIndex: 2,
            explanation: '第一句指出南迴鐵路「穿越中央山脈，出隧道後右側就是蔚藍的太平洋」。',
          },
          {
            id: 'zh-read-g4-rs-p2-q3',
            skillTag: '細節閱讀',
            prompt: '列車經過哪一處知名景點附近時，紅色欄杆與海浪讓全車旅客驚呼？',
            choices: ['台北車站', '多良車站', '彰化扇形車庫', '阿里山車站'],
            correctIndex: 1,
            explanation: '第三句描寫「列車經過多良車站附近時，紅色欄杆配上海浪與藍天」。',
          },
        ],
      },
    ],
  },
];
