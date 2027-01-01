import type { ReadingQuestSet } from '../../core/readingTypes';

/**
 * Grade 6 (小六・衝刺國一) Traditional Chinese Tap-to-Read Quests — 4 sets (8 passages / 24 questions).
 * Features playful classical-to-modern bridges (王戎辨苦李, 楊氏之子, 客至, 過故人莊, 空城計, 赤壁智謀),
 * argumentative literacy, and self-reflection essays.
 * Every sentence carries exact 1-to-1 Taiwan MOE `sentencesZhuyin`.
 * Split into leaf chunk `subject-chinese-grade6`.
 */
export const GRADE6_CHINESE_READING_QUESTS: ReadingQuestSet[] = [
  // ═══════════ 1. 趣味文言小智囊（《世說新語》改編） ═══════════
  {
    id: 'zh-read-g6-classical-wits',
    subjectId: 'chinese',
    tier: 5,
    title: '趣味文言小智囊',
    shortTag: '小六文言',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    emblemCollectibleId: 'critter-moon-owl',
    passages: [
      {
        id: 'zh-read-g6-wits-p1',
        title: '王戎不摘道旁李',
        titleZhuyin: 'ㄨㄤˊ ㄖㄨㄥˊ ㄅㄨˋ ㄓㄞ ㄉㄠˋ ㄆㄤˊ ㄌㄧˇ',
        sentences: [
          '七歲的王戎和夥伴出遊，看見路邊李樹結滿沉甸甸的果子。',
          '大家紛紛爭先爬樹搶摘，唯有王戎站在樹下冷靜觀察不動。',
          '古文寫「樹在道邊而多子，此必苦李」，他說大路旁還滿樹果實一定是苦李！',
          '夥伴咬下一口立刻皺眉吐出來，原來細心推論勝過盲目跟風。',
        ],
        sentencesZhuyin: [
          'ㄑㄧ ㄙㄨㄟˋ ˙ㄉㄜ ㄨㄤˊ ㄖㄨㄥˊ ㄏㄢˋ ㄏㄨㄛˇ ㄅㄢˋ ㄔㄨ ㄧㄡˊ ㄎㄢˋ ㄐㄧㄢˋ ㄌㄨˋ ㄅㄧㄢ ㄌㄧˇ ㄕㄨˋ ㄐㄧㄝ ㄇㄢˇ ㄔㄣˊ ㄉㄧㄢˋ ㄉㄧㄢˋ ˙ㄉㄜ ㄍㄨㄛˇ ˙ㄗ',
          'ㄉㄚˋ ㄐㄧㄚ ㄈㄣ ㄈㄣ ㄓㄥ ㄒㄧㄢ ㄆㄚˊ ㄕㄨˋ ㄑㄧㄤˇ ㄓㄞ ㄨㄟˊ ㄧㄡˇ ㄨㄤˊ ㄖㄨㄥˊ ㄓㄢˋ ㄗㄞˋ ㄕㄨˋ ㄒㄧㄚˋ ㄌㄥˇ ㄐㄧㄥˋ ㄍㄨㄢ ㄔㄚˊ ㄅㄨˋ ㄉㄨㄥˋ',
          'ㄍㄨˇ ㄨㄣˊ ㄒㄧㄝˇ ㄕㄨˋ ㄗㄞˋ ㄉㄠˋ ㄅㄧㄢ ㄦˊ ㄉㄨㄛ ㄗˇ ㄘˇ ㄅㄧˋ ㄎㄨˇ ㄌㄧˇ ㄊㄚ ㄕㄨㄛ ㄉㄚˋ ㄌㄨˋ ㄆㄤˊ ㄏㄞˊ ㄇㄢˇ ㄕㄨˋ ㄍㄨㄛˇ ㄕˊ ㄧ ㄉㄧㄥˋ ㄕˋ ㄎㄨˇ ㄌㄧˇ',
          'ㄏㄨㄛˇ ㄅㄢˋ ㄧㄠˇ ㄒㄧㄚˋ ㄧ ㄎㄡˇ ㄌㄧˋ ㄎㄜˋ ㄓㄡˋ ㄇㄟˊ ㄊㄨˇ ㄔㄨ ㄌㄞˊ ㄩㄢˊ ㄌㄞˊ ㄒㄧˋ ㄒㄧㄣ ㄊㄨㄟ ㄌㄨㄣˋ ㄕㄥˋ ㄍㄨㄛˋ ㄇㄤˊ ㄇㄨˋ ㄍㄣ ㄈㄥ',
        ],
        englishGist:
          'Seven-year-old Wang Rong notices a roadside plum tree still loaded with fruit while his friends rush to pick them. He deduces they must be bitter—otherwise passersby would have picked them already!',
        spotlightVocab: [
          {
            word: '唯有',
            zhuyin: 'ㄨㄟˊ ㄧㄡˇ',
            hint: 'only（只有；古文裡常見的「唯」）',
          },
          {
            word: '推論',
            zhuyin: 'ㄊㄨㄟ ㄌㄨㄣˋ',
            hint: 'logical deduction（根據線索一步步思考得出答案）',
          },
          {
            word: '盲目跟風',
            zhuyin: 'ㄇㄤˊ ㄇㄨˋ ㄍㄣ ㄈㄥ',
            hint: 'blindly follow the crowd（不經思考就跟著大家一起做）',
          },
        ],
        questions: [
          {
            id: 'zh-read-g6-wits-p1-q1',
            skillTag: '語境理解',
            prompt: '文言原句「樹在道邊而多子，此必苦李」中的「多子」指的是什麼？',
            choices: ['樹下聚著許多小朋友', '樹上結滿許多果實', '李樹長滿茂密葉子', '路邊散落許多石子'],
            correctIndex: 1,
            explanation: '古文中的「子」常指植物的果實，「多子」就是樹上結滿許多李子。',
          },
          {
            id: 'zh-read-g6-wits-p1-q2',
            skillTag: '文意推論',
            prompt: '王戎沒有先咬一口，卻憑什麼斷定路邊的李子一定是苦的？',
            choices: [
              '路邊陽光被大樹遮住，果實看起來尚未熟透',
              '長在人來人往的大路旁還滿樹果實，香甜的話早被摘光',
              '他聽見樹上麻雀叫個不停，推測果樹藏有蛀蟲',
              '他平常就不愛吃李子，只想留在樹蔭下乘涼',
            ],
            correctIndex: 1,
            explanation: '大路旁行人眾多，滿樹果實卻無人採摘，合理推論就是果實太苦不好吃。',
          },
          {
            id: 'zh-read-g6-wits-p1-q3',
            skillTag: '文意推論',
            prompt: '這則《世說新語》的小故事最想帶給我們什麼啟發？',
            choices: [
              '出門郊遊看到不認識的果樹，絕對不可走近觀看',
              '面對眾人一窩蜂舉動時要冷靜觀察、細心推論，別盲目跟風',
              '想摘到最甜的水果，平常就要勤練爬樹搶在最前面',
              '年紀小的孩子生活經驗有限，凡事應該全聽大人指示',
            ],
            correctIndex: 1,
            explanation: '故事讚揚七歲王戎不盲從、善觀察與邏輯推理的思考習慣。',
          },
        ],
      },
      {
        id: 'zh-read-g6-wits-p2',
        title: '楊氏之子的機智妙答',
        titleZhuyin: 'ㄧㄤˊ ㄕˋ ㄓ ㄗˇ ˙ㄉㄜ ㄐㄧ ㄓˋ ㄇㄧㄠˋ ㄉㄚˊ',
        sentences: [
          '梁國有位九歲的姓楊小男孩非常聰明，有天姓孔的客人來拜訪爸爸。',
          '爸爸剛好不在家，男孩端出新鮮楊梅招待，態度從容又有禮貌。',
          '孔先生指著楊梅開玩笑說：「這楊梅和你同姓，算是你們家的水果吧！」',
          '男孩笑答古文「未聞孔雀是夫子家禽」，意思是沒聽過孔雀是您府上的鳥！',
        ],
        sentencesZhuyin: [
          'ㄌㄧㄤˊ ㄍㄨㄛˊ ㄧㄡˇ ㄨㄟˋ ㄐㄧㄡˇ ㄙㄨㄟˋ ˙ㄉㄜ ㄒㄧㄥˋ ㄧㄤˊ ㄒㄧㄠˇ ㄋㄢˊ ㄏㄞˊ ㄈㄟ ㄔㄤˊ ㄘㄨㄥ ˙ㄇㄧㄥ ㄧㄡˇ ㄊㄧㄢ ㄒㄧㄥˋ ㄎㄨㄥˇ ˙ㄉㄜ ㄎㄜˋ ㄖㄣˊ ㄌㄞˊ ㄅㄞˋ ㄈㄤˇ ㄅㄚˋ ˙ㄅㄚ',
          'ㄅㄚˋ ˙ㄅㄚ ㄍㄤ ㄏㄠˇ ㄅㄨˋ ㄗㄞˋ ㄐㄧㄚ ㄋㄢˊ ㄏㄞˊ ㄉㄨㄢ ㄔㄨ ㄒㄧㄣ ㄒㄧㄢ ㄧㄤˊ ㄇㄟˊ ㄓㄠ ㄉㄞˋ ㄊㄞˋ ㄉㄨˋ ㄘㄨㄥ ㄖㄨㄥˊ ㄧㄡˋ ㄧㄡˇ ㄌㄧˇ ㄇㄠˋ',
          'ㄎㄨㄥˇ ㄒㄧㄢ ㄕㄥ ㄓˇ ˙ㄓㄜ ㄧㄤˊ ㄇㄟˊ ㄎㄞ ㄨㄢˊ ㄒㄧㄠˋ ㄕㄨㄛ ㄓㄜˋ ㄧㄤˊ ㄇㄟˊ ㄏㄢˋ ㄋㄧˇ ㄊㄨㄥˊ ㄒㄧㄥˋ ㄙㄨㄢˋ ㄕˋ ㄋㄧˇ ˙ㄇㄣ ㄐㄧㄚ ˙ㄉㄜ ㄕㄨㄟˇ ㄍㄨㄛˇ ˙ㄅㄚ',
          'ㄋㄢˊ ㄏㄞˊ ㄒㄧㄠˋ ㄉㄚˊ ㄍㄨˇ ㄨㄣˊ ㄨㄟˋ ㄨㄣˊ ㄎㄨㄥˇ ㄑㄩㄝˋ ㄕˋ ㄈㄨ ㄗˇ ㄐㄧㄚ ㄑㄧㄣˊ ㄧˋ ˙ㄙ ㄕˋ ㄇㄟˊ ㄊㄧㄥ ㄍㄨㄛˋ ㄎㄨㄥˇ ㄑㄩㄝˋ ㄕˋ ㄋㄧㄣˊ ㄈㄨˇ ㄕㄤˋ ˙ㄉㄜ ㄋㄧㄠˇ',
        ],
        englishGist:
          'When a guest surnamed Kong playfully jokes that bayberries (Yang-mei) belong to nine-year-old Yang’s family because of the shared surname, the boy politely and wittily replies that he has never heard of peacocks (Kong-que) being Mr. Kong’s family bird!',
        spotlightVocab: [
          {
            word: '從容',
            zhuyin: 'ㄘㄨㄥ ㄖㄨㄥˊ',
            hint: 'calm and poised（不慌不忙、舉止大方）',
          },
          {
            word: '府上',
            zhuyin: 'ㄈㄨˇ ㄕㄤˋ',
            hint: 'your esteemed family/home（對別人家庭的敬稱）',
          },
        ],
        questions: [
          {
            id: 'zh-read-g6-wits-p2-q1',
            skillTag: '細節閱讀',
            prompt: '孔先生開玩笑說「楊梅是你們家的水果」，是因為什麼巧合？',
            choices: [
              '楊家後院世代種植大片楊梅果園',
              '「楊梅」的「楊」剛好與男孩同姓',
              '那盤楊梅是男孩早上剛去市集買的',
              '孔先生平時特別愛吃楊梅想誇讚主人',
            ],
            correctIndex: 1,
            explanation: '孔先生借「楊」姓與「楊梅」同字開了個語言玩笑。',
          },
          {
            id: 'zh-read-g6-wits-p2-q2',
            skillTag: '語境理解',
            prompt: '男孩回說「沒聽過孔雀是您府上的鳥呀」，厲害在哪裡？',
            choices: [
              '立刻板起臉反駁長輩，把開玩笑的客人請出家門',
              '順著對方邏輯同樣借「孔」姓幽默回敬，機智又不失禮貌',
              '裝作沒聽懂對方的雙關語，轉開話題聊院子裡的鳥',
              '背誦一段古代鳥類百科，向客人炫耀自己讀書很多',
            ],
            correctIndex: 1,
            explanation: '原句「未聞孔雀是夫子家禽」以「未聞（沒聽過）」委婉反擊，展現極高的語言幽默與禮節。',
          },
          {
            id: 'zh-read-g6-wits-p2-q3',
            skillTag: '語境理解',
            prompt: '文言原句中男孩尊稱孔先生為「夫子」，白話則稱「您府上」，表現出男孩什麼特質？',
            choices: [
              '因爸爸不在家而膽怯緊張',
              '懂得長幼禮節且不卑不亢',
              '喜歡賣弄生難的古文字彙',
              '急著敷衍客人想回房看書',
            ],
            correctIndex: 1,
            explanation: '既不因年紀小而怯場，也沒忘記對長輩使用敬稱，這正是「不卑不亢」的風度。',
          },
        ],
      },
    ],
  },

  // ═══════════ 2. 古詩裡的溫暖友情（《客至》＋《過故人莊》） ═══════════
  {
    id: 'zh-read-g6-poetry-friendship',
    subjectId: 'chinese',
    tier: 5,
    title: '古詩裡的溫暖友情',
    shortTag: '小六古詩',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'sweet-matcha-mochi',
    passages: [
      {
        id: 'zh-read-g6-poem-p1',
        title: '杜甫草堂迎老友《客至》',
        titleZhuyin: 'ㄉㄨˋ ㄈㄨˇ ㄘㄠˇ ㄊㄤˊ ㄧㄥˊ ㄌㄠˇ ㄧㄡˇ ㄎㄜˋ ㄓˋ',
        sentences: [
          '春水環繞著杜甫的草堂，平常只有成群水鷗天天飛來作伴。',
          '這天老友忽然遠道來訪，杜甫開心吟出「花徑不曾緣客掃，蓬門今始為君開」，親手掃徑迎客。',
          '因草堂離市集很遠，他謙稱「盤飧市遠無兼味」，只備簡單家常菜與自釀米酒。',
          '尾聯「肯與鄰翁相對飲，隔籬呼取盡餘杯」寫出喊鄰居共飲的暖意，是七言律詩名作。',
        ],
        sentencesZhuyin: [
          'ㄔㄨㄣ ㄕㄨㄟˇ ㄏㄨㄢˊ ㄖㄠˋ ˙ㄓㄜ ㄉㄨˋ ㄈㄨˇ ˙ㄉㄜ ㄘㄠˇ ㄊㄤˊ ㄆㄧㄥˊ ㄔㄤˊ ㄓˇ ㄧㄡˇ ㄔㄥˊ ㄑㄩㄣˊ ㄕㄨㄟˇ ㄡ ㄊㄧㄢ ㄊㄧㄢ ㄈㄟ ㄌㄞˊ ㄗㄨㄛˋ ㄅㄢˋ',
          'ㄓㄜˋ ㄊㄧㄢ ㄌㄠˇ ㄧㄡˇ ㄏㄨ ㄖㄢˊ ㄩㄢˇ ㄉㄠˋ ㄌㄞˊ ㄈㄤˇ ㄉㄨˋ ㄈㄨˇ ㄎㄞ ㄒㄧㄣ ㄧㄣˊ ㄔㄨ ㄏㄨㄚ ㄐㄧㄥˋ ㄅㄨˋ ㄘㄥˊ ㄩㄢˊ ㄎㄜˋ ㄙㄠˇ ㄆㄥˊ ㄇㄣˊ ㄐㄧㄣ ㄕˇ ㄨㄟˋ ㄐㄩㄣ ㄎㄞ ㄑㄧㄣ ㄕㄡˇ ㄙㄠˇ ㄐㄧㄥˋ ㄧㄥˊ ㄎㄜˋ',
          'ㄧㄣ ㄘㄠˇ ㄊㄤˊ ㄌㄧˊ ㄕˋ ㄐㄧˊ ㄏㄣˇ ㄩㄢˇ ㄊㄚ ㄑㄧㄢ ㄔㄥ ㄆㄢˊ ㄙㄨㄣ ㄕˋ ㄩㄢˇ ㄨˊ ㄐㄧㄢ ㄨㄟˋ ㄓˇ ㄅㄟˋ ㄐㄧㄢˇ ㄉㄢ ㄐㄧㄚ ㄔㄤˊ ㄘㄞˋ ㄩˇ ㄗˋ ㄋㄧㄤˋ ㄇㄧˇ ㄐㄧㄡˇ',
          'ㄨㄟˇ ㄌㄧㄢˊ ㄎㄣˇ ㄩˇ ㄌㄧㄣˊ ㄨㄥ ㄒㄧㄤ ㄉㄨㄟˋ ㄧㄣˇ ㄍㄜˊ ㄌㄧˊ ㄏㄨ ㄑㄩˇ ㄐㄧㄣˋ ㄩˊ ㄅㄟ ㄒㄧㄝˇ ㄔㄨ ㄏㄢˇ ㄌㄧㄣˊ ㄐㄩ ㄍㄨㄥˋ ㄧㄣˇ ˙ㄉㄜ ㄋㄨㄢˇ ㄧˋ ㄕˋ ㄑㄧ ㄧㄢˊ ㄌㄩˋ ㄕ ㄇㄧㄥˊ ㄗㄨㄛˋ',
        ],
        englishGist:
          'When an old friend unexpectedly visits Du Fu’s quiet thatched cottage by the spring river, Du Fu joyfully sweeps the flower path, shares simple home cooking, and even invites his elderly neighbor over the fence to toast together.',
        spotlightVocab: [
          {
            word: '花徑',
            zhuyin: 'ㄏㄨㄚ ㄐㄧㄥˋ',
            hint: 'flower-lined garden path（兩旁開滿花的小路）',
          },
          {
            word: '清貧',
            zhuyin: 'ㄑㄧㄥ ㄆㄧㄣˊ',
            hint: 'simple and modest living（生活簡樸不富裕，但心靈富足）',
          },
        ],
        questions: [
          {
            id: 'zh-read-g6-poem-p1-q1',
            skillTag: '語境理解',
            prompt: '名句「花徑不曾緣客掃，蓬門今始為君開」表現出杜甫對來客什麼心情？',
            choices: [
              '嫌老友沒有事先寄信約時間，登門打擾清靜',
              '平日少客卻特地掃徑開門，展現驚喜與珍視',
              '抱怨春天落花掉滿庭院小路，每天掃地很累',
              '客氣提醒老友下次拜訪之前，務必先派人通報',
            ],
            correctIndex: 1,
            explanation: '平常少有訪客，今天卻特地「為君」清掃花徑、敞開柴門，足見杜甫待友之真誠喜悅。',
          },
          {
            id: 'zh-read-g6-poem-p1-q2',
            skillTag: '細節閱讀',
            prompt: '杜甫為什麼謙稱桌上菜色簡單（「盤飧市遠無兼味」）？',
            choices: [
              '草堂位置清幽離市集很遠，食材取得不易',
              '杜甫出門買菜忘記帶足銀兩，只好空手返家',
              '老友叮嚀自己正在清淡養生，只能吃素菜',
              '當天突然下起暴風雪，街頭攤販提早收攤',
            ],
            correctIndex: 0,
            explanation: '草堂位置清幽、離市集遠，所以菜色雖不奢華，卻處處是主人的真心款待。',
          },
          {
            id: 'zh-read-g6-poem-p1-q3',
            skillTag: '文意推論',
            prompt: '詩末寫「肯與鄰翁相對飲，隔籬呼取盡餘杯」，讓整首詩增添了什麼氣氛？',
            choices: [
              '暗藏玄機、緊張神祕的懸疑氣氛',
              '物是人非、孤單落寞的懷舊失落',
              '隨興招呼老鄰居共飲的溫馨人情味',
              '講究繁文縟節的嚴肅宮廷宴會禮儀',
            ],
            correctIndex: 2,
            explanation: '隨興喊來隔壁老鄰居一起共飲，把真摯無拘束的鄉里人情味寫得淋漓盡致。',
          },
        ],
      },
      {
        id: 'zh-read-g6-poem-p2',
        title: '孟浩然的田園約定《過故人莊》',
        titleZhuyin: 'ㄇㄥˋ ㄏㄠˋ ㄖㄢˊ ˙ㄉㄜ ㄊㄧㄢˊ ㄩㄢˊ ㄩㄝ ㄉㄧㄥˋ ㄍㄨㄛˋ ㄍㄨˋ ㄖㄣˊ ㄓㄨㄤ',
        sentences: [
          '老朋友準備好豐盛的農家雞肉與小米飯，誠懇邀請孟浩然到鄉間作客。',
          '詩中名句「綠樹村邊合，青山郭外斜」先寫村外翠綠樹林環抱，再遠望城外青色山峰。',
          '推開窗戶面對寬敞打穀場，兩人邊品嘗家常飯菜、邊閒聊今年收成。',
          '告別時這首五言律詩約定「待到重陽日，還來就菊花」，相約九月初九再訪賞菊！',
        ],
        sentencesZhuyin: [
          'ㄌㄠˇ ㄆㄥˊ ˙ㄧㄡ ㄓㄨㄣˇ ㄅㄟˋ ㄏㄠˇ ㄈㄥ ㄕㄥˋ ˙ㄉㄜ ㄋㄨㄥˊ ㄐㄧㄚ ㄐㄧ ㄖㄡˋ ㄩˇ ㄒㄧㄠˇ ㄇㄧˇ ㄈㄢˋ ㄔㄥˊ ㄎㄣˇ ㄧㄠ ㄑㄧㄥˇ ㄇㄥˋ ㄏㄠˋ ㄖㄢˊ ㄉㄠˋ ㄒㄧㄤ ㄐㄧㄢ ㄗㄨㄛˋ ㄎㄜˋ',
          'ㄕ ㄓㄨㄥ ㄇㄧㄥˊ ㄐㄩˋ ㄌㄩˋ ㄕㄨˋ ㄘㄨㄣ ㄅㄧㄢ ㄏㄜˊ ㄑㄧㄥ ㄕㄢ ㄍㄨㄛ ㄨㄞˋ ㄒㄧㄝˊ ㄒㄧㄢ ㄒㄧㄝˇ ㄘㄨㄣ ㄨㄞˋ ㄘㄨㄟˋ ㄌㄩˋ ㄕㄨˋ ㄌㄧㄣˊ ㄏㄨㄢˊ ㄅㄠˋ ㄗㄞˋ ㄩㄢˇ ㄨㄤˋ ㄔㄥˊ ㄨㄞˋ ㄑㄧㄥ ㄙㄜˋ ㄕㄢ ㄈㄥ',
          'ㄊㄨㄟ ㄎㄞ ㄔㄨㄤ ㄏㄨˋ ㄇㄧㄢˋ ㄉㄨㄟˋ ㄎㄨㄢ ㄔㄤˇ ㄉㄚˇ ㄍㄨˇ ㄔㄤˊ ㄌㄧㄤˇ ㄖㄣˊ ㄅㄧㄢ ㄆㄧㄣˇ ㄔㄤˊ ㄐㄧㄚ ㄔㄤˊ ㄈㄢˋ ㄘㄞˋ ㄅㄧㄢ ㄒㄧㄢˊ ㄌㄧㄠˊ ㄐㄧㄣ ㄋㄧㄢˊ ㄕㄡ ㄔㄥˊ',
          'ㄍㄠˋ ㄅㄧㄝˊ ㄕˊ ㄓㄜˋ ㄕㄡˇ ㄨˇ ㄧㄢˊ ㄌㄩˋ ㄕ ㄩㄝ ㄉㄧㄥˋ ㄉㄞˋ ㄉㄠˋ ㄔㄨㄥˊ ㄧㄤˊ ㄖˋ ㄏㄞˊ ㄌㄞˊ ㄐㄧㄡˋ ㄐㄩˊ ㄏㄨㄚ ㄒㄧㄤ ㄩㄝ ㄐㄧㄡˇ ㄩㄝˋ ㄔㄨ ㄐㄧㄡˇ ㄗㄞˋ ㄈㄤˇ ㄕㄤˇ ㄐㄩˊ',
        ],
        englishGist:
          'Invited to a friend’s peaceful countryside home framed by green trees and blue hills, poet Meng Haoran enjoys simple farm dishes and lively conversation, promising to return on Double Ninth Festival to admire the blooming chrysanthemums.',
        spotlightVocab: [
          {
            word: '故人',
            zhuyin: 'ㄍㄨˋ ㄖㄣˊ',
            hint: 'old friend（相識很久的老朋友）',
          },
          {
            word: '矗立',
            zhuyin: 'ㄔㄨˋ ㄌㄧˋ',
            hint: 'stand tall and stately（高聳直立地站著）',
          },
        ],
        questions: [
          {
            id: 'zh-read-g6-poem-p2-q1',
            skillTag: '語境理解',
            prompt: '名句「綠樹村邊合，青山郭外斜」運用了哪一種寫景視角？',
            choices: [
              '由近景村邊綠樹推移到遠景城外青山的空間層次',
              '依四季順序從嚴冬雪景一直寫到仲夏農忙景色',
              '聚焦屋內餐桌擺設與窗邊農具的細部特寫視角',
              '從高空鳥瞰夜間暴風雨席捲村落的動態畫面',
            ],
            correctIndex: 0,
            explanation: '先寫村莊旁環抱的綠樹（近景），再拉遠到城外斜立的青山（遠景），層次分明如畫。',
          },
          {
            id: 'zh-read-g6-poem-p2-q2',
            skillTag: '細節閱讀',
            prompt: '孟浩然約定「待到重陽日，還來就菊花」，重陽節是在農曆哪一天？',
            choices: ['五月初五', '八月十五', '九月初九', '正月十五'],
            correctIndex: 2,
            explanation: '農曆九月初九是重陽節，傳統習俗有登高、賞菊與敬老。',
          },
          {
            id: 'zh-read-g6-poem-p2-q3',
            skillTag: '文意推論',
            prompt: '比較杜甫《客至》與孟浩然《過故人莊》，兩首唐詩的共同點是什麼？',
            choices: [
              '都描寫邊疆軍旅生活與沙場征戰氣勢',
              '都以質樸家常待客襯托真摯溫暖的友情',
              '都感嘆鄉村交通偏遠並勸友搬回京城',
              '都以寒冬大雪紛飛的圍爐夜晚為背景',
            ],
            correctIndex: 1,
            explanation: '兩首五言／七言律詩都沒有浮華排場，卻處處洋溢真誠溫暖的知己之情。',
          },
        ],
      },
    ],
  },

  // ═══════════ 3. 三國智謀故事選（《空城計》＋《赤壁借風》） ═══════════
  {
    id: 'zh-read-g6-three-kingdoms',
    subjectId: 'chinese',
    tier: 5,
    title: '三國智謀故事選',
    shortTag: '古典名著',
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
    emblemCollectibleId: 'dino-volcanic-rex',
    passages: [
      {
        id: 'zh-read-g6-tk-p1',
        title: '琴聲退大軍《空城計》',
        titleZhuyin: 'ㄑㄧㄣˊ ㄕㄥ ㄊㄨㄟˋ ㄉㄚˋ ㄐㄩㄣ ㄎㄨㄥ ㄔㄥˊ ㄐㄧˋ',
        sentences: [
          '司馬懿率領十五萬大軍直逼西城，城裡卻只剩不到兩千五百名老弱士兵。',
          '眾官慌得不知所措，諸葛亮卻下令大開四面城門，派幾名士兵慢條斯理掃地。',
          '他自己換上道袍登上城樓，面對千軍萬馬焚香撫琴，琴音竟絲毫不亂。',
          '多疑的司馬懿認定城裡必有重兵埋伏，立刻下令撤軍，西城奇蹟化險為夷。',
        ],
        sentencesZhuyin: [
          'ㄙ ㄇㄚˇ ㄧˋ ㄕㄨㄞˋ ㄌㄧㄥˇ ㄕˊ ㄨˇ ㄨㄢˋ ㄉㄚˋ ㄐㄩㄣ ㄓˊ ㄅㄧ ㄒㄧ ㄔㄥˊ ㄔㄥˊ ㄌㄧˇ ㄑㄩㄝˋ ㄓˇ ㄕㄥˋ ㄅㄨˋ ㄉㄠˋ ㄌㄧㄤˇ ㄑㄧㄢ ㄨˇ ㄅㄞˇ ㄇㄧㄥˊ ㄌㄠˇ ㄖㄨㄛˋ ㄕˋ ㄅㄧㄥ',
          'ㄓㄨㄥˋ ㄍㄨㄢ ㄏㄨㄤ ˙ㄉㄜ ㄅㄨˋ ㄓ ㄙㄨㄛˇ ㄘㄨㄛˋ ㄓㄨ ㄍㄜˇ ㄌㄧㄤˋ ㄑㄩㄝˋ ㄒㄧㄚˋ ㄌㄧㄥˋ ㄉㄚˋ ㄎㄞ ㄙˋ ㄇㄧㄢˋ ㄔㄥˊ ㄇㄣˊ ㄆㄞˋ ㄐㄧˇ ㄇㄧㄥˊ ㄕˋ ㄅㄧㄥ ㄇㄢˋ ㄊㄧㄠˊ ㄙ ㄌㄧˇ ㄙㄠˇ ㄉㄧˋ',
          'ㄊㄚ ㄗˋ ㄐㄧˇ ㄏㄨㄢˋ ㄕㄤˋ ㄉㄠˋ ㄆㄠˊ ㄉㄥ ㄕㄤˋ ㄔㄥˊ ㄌㄡˊ ㄇㄧㄢˋ ㄉㄨㄟˋ ㄑㄧㄢ ㄐㄩㄣ ㄨㄢˋ ㄇㄚˇ ㄈㄣˊ ㄒㄧㄤ ㄈㄨˇ ㄑㄧㄣˊ ㄑㄧㄣˊ ㄧㄣ ㄐㄧㄥˋ ㄙ ㄏㄠˊ ㄅㄨˋ ㄌㄨㄢˋ',
          'ㄉㄨㄛ ㄧˊ ˙ㄉㄜ ㄙ ㄇㄚˇ ㄧˋ ㄖㄣˋ ㄉㄧㄥˋ ㄔㄥˊ ㄌㄧˇ ㄅㄧˋ ㄧㄡˇ ㄓㄨㄥˋ ㄅㄧㄥ ㄇㄞˊ ㄈㄨˊ ㄌㄧˋ ㄎㄜˋ ㄒㄧㄚˋ ㄌㄧㄥˋ ㄔㄜˋ ㄐㄩㄣ ㄒㄧ ㄔㄥˊ ㄑㄧˊ ㄐㄧ ㄏㄨㄚˋ ㄒㄧㄢˇ ㄨㄟˊ ㄧˊ',
        ],
        englishGist:
          'Facing 150,000 enemy troops with an almost empty city, Zhuge Liang throws open the gates and calmly plays the guqin on the city tower. Knowing his rival Sima Yi is deeply suspicious, the bluff convinces Sima Yi to retreat from an imagined ambush!',
        spotlightVocab: [
          {
            word: '慢條斯理',
            zhuyin: 'ㄇㄢˋ ㄊㄧㄠˊ ㄙ ㄌㄧˇ',
            hint: 'unhurried and calm（動作不急不徐、很有條理）',
          },
          {
            word: '化險為夷',
            zhuyin: 'ㄏㄨㄚˋ ㄒㄧㄢˇ ㄨㄟˊ ㄧˊ',
            hint: 'turn danger into safety（把危急困境轉變成平安）',
          },
        ],
        questions: [
          {
            id: 'zh-read-g6-tk-p1-q1',
            skillTag: '文意推論',
            prompt: '諸葛亮敢大膽擺出「空城計」，最關鍵是看準了司馬懿哪一項性格特點？',
            choices: [
              '平素極愛欣賞古琴雅樂，聽曲就會停兵',
              '生性謹慎多疑，深信諸葛亮從不輕易冒險',
              '匆忙出兵忘了攜帶攻城雲梯與足夠糧草',
              '在城外遠望時根本認不出城樓上正是諸葛亮',
            ],
            correctIndex: 1,
            explanation: '諸葛亮深諳心理戰：「平生謹慎，不曾弄險」的形象讓多疑的司馬懿反而不敢輕進。',
          },
          {
            id: 'zh-read-g6-tk-p1-q2',
            skillTag: '細節閱讀',
            prompt: '大軍壓境時，諸葛亮做了哪些反常舉動來營造「城內有埋伏」的假象？',
            choices: [
              '命守軍在城牆點燃火把並整夜擂鼓吶喊',
              '下令大開城門掃地，自己登樓焚香撫琴',
              '將全部蜀軍戰旗與稻草人密集插滿牆頭',
              '先派使者出城向司馬懿遞交假意請降書信',
            ],
            correctIndex: 1,
            explanation: '越是極度鎮靜、反常地大開城門彈琴，越讓謹慎的對手懷疑背後藏著陷阱。',
          },
          {
            id: 'zh-read-g6-tk-p1-q3',
            skillTag: '文意推論',
            prompt: '故事強調「琴音竟絲毫不亂」，這個細節說明了什麼？',
            choices: [
              '城樓離敵軍很遠，司馬懿根本聽不清曲調',
              '諸葛亮面對危急仍臨危不亂、心理定力極強',
              '古琴弦早調成單音，隨意撥弄也不會走調',
              '身旁藏著多位樂師在簾幕後輪流替他彈奏',
            ],
            correctIndex: 1,
            explanation: '若心裡慌張，手指與琴聲就會走調露出破綻；琴音平穩才成功騙過司馬懿。',
          },
        ],
      },
      {
        id: 'zh-read-g6-tk-p2',
        title: '火燒連環船的巧思',
        titleZhuyin: 'ㄏㄨㄛˇ ㄕㄠ ㄌㄧㄢˊ ㄏㄨㄢˊ ㄔㄨㄢˊ ˙ㄉㄜ ㄑㄧㄠˇ ㄙ',
        sentences: [
          '赤壁之戰前，北方曹軍戰船雖多，士兵卻不習慣在長江大浪中作戰而暈船。',
          '有人獻計用鐵鍊把戰船頭尾相連，鋪上木板後果真穩如平地。',
          '然而周瑜與諸葛亮一眼看穿弱點：船隻綁死後遇火便難以逃開，正好實施火攻。',
          '加上精準掌握冬季罕見的東南風向，孫劉聯軍以少勝多，寫下歷史名戰。',
        ],
        sentencesZhuyin: [
          'ㄔˋ ㄅㄧˋ ㄓ ㄓㄢˋ ㄑㄧㄢˊ ㄅㄟˇ ㄈㄤ ㄘㄠˊ ㄐㄩㄣ ㄓㄢˋ ㄔㄨㄢˊ ㄙㄨㄟ ㄉㄨㄛ ㄕˋ ㄅㄧㄥ ㄑㄩㄝˋ ㄅㄨˋ ㄒㄧˊ ㄍㄨㄢˋ ㄗㄞˋ ㄔㄤˊ ㄐㄧㄤ ㄉㄚˋ ㄌㄤˋ ㄓㄨㄥ ㄗㄨㄛˋ ㄓㄢˋ ㄦˊ ㄩㄣˋ ㄔㄨㄢˊ',
          'ㄧㄡˇ ㄖㄣˊ ㄒㄧㄢˋ ㄐㄧˋ ㄩㄥˋ ㄊㄧㄝˇ ㄌㄧㄢˋ ㄅㄚˇ ㄓㄢˋ ㄔㄨㄢˊ ㄊㄡˊ ㄨㄟˇ ㄒㄧㄤ ㄌㄧㄢˊ ㄆㄨ ㄕㄤˋ ㄇㄨˋ ㄅㄢˇ ㄏㄡˋ ㄍㄨㄛˇ ㄓㄣ ㄨㄣˇ ㄖㄨˊ ㄆㄧㄥˊ ㄉㄧˋ',
          'ㄖㄢˊ ㄦˊ ㄓㄡ ㄩˊ ㄩˇ ㄓㄨ ㄍㄜˇ ㄌㄧㄤˋ ㄧ ㄧㄢˇ ㄎㄢˋ ㄔㄨㄢ ㄖㄨㄛˋ ㄉㄧㄢˇ ㄔㄨㄢˊ ㄓ ㄅㄤˇ ㄙˇ ㄏㄡˋ ㄩˋ ㄏㄨㄛˇ ㄅㄧㄢˋ ㄋㄢˊ ㄧˇ ㄊㄠˊ ㄎㄞ ㄓㄥˋ ㄏㄠˇ ㄕˊ ㄕ ㄏㄨㄛˇ ㄍㄨㄥ',
          'ㄐㄧㄚ ㄕㄤˋ ㄐㄧㄥ ㄓㄨㄣˇ ㄓㄤˇ ㄨㄛˋ ㄉㄨㄥ ㄐㄧˋ ㄏㄢˇ ㄐㄧㄢˋ ˙ㄉㄜ ㄉㄨㄥ ㄋㄢˊ ㄈㄥ ㄒㄧㄤˋ ㄙㄨㄣ ㄌㄧㄡˊ ㄌㄧㄢˊ ㄐㄩㄣ ㄧˇ ㄕㄠˇ ㄕㄥˋ ㄉㄨㄛ ㄒㄧㄝˇ ㄒㄧㄚˋ ㄌㄧˋ ㄕˇ ㄇㄧㄥˊ ㄓㄢˋ',
        ],
        englishGist:
          'Before the Battle of Red Cliffs, Cao Cao chains his warships together to stop seasickness—unaware that locked ships cannot escape fire. Combining sharp observation with rare winter southeast winds, the smaller allied force wins a legendary victory.',
        spotlightVocab: [
          {
            word: '穩如平地',
            zhuyin: 'ㄨㄣˇ ㄖㄨˊ ㄆㄧㄥˊ ㄉㄧˋ',
            hint: 'steady as flat land（非常平穩不會搖晃）',
          },
          {
            word: '以少勝多',
            zhuyin: 'ㄧˇ ㄕㄠˇ ㄕㄥˋ ㄉㄨㄛ',
            hint: 'defeat a larger force with fewer troops（用較少人數擊敗人數眾多的對手）',
          },
        ],
        questions: [
          {
            id: 'zh-read-g6-tk-p2-q1',
            skillTag: '細節閱讀',
            prompt: '曹軍最初為什麼要把戰船用鐵鍊串連起來？',
            choices: [
              '想讓數百艘戰船在長江排陣更壯觀',
              '減少船身搖晃，解決北方士兵暈船問題',
              '想節省每艘戰船打造鐵錨與纜繩的經費',
              '戰船缺少船槳，須靠彼此牽引向前移動',
            ],
            correctIndex: 1,
            explanation: '北方士兵不擅水戰易暈船，鐵鍊連船雖然讓船身變穩，卻也埋下致命破綻。',
          },
          {
            id: 'zh-read-g6-tk-p2-q2',
            skillTag: '細節閱讀',
            prompt: '火攻戰船能夠大獲成功，除了鐵鍊鎖船外，還借助了哪一項關鍵自然條件？',
            choices: ['籠罩江面的厚重濃霧', '冬季罕見的東南風勢', '突如其來的傾盆豪雨', '江水暴漲與強烈地震'],
            correctIndex: 1,
            explanation: '順著東南風勢，火船衝入曹軍水寨並迅速延燒整個連環船陣。',
          },
          {
            id: 'zh-read-g6-tk-p2-q3',
            skillTag: '文意推論',
            prompt: '「連環船」從優點變成致命弱點，這件事告訴我們看問題應該怎麼思考？',
            choices: [
              '只要先解決眼前的急迫難題，後續風險不必多慮',
              '任何方案往往同時有利有弊，決策前要多面向評估風險',
              '只要軍隊人數占據絕對優勢，就無須煩惱戰術破綻',
              '長江水戰絕不能用木造戰船，必須全部改為陸地作戰',
            ],
            correctIndex: 1,
            explanation: '「深謀遠慮」就是要同時看見方案的好處與潛在弱點，避免顧此失彼。',
          },
        ],
      },
    ],
  },

  // ═══════════ 4. 思辨論說與生活觀點（論說文＋自我期許） ═══════════
  {
    id: 'zh-read-g6-argument-debate',
    subjectId: 'chinese',
    tier: 5,
    title: '思辨論說與生活觀點',
    shortTag: '論說思辨',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    emblemCollectibleId: 'critter-crystal-fox',
    passages: [
      {
        id: 'zh-read-g6-arg-p1',
        title: '小學生該帶手機上學嗎？',
        titleZhuyin: 'ㄒㄧㄠˇ ㄒㄩㄝˊ ㄕㄥ ㄍㄞ ㄉㄞˋ ㄕㄡˇ ㄐㄧ ㄕㄤˋ ㄒㄩㄝˊ ˙ㄇㄚ',
        sentences: [
          '班會討論「是否開放帶手機到校」，立刻分成支持與反對兩派意見。',
          '正方認為手機方便放學聯絡家長，遇到緊急狀況能馬上求救，兼顧安全。',
          '反方則擔憂下課低頭滑手機會減少同學互動，也容易上課分心影響專注力。',
          '最後全班折衷達成共識：可攜帶但須統一保管，放學後再領回聯絡家人。',
        ],
        sentencesZhuyin: [
          'ㄅㄢ ㄏㄨㄟˋ ㄊㄠˇ ㄌㄨㄣˋ ㄕˋ ㄈㄡˇ ㄎㄞ ㄈㄤˋ ㄉㄞˋ ㄕㄡˇ ㄐㄧ ㄉㄠˋ ㄒㄧㄠˋ ㄌㄧˋ ㄎㄜˋ ㄈㄣ ㄔㄥˊ ㄓ ㄔˊ ㄩˇ ㄈㄢˇ ㄉㄨㄟˋ ㄌㄧㄤˇ ㄆㄞˋ ㄧˋ ㄐㄧㄢˋ',
          'ㄓㄥˋ ㄈㄤ ㄖㄣˋ ㄨㄟˊ ㄕㄡˇ ㄐㄧ ㄈㄤ ㄅㄧㄢˋ ㄈㄤˋ ㄒㄩㄝˊ ㄌㄧㄢˊ ㄌㄨㄛˋ ㄐㄧㄚ ㄓㄤˇ ㄩˋ ㄉㄠˋ ㄐㄧㄣˇ ㄐㄧˊ ㄓㄨㄤˋ ㄎㄨㄤˋ ㄋㄥˊ ㄇㄚˇ ㄕㄤˋ ㄑㄧㄡˊ ㄐㄧㄡˋ ㄐㄧㄢ ㄍㄨˋ ㄢ ㄑㄩㄢˊ',
          'ㄈㄢˇ ㄈㄤ ㄗㄜˊ ㄉㄢ ㄧㄡ ㄒㄧㄚˋ ㄎㄜˋ ㄉㄧ ㄊㄡˊ ㄏㄨㄚˊ ㄕㄡˇ ㄐㄧ ㄏㄨㄟˋ ㄐㄧㄢˇ ㄕㄠˇ ㄊㄨㄥˊ ㄒㄩㄝˊ ㄏㄨˋ ㄉㄨㄥˋ ㄧㄝˇ ㄖㄨㄥˊ ㄧˋ ㄕㄤˋ ㄎㄜˋ ㄈㄣ ㄒㄧㄣ ㄧㄥˇ ㄒㄧㄤˇ ㄓㄨㄢ ㄓㄨˋ ㄌㄧˋ',
          'ㄗㄨㄟˋ ㄏㄡˋ ㄑㄩㄢˊ ㄅㄢ ㄓㄜˊ ㄓㄨㄥ ㄉㄚˊ ㄔㄥˊ ㄍㄨㄥˋ ㄕˋ ㄎㄜˇ ㄒㄧ ㄉㄞˋ ㄉㄢˋ ㄒㄩ ㄊㄨㄥˇ ㄧ ㄅㄠˇ ㄍㄨㄢˇ ㄈㄤˋ ㄒㄩㄝˊ ㄏㄡˋ ㄗㄞˋ ㄌㄧㄥˇ ㄏㄨㄟˊ ㄌㄧㄢˊ ㄌㄨㄛˋ ㄐㄧㄚ ㄖㄣˊ',
        ],
        englishGist:
          'During a class debate on bringing phones to school, one side highlights after-school safety and parent contact, while the other worries about distraction. Together they reach a smart compromise: bring phones, store them during class, and pick them up after school.',
        spotlightVocab: [
          {
            word: '折衷',
            zhuyin: 'ㄓㄜˊ ㄓㄨㄥ',
            hint: 'compromise / find a balanced middle ground（調和雙方意見、取平衡作法）',
          },
          {
            word: '共識',
            zhuyin: 'ㄍㄨㄥˋ ㄕˋ',
            hint: 'consensus（大家討論後共同同意的看法）',
          },
        ],
        questions: [
          {
            id: 'zh-read-g6-arg-p1-q1',
            skillTag: '細節閱讀',
            prompt: '文章中「正方」支持帶手機到校的主要論據是什麼？',
            choices: [
              '下課可以和同學連線對戰熱門手遊',
              '方便放學聯絡家長並在緊急時求救',
              '所有科目改用手機看，不必帶課本',
              '可以拍黑板筆記，上課不必再抄寫',
            ],
            correctIndex: 1,
            explanation: '第二句明確提出正方論據：方便聯絡家長、緊急求救、兼顧安全。',
          },
          {
            id: 'zh-read-g6-arg-p1-q2',
            skillTag: '語境理解',
            prompt: '這篇短文呈現了議論文常見的哪一種結構？',
            choices: [
              '單方面批評反對意見，完全不提對方顧慮',
              '先提出討論議題，再並列正反論據並達成共識',
              '依照春夏秋冬四季順序描寫校園風景變化',
              '透過倒敘法從畢業典禮一路回憶到低年級',
            ],
            correctIndex: 1,
            explanation: '優質的思辨議論文會先客觀呈現正反理由，再提出兼顧雙方需求的解決方案。',
          },
          {
            id: 'zh-read-g6-arg-p1-q3',
            skillTag: '文意推論',
            prompt: '為什麼「統一保管、放學領回」能獲得正反雙方認同？',
            choices: [
              '同時兼顧放學安全聯絡，又避免在校期間分心',
              '全班其實都不想帶手機，只是不好意思表態',
              '最後透過全班猜拳決勝負，反方只好勉為接受',
              '導師直接宣布定案，沒有留時間給兩派討論',
            ],
            correctIndex: 0,
            explanation: '好的折衷方案能同時回應正方的安全需求與反方的專注憂慮。',
          },
        ],
      },
      {
        id: 'zh-read-g6-arg-p2',
        title: '遇見更好的自己',
        titleZhuyin: 'ㄩˋ ㄐㄧㄢˋ ㄍㄥˋ ㄏㄠˇ ˙ㄉㄜ ㄗˋ ㄐㄧˇ',
        sentences: [
          '升上六年級後，許多同學開始煩惱：「如果和別人比起來不夠厲害怎麼辦？」',
          '其實真正值得比較的對手，從來不是隔壁座位的同學，而是昨天的自己。',
          '今天多弄懂一道分數除法、多讀完一頁中文故事，都是微小卻真實的蛻變。',
          '帶著好奇與毅力穩穩往前走，每個孩子都能走出獨一無二的光芒。',
        ],
        sentencesZhuyin: [
          'ㄕㄥ ㄕㄤˋ ㄌㄧㄡˋ ㄋㄧㄢˊ ㄐㄧˊ ㄏㄡˋ ㄒㄩˇ ㄉㄨㄛ ㄊㄨㄥˊ ㄒㄩㄝˊ ㄎㄞ ㄕˇ ㄈㄢˊ ㄋㄠˇ ㄖㄨˊ ㄍㄨㄛˇ ㄏㄢˋ ㄅㄧㄝˊ ㄖㄣˊ ㄅㄧˇ ㄑㄧˇ ㄌㄞˊ ㄅㄨˋ ㄍㄡˋ ㄌㄧˋ ㄏㄞˋ ㄗㄣˇ ˙ㄇㄜ ㄅㄢˋ',
          'ㄑㄧˊ ㄕˊ ㄓㄣ ㄓㄥˋ ㄓˊ ˙ㄉㄜ ㄅㄧˇ ㄐㄧㄠˋ ˙ㄉㄜ ㄉㄨㄟˋ ㄕㄡˇ ㄘㄨㄥˊ ㄌㄞˊ ㄅㄨˋ ㄕˋ ㄍㄜˊ ㄅㄧˋ ㄗㄨㄛˋ ㄨㄟˋ ˙ㄉㄜ ㄊㄨㄥˊ ㄒㄩㄝˊ ㄦˊ ㄕˋ ㄗㄨㄛˊ ㄊㄧㄢ ˙ㄉㄜ ㄗˋ ㄐㄧˇ',
          'ㄐㄧㄣ ㄊㄧㄢ ㄉㄨㄛ ㄋㄨㄥˋ ㄉㄨㄥˇ ㄧ ㄉㄠˋ ㄈㄣ ㄕㄨˋ ㄔㄨˊ ㄈㄚˇ ㄉㄨㄛ ㄉㄨˊ ㄨㄢˊ ㄧ ㄧㄝˋ ㄓㄨㄥ ㄨㄣˊ ㄍㄨˋ ˙ㄕ ㄉㄡ ㄕˋ ㄨㄟˊ ㄒㄧㄠˇ ㄑㄩㄝˋ ㄓㄣ ㄕˊ ˙ㄉㄜ ㄊㄨㄟˋ ㄅㄧㄢˋ',
          'ㄉㄞˋ ˙ㄓㄜ ㄏㄠˋ ㄑㄧˊ ㄩˇ ㄧˋ ㄌㄧˋ ㄨㄣˇ ㄨㄣˇ ㄨㄤˇ ㄑㄧㄢˊ ㄗㄡˇ ㄇㄟˇ ˙ㄍㄜ ㄏㄞˊ ˙ㄗ ㄉㄡ ㄋㄥˊ ㄗㄡˇ ㄔㄨ ㄉㄨˊ ㄧ ㄨˊ ㄦˋ ˙ㄉㄜ ㄍㄨㄤ ㄇㄤˊ',
        ],
        englishGist:
          'Rather than worrying about comparing yourself to classmates, your best rival is who you were yesterday. Every new math idea understood and every page read is a real step toward becoming your brightest self.',
        spotlightVocab: [
          {
            word: '蛻變',
            zhuyin: 'ㄊㄨㄟˋ ㄅㄧㄢˋ',
            hint: 'growth & transformation（逐漸成長改變）',
          },
          {
            word: '毅力',
            zhuyin: 'ㄧˋ ㄌㄧˋ',
            hint: 'perseverance（持續不放棄的力量）',
          },
        ],
        questions: [
          {
            id: 'zh-read-g6-arg-p2-q1',
            skillTag: '細節閱讀',
            prompt: '作者認為最值得我們比較的「對手」是誰？',
            choices: ['全班考第一名的同學', '每天進步的昨天自己', '故事書裡的超級英雄', '鄰居家的哥哥與姊姊'],
            correctIndex: 1,
            explanation: '第二句點出核心論點：真正值得比較的對手是「昨天的自己」。',
          },
          {
            id: 'zh-read-g6-arg-p2-q2',
            skillTag: '語境理解',
            prompt: '作者舉出「多弄懂一道題、多讀完一頁故事」當例子，是想說明什麼？',
            choices: [
              '每天至少要寫完十本厚練習簿才算努力',
              '真正的成長藏在每天微小而踏實的累積裡',
              '數學分數除法比閱讀中文故事更急迫重要',
              '既然不必和別人比較，平常就可以不複習',
            ],
            correctIndex: 1,
            explanation: '透過具體的小例子，說明每天微小的累積就是最紮實的進步與蛻變。',
          },
          {
            id: 'zh-read-g6-arg-p2-q3',
            skillTag: '文意推論',
            prompt: '這篇短文最接近哪一種文體與語氣？',
            choices: [
              '鼓勵自我期許並溫柔立論的抒情論說短文',
              '詳實記錄實驗溫度與數據的客觀科學報告',
              '推銷校外安親班與參考書的商業宣傳單',
              '明訂遲到扣分與獎懲細則的正式校園公告',
            ],
            correctIndex: 0,
            explanation: '文章先提出常見煩惱，再溫柔立論並舉例鼓勵，是台灣小六常見的成長勉勵短文。',
          },
        ],
      },
    ],
  },
];
