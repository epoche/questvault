import type { ReadingQuestSet } from '../../core/readingTypes';

/**
 * Phase 11C Traditional Chinese Reading Expansion — 4 sets (8 passages / 24 questions):
 * - 2 Grade 2 (`tier: 1`, 小二) ultra-short rhythmic tap-to-read stories
 * - 2 Grade 5 (`tier: 4`, 小五) Taiwan ecology & traditional craft passages
 * Every sentence carries exact 1-to-1 Taiwan MOE `sentencesZhuyin` and automatically
 * inherits Phase 10C warm-yellow sentence tap-to-read highlight & auto read-along!
 * Split into leaf chunk `subject-chinese-phase11`.
 */
export const PHASE11_CHINESE_READING_QUESTS: ReadingQuestSet[] = [
  // ═══════════════════════════════════════════════════════════════
  // GRADE 2 / 小二 (tier: 1) — 2 SETS (4 PASSAGES / 12 QUESTIONS)
  // ═══════════════════════════════════════════════════════════════
  {
    id: 'zh-read-p11-g2-morning-market',
    subjectId: 'chinese',
    tier: 1,
    title: '早安菜市場',
    shortTag: '小二生活',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'sweet-honey-toast',
    passages: [
      {
        id: 'zh-read-p11-g2-mm-p1',
        title: '外婆的菜籃子',
        titleZhuyin: 'ㄨㄞˋ ㄆㄛˊ ˙ㄉㄜ ㄘㄞˋ ㄌㄢˊ ˙ㄗ',
        sentences: [
          '星期天早上，小安陪外婆提著竹籃去逛菜市場。',
          '攤位上擺滿綠油油的青菜、紅通通的番茄和金黃玉米。',
          '小安主動幫忙提水果，老闆笑著多送她兩顆小橘子。',
        ],
        sentencesZhuyin: [
          'ㄒㄧㄥ ㄑㄧˊ ㄊㄧㄢ ㄗㄠˇ ㄕㄤˋ ㄒㄧㄠˇ ㄢ ㄆㄟˊ ㄨㄞˋ ㄆㄛˊ ㄊㄧˊ ˙ㄓㄜ ㄓㄨˊ ㄌㄢˊ ㄑㄩˋ ㄍㄨㄤˋ ㄘㄞˋ ㄕˋ ㄔㄤˇ',
          'ㄊㄢ ㄨㄟˋ ㄕㄤˋ ㄅㄞˇ ㄇㄢˇ ㄌㄩˋ ㄧㄡˊ ㄧㄡˊ ˙ㄉㄜ ㄑㄧㄥ ㄘㄞˋ ㄏㄨㄥˊ ㄊㄨㄥ ㄊㄨㄥ ˙ㄉㄜ ㄈㄢ ㄑㄧㄝˊ ㄏㄢˋ ㄐㄧㄣ ㄏㄨㄤˊ ㄩˋ ㄇㄧˇ',
          'ㄒㄧㄠˇ ㄢ ㄓㄨˇ ㄉㄨㄥˋ ㄅㄤ ㄇㄤˊ ㄊㄧˊ ㄕㄨㄟˇ ㄍㄨㄛˇ ㄌㄠˇ ㄅㄢˇ ㄒㄧㄠˋ ˙ㄓㄜ ㄉㄨㄛ ㄙㄨㄥˋ ㄊㄚ ㄌㄧㄤˇ ㄎㄜ ㄒㄧㄠˇ ㄐㄩˊ ˙ㄗ',
        ],
        englishGist:
          'On Sunday morning, Xiao-an helps Grandma carry fruit at the colorful morning market, and the cheerful vendor gifts her two sweet tangerines.',
        spotlightVocab: [
          {
            word: '綠油油',
            zhuyin: 'ㄌㄩˋ ㄧㄡˊ ㄧㄡˊ',
            hint: 'lush bright green（翠綠發亮、很新鮮的樣子）',
          },
          {
            word: '主動',
            zhuyin: 'ㄓㄨˇ ㄉㄨㄥˋ',
            hint: 'willingly on one’s own（不用人提醒就自己去做）',
          },
        ],
        questions: [
          {
            id: 'zh-read-p11-g2-mm-p1-q1',
            skillTag: '細節閱讀',
            prompt: '小安在星期天早上陪誰去逛菜市場？',
            choices: ['陪外婆', '陪叔叔', '陪老師', '陪同學'],
            choiceZhuyin: [
              'ㄆㄟˊ ㄨㄞˋ ㄆㄛˊ',
              'ㄆㄟˊ ㄕㄨˊ ˙ㄕㄨ',
              'ㄆㄟˊ ㄌㄠˇ ㄕ',
              'ㄆㄟˊ ㄊㄨㄥˊ ㄒㄩㄝˊ',
            ],
            correctIndex: 0,
            explanation: '第一句提到：「星期天早上，小安陪外婆提著竹籃去逛菜市場。」',
          },
          {
            id: 'zh-read-p11-g2-mm-p1-q2',
            skillTag: '語境理解',
            prompt: '文章裡用哪三個顏色詞來形容菜攤上的蔬果？',
            choices: [
              '雪白、烏黑、淺藍',
              '綠油油、紅通通、金黃',
              '粉紅、深紫、銀白',
              '灰灰、暗暗、藍藍',
            ],
            correctIndex: 1,
            explanation: '第二句描述了「綠油油的青菜、紅通通的番茄和金黃玉米」。',
          },
          {
            id: 'zh-read-p11-g2-mm-p1-q3',
            skillTag: '文意推論',
            prompt: '為什麼水果攤老闆會笑著多送小安兩顆小橘子？',
            choices: [
              '因為小安忘記帶零錢出門',
              '因為橘子掉在地上滾進竹籃',
              '因為老闆讚賞小安懂事、主動幫外婆提東西',
              '因為外婆跟老闆比賽唱歌贏了',
            ],
            correctIndex: 2,
            explanation: '小安主動幫外婆提水果，老闆看到她這麼貼心，才高興地多送她兩顆小橘子。',
          },
        ],
      },
      {
        id: 'zh-read-p11-g2-mm-p2',
        title: '香噴噴的早餐攤',
        titleZhuyin: 'ㄒㄧㄤ ㄆㄣˋ ㄆㄣˋ ˙ㄉㄜ ㄗㄠˇ ㄘㄢ ㄊㄢ',
        sentences: [
          '轉角的早餐店飄出暖洋洋的豆漿和蛋餅香味。',
          '大家有禮貌地排隊，阿姨手腳俐落地翻動平底鍋。',
          '小安咬下外酥內軟的玉米蛋餅，覺得星期天真幸福。',
        ],
        sentencesZhuyin: [
          'ㄓㄨㄢˇ ㄐㄧㄠˇ ˙ㄉㄜ ㄗㄠˇ ㄘㄢ ㄉㄧㄢˋ ㄆㄧㄠ ㄔㄨ ㄋㄨㄢˇ ㄧㄤˊ ㄧㄤˊ ˙ㄉㄜ ㄉㄡˋ ㄐㄧㄤ ㄏㄢˋ ㄉㄢˋ ㄅㄧㄥˇ ㄒㄧㄤ ㄨㄟˋ',
          'ㄉㄚˋ ㄐㄧㄚ ㄧㄡˇ ㄌㄧˇ ㄇㄠˋ ˙ㄉㄜ ㄆㄞˊ ㄉㄨㄟˋ ㄚ ㄧˊ ㄕㄡˇ ㄐㄧㄠˇ ㄌㄧˋ ˙ㄌㄨㄛ ˙ㄉㄜ ㄈㄢ ㄉㄨㄥˋ ㄆㄧㄥˊ ㄉㄧˇ ㄍㄨㄛ',
          'ㄒㄧㄠˇ ㄢ ㄧㄠˇ ㄒㄧㄚˋ ㄨㄞˋ ㄙㄨ ㄋㄟˋ ㄖㄨㄢˇ ˙ㄉㄜ ㄩˋ ㄇㄧˇ ㄉㄢˋ ㄅㄧㄥˇ ㄐㄩㄝˊ ˙ㄉㄜ ㄒㄧㄥ ㄑㄧˊ ㄊㄧㄢ ㄓㄣ ㄒㄧㄥˋ ㄈㄨˊ',
        ],
        englishGist:
          'At a cozy corner breakfast shop, everyone lines up politely while the owner skillfully cooks crispy corn egg crepes that make Xiao-an smile.',
        spotlightVocab: [
          {
            word: '排隊',
            zhuyin: 'ㄆㄞˊ ㄉㄨㄟˋ',
            hint: 'line up politely（照順序站好等待）',
          },
          {
            word: '俐落',
            zhuyin: 'ㄌㄧˋ ˙ㄌㄨㄛ',
            hint: 'nimble and skillful（動作熟練又敏捷）',
          },
        ],
        questions: [
          {
            id: 'zh-read-p11-g2-mm-p2-q1',
            skillTag: '細節閱讀',
            prompt: '小安在早餐店點了什麼口味的蛋餅？',
            choices: ['起司蛋餅', '玉米蛋餅', '草莓蛋餅', '紅豆蛋餅'],
            choiceZhuyin: [
              'ㄑㄧˇ ㄙ ㄉㄢˋ ㄅㄧㄥˇ',
              'ㄩˋ ㄇㄧˇ ㄉㄢˋ ㄅㄧㄥˇ',
              'ㄘㄠˇ ㄇㄟˊ ㄉㄢˋ ㄅㄧㄥˇ',
              'ㄏㄨㄥˊ ㄉㄡˋ ㄉㄢˋ ㄅㄧㄥˇ',
            ],
            correctIndex: 1,
            explanation: '第三句寫道：「小安咬下外酥內軟的玉米蛋餅」。',
          },
          {
            id: 'zh-read-p11-g2-mm-p2-q2',
            skillTag: '語境理解',
            prompt: '「阿姨手腳俐落地翻動平底鍋」中的「俐落」是什麼意思？',
            choices: [
              '動作非常慢又常常停下來',
              '動作熟練、快速又乾淨漂亮',
              '不小心把蛋餅掉在地上',
              '忘記打開爐火煮豆漿',
            ],
            correctIndex: 1,
            explanation: '「俐落」形容早餐店阿姨煎蛋餅的手法熟練敏捷。',
          },
          {
            id: 'zh-read-p11-g2-mm-p2-q3',
            skillTag: '文意推論',
            prompt: '從第二句可以看出這家早餐店氣氛如何？',
            choices: [
              '冷清沒有客人上門',
              '客人插隊吵成一團',
              '人氣很旺但大家都很守秩序',
              '店裡還沒開門營業',
            ],
            correctIndex: 2,
            explanation: '大家「有禮貌地排隊」表示生意很好，而且客人都守規矩。',
          },
        ],
      },
    ],
  },
  {
    id: 'zh-read-p11-g2-park-rain',
    subjectId: 'chinese',
    tier: 1,
    title: '細雨後的公園',
    shortTag: '小二自然',
    accentHex: '#0891B2',
    bgHex: '#ECFEFF',
    emblemCollectibleId: 'ocean-bubble-turtle',
    passages: [
      {
        id: 'zh-read-p11-g2-pr-p1',
        title: '黃色雨靴踩水窪',
        titleZhuyin: 'ㄏㄨㄤˊ ㄙㄜˋ ㄩˇ ㄒㄩㄝ ㄘㄞˇ ㄕㄨㄟˇ ㄨㄚ',
        sentences: [
          '一場涼爽的細雨停了，公園小路留下圓形的小水窪。',
          '小宇穿上黃色雨靴，看見水窪裡倒映著雪白的雲朵。',
          '他輕輕跳進去激起亮晶晶的水花，笑聲像銀鈴一樣清脆。',
        ],
        sentencesZhuyin: [
          'ㄧ ㄔㄤˊ ㄌㄧㄤˊ ㄕㄨㄤˇ ˙ㄉㄜ ㄒㄧˋ ㄩˇ ㄊㄧㄥˊ ˙ㄌㄜ ㄍㄨㄥ ㄩㄢˊ ㄒㄧㄠˇ ㄌㄨˋ ㄌㄧㄡˊ ㄒㄧㄚˋ ㄩㄢˊ ㄒㄧㄥˊ ˙ㄉㄜ ㄒㄧㄠˇ ㄕㄨㄟˇ ㄨㄚ',
          'ㄒㄧㄠˇ ㄩˇ ㄔㄨㄢ ㄕㄤˋ ㄏㄨㄤˊ ㄙㄜˋ ㄩˇ ㄒㄩㄝ ㄎㄢˋ ㄐㄧㄢˋ ㄕㄨㄟˇ ㄨㄚ ㄌㄧˇ ㄉㄠˋ ㄧㄥˋ ˙ㄓㄜ ㄒㄩㄝˇ ㄅㄞˊ ˙ㄉㄜ ㄩㄣˊ ㄉㄨㄛˇ',
          'ㄊㄚ ㄑㄧㄥ ㄑㄧㄥ ㄊㄧㄠˋ ㄐㄧㄣˋ ㄑㄩˋ ㄐㄧ ㄑㄧˇ ㄌㄧㄤˋ ㄐㄧㄥ ㄐㄧㄥ ˙ㄉㄜ ㄕㄨㄟˇ ㄏㄨㄚ ㄒㄧㄠˋ ㄕㄥ ㄒㄧㄤˋ ㄧㄣˊ ㄌㄧㄥˊ ㄧ ㄧㄤˋ ㄑㄧㄥ ㄘㄨㄟˋ',
        ],
        englishGist:
          'After a cool drizzle, Xiao-yu puts on yellow rain boots, sees white clouds mirrored in a round puddle, and splashes happily.',
        spotlightVocab: [
          {
            word: '細雨',
            zhuyin: 'ㄒㄧˋ ㄩˇ',
            hint: 'gentle drizzle（細細飄落的小雨）',
          },
          {
            word: '倒映',
            zhuyin: 'ㄉㄠˋ ㄧㄥˋ',
            hint: 'reflect like a mirror（像鏡子一樣映出影子）',
          },
        ],
        questions: [
          {
            id: 'zh-read-p11-g2-pr-p1-q1',
            skillTag: '細節閱讀',
            prompt: '小宇在圓形的小水窪裡看到了什麼倒影？',
            choices: ['雪白的雲朵', '金黃的小魚', '紅色的大公車', '高大的雪人'],
            choiceZhuyin: [
              'ㄒㄩㄝˇ ㄅㄞˊ ˙ㄉㄜ ㄩㄣˊ ㄉㄨㄛˇ',
              'ㄐㄧㄣ ㄏㄨㄤˊ ˙ㄉㄜ ㄒㄧㄠˇ ㄩˊ',
              'ㄏㄨㄥˊ ㄙㄜˋ ˙ㄉㄜ ㄉㄚˋ ㄍㄨㄥ ㄔㄜ',
              'ㄍㄠ ㄉㄚˋ ˙ㄉㄜ ㄒㄩㄝˇ ㄖㄣˊ',
            ],
            correctIndex: 0,
            explanation: '第二句清楚寫著：「看見水窪裡倒映著雪白的雲朵。」',
          },
          {
            id: 'zh-read-p11-g2-pr-p1-q2',
            skillTag: '語境理解',
            prompt: '「笑聲像銀鈴一樣清脆」是在形容什麼？',
            choices: [
              '小宇口袋裡裝著兩個銀鈴',
              '小宇開心的笑聲響亮又悅耳',
              '公園的鬧鐘突然大聲響起來',
              '雨滴打在鐵皮屋頂很吵雜',
            ],
            correctIndex: 1,
            explanation: '把笑聲比喻成清脆的銀鈴，形容小宇玩水花時非常快樂。',
          },
          {
            id: 'zh-read-p11-g2-pr-p1-q3',
            skillTag: '文意推論',
            prompt: '為什麼小宇可以放心地跳進水窪踩水花？',
            choices: [
              '因為水窪裡面已經完全乾掉了',
              '因為他穿了防水的黃色雨靴',
              '因為他在家裡的浴缸裡玩水',
              '因為水窪結成厚厚的冰塊了',
            ],
            correctIndex: 1,
            explanation: '第二句提到小宇穿上了「黃色雨靴」，所以踩水花不怕弄溼襪子。',
          },
        ],
      },
      {
        id: 'zh-read-p11-g2-pr-p2',
        title: '葉片上的小蝸牛',
        titleZhuyin: 'ㄧㄝˋ ㄆㄧㄢˋ ㄕㄤˋ ˙ㄉㄜ ㄒㄧㄠˇ ㄍㄨㄚ ㄋㄧㄡˊ',
        sentences: [
          '花圃的葉片上還留著露珠，一隻小蝸牛背著螺旋殼慢慢爬行。',
          '牠伸出兩根可愛的觸角，好像在小心探路一樣。',
          '小宇蹲在旁邊安靜觀察，沒有伸手打擾這位小小旅行家。',
        ],
        sentencesZhuyin: [
          'ㄏㄨㄚ ㄆㄨˇ ˙ㄉㄜ ㄧㄝˋ ㄆㄧㄢˋ ㄕㄤˋ ㄏㄞˊ ㄌㄧㄡˊ ˙ㄓㄜ ㄌㄨˋ ㄓㄨ ㄧ ㄓ ㄒㄧㄠˇ ㄍㄨㄚ ㄋㄧㄡˊ ㄅㄟ ˙ㄓㄜ ㄌㄨㄛˊ ㄒㄩㄢˊ ㄎㄜˊ ㄇㄢˋ ㄇㄢˋ ㄆㄚˊ ㄒㄧㄥˊ',
          'ㄊㄚ ㄕㄣ ㄔㄨ ㄌㄧㄤˇ ㄍㄣ ㄎㄜˇ ㄞˋ ˙ㄉㄜ ㄔㄨˋ ㄐㄧㄠˇ ㄏㄠˇ ㄒㄧㄤˋ ㄗㄞˋ ㄒㄧㄠˇ ㄒㄧㄣ ㄊㄢˋ ㄌㄨˋ ㄧ ㄧㄤˋ',
          'ㄒㄧㄠˇ ㄩˇ ㄉㄨㄣ ㄗㄞˋ ㄆㄤˊ ㄅㄧㄢ ㄢ ㄐㄧㄥˋ ㄍㄨㄢ ㄔㄚˊ ㄇㄟˊ ㄧㄡˇ ㄕㄣ ㄕㄡˇ ㄉㄚˇ ㄖㄠˇ ㄓㄜˋ ㄨㄟˋ ㄒㄧㄠˇ ㄒㄧㄠˇ ㄌㄩˇ ㄒㄧㄥˊ ㄐㄧㄚ',
        ],
        englishGist:
          'A tiny snail with a spiral shell creeps slowly across a dewy leaf, and Xiao-yu crouches quietly to watch without disturbing it.',
        spotlightVocab: [
          {
            word: '觸角',
            zhuyin: 'ㄔㄨˋ ㄐㄧㄠˇ',
            hint: 'antennae / feelers（用來感覺四周環境的小長鬚）',
          },
          {
            word: '打擾',
            zhuyin: 'ㄉㄚˇ ㄖㄠˇ',
            hint: 'disturb / bother（干擾別人的安靜或行動）',
          },
        ],
        questions: [
          {
            id: 'zh-read-p11-g2-pr-p2-q1',
            skillTag: '細節閱讀',
            prompt: '小蝸牛的背上背著什麼形狀的殼？',
            choices: ['方形殼', '螺旋殼', '三角殼', '扁平殼'],
            choiceZhuyin: [
              'ㄈㄤ ㄒㄧㄥˊ ㄎㄜˊ',
              'ㄌㄨㄛˊ ㄒㄩㄢˊ ㄎㄜˊ',
              'ㄙㄢ ㄐㄧㄠˇ ㄎㄜˊ',
              'ㄅㄧㄢˇ ㄆㄧㄥˊ ㄎㄜˊ',
            ],
            correctIndex: 1,
            explanation: '第一句寫到：「一隻小蝸牛背著螺旋殼慢慢爬行。」',
          },
          {
            id: 'zh-read-p11-g2-pr-p2-q2',
            skillTag: '語境理解',
            prompt: '文章最後把小蝸牛稱作「小小旅行家」，為什麼？',
            choices: [
              '因為牠搭飛機去了遙遠國家',
              '因為牠背著房子一步步在葉片上探險前進',
              '因為牠帶了相機拍下很多照片',
              '因為牠游得比青蛙還要快',
            ],
            correctIndex: 1,
            explanation: '蝸牛背著殼、伸出觸角小心探路爬行，就像背著背包旅行的小旅人。',
          },
          {
            id: 'zh-read-p11-g2-pr-p2-q3',
            skillTag: '文意推論',
            prompt: '小宇「安靜觀察、沒有伸手打擾」，表現出他對小動物的什麼態度？',
            choices: [
              '非常尊重與愛護自然生命',
              '完全對小蝸牛沒有興趣',
              '害怕蝸牛會飛起來追他',
              '想把小蝸牛帶回家當玩具',
            ],
            correctIndex: 0,
            explanation: '不伸手驚嚇小蝸牛、只在旁靜靜觀察，是最溫柔愛護生命的行為。',
          },
        ],
      },
    ],
  },

  // ═══════════════════════════════════════════════════════════════
  // GRADE 5 / 小五 (tier: 4) — 2 SETS (4 PASSAGES / 12 QUESTIONS)
  // ═══════════════════════════════════════════════════════════════
  {
    id: 'zh-read-p11-g5-taiwan-ecology',
    subjectId: 'chinese',
    tier: 4,
    title: '台灣生態寶島',
    shortTag: '小五生態',
    accentHex: '#15803D',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'ocean-koi-dragon',
    passages: [
      {
        id: 'zh-read-p11-g5-te-p1',
        title: '黑面琵鷺的冬季旅程',
        titleZhuyin: 'ㄏㄟ ㄇㄧㄢˋ ㄆㄧˊ ㄌㄨˋ ˙ㄉㄜ ㄉㄨㄥ ㄐㄧˋ ㄌㄩˇ ㄔㄥˊ',
        sentences: [
          '每年東北季風吹起時，珍貴的黑面琵鷺會從東北亞長途飛行超過兩千公里，來到台南沿海避冬。',
          '牠們扁平如湯匙般的黑喙非常靈敏，只要在淺水裡左右掃動，就能迅速感應魚蝦並準確捕食。',
          '過去黑面琵鷺一度面臨絕種危機，幸好多年來民間團體與政府攜手守護棲地，如今全球超過一半的族群都會來台灣度冬。',
          '這場跨越國界的生命循環，見證了高瞻遠矚的生態保育如何為地球留下希望。',
        ],
        sentencesZhuyin: [
          'ㄇㄟˇ ㄋㄧㄢˊ ㄉㄨㄥ ㄅㄟˇ ㄐㄧˋ ㄈㄥ ㄔㄨㄟ ㄑㄧˇ ㄕˊ ㄓㄣ ㄍㄨㄟˋ ˙ㄉㄜ ㄏㄟ ㄇㄧㄢˋ ㄆㄧˊ ㄌㄨˋ ㄏㄨㄟˋ ㄘㄨㄥˊ ㄉㄨㄥ ㄅㄟˇ ㄧㄚˋ ㄔㄤˊ ㄊㄨˊ ㄈㄟ ㄒㄧㄥˊ ㄔㄠ ㄍㄨㄛˋ ㄌㄧㄤˇ ㄑㄧㄢ ㄍㄨㄥ ㄌㄧˇ ㄌㄞˊ ㄉㄠˋ ㄊㄞˊ ㄋㄢˊ ㄧㄢˊ ㄏㄞˇ ㄅㄧˋ ㄉㄨㄥ',
          'ㄊㄚ ˙ㄇㄣ ㄅㄧㄢˇ ㄆㄧㄥˊ ㄖㄨˊ ㄊㄤ ㄔˊ ㄅㄢ ˙ㄉㄜ ㄏㄟ ㄏㄨㄟˋ ㄈㄟ ㄔㄤˊ ㄌㄧㄥˊ ㄇㄧㄣˇ ㄓˇ ㄧㄠˋ ㄗㄞˋ ㄑㄧㄢˇ ㄕㄨㄟˇ ㄌㄧˇ ㄗㄨㄛˇ ㄧㄡˋ ㄙㄠˇ ㄉㄨㄥˋ ㄐㄧㄡˋ ㄋㄥˊ ㄒㄩㄣˋ ㄙㄨˋ ㄍㄢˇ ㄧㄥˋ ㄩˊ ㄒㄧㄚ ㄅㄧㄥˋ ㄓㄨㄣˇ ㄑㄩㄝˋ ㄅㄨˇ ㄕˊ',
          'ㄍㄨㄛˋ ㄑㄩˋ ㄏㄟ ㄇㄧㄢˋ ㄆㄧˊ ㄌㄨˋ ㄧ ㄉㄨˋ ㄇㄧㄢˋ ㄌㄧㄣˊ ㄐㄩㄝˊ ㄓㄨㄥˇ ㄨㄟˊ ㄐㄧ ㄒㄧㄥˋ ㄏㄠˇ ㄉㄨㄛ ㄋㄧㄢˊ ㄌㄞˊ ㄇㄧㄣˊ ㄐㄧㄢ ㄊㄨㄢˊ ㄊㄧˇ ㄩˇ ㄓㄥˋ ㄈㄨˇ ㄒㄧ ㄕㄡˇ ㄕㄡˇ ㄏㄨˋ ㄑㄧ ㄉㄧˋ ㄖㄨˊ ㄐㄧㄣ ㄑㄩㄢˊ ㄑㄧㄡˊ ㄔㄠ ㄍㄨㄛˋ ㄧ ㄅㄢˋ ˙ㄉㄜ ㄗㄨˊ ㄑㄩㄣˊ ㄉㄡ ㄏㄨㄟˋ ㄌㄞˊ ㄊㄞˊ ㄨㄢ ㄉㄨˋ ㄉㄨㄥ',
          'ㄓㄜˋ ㄔㄤˊ ㄎㄨㄚˋ ㄩㄝˋ ㄍㄨㄛˊ ㄐㄧㄝˋ ˙ㄉㄜ ㄕㄥ ㄇㄧㄥˋ ㄒㄩㄣˊ ㄏㄨㄢˊ ㄐㄧㄢˋ ㄓㄥˋ ˙ㄌㄜ ㄍㄠ ㄓㄢ ㄩㄢˇ ㄓㄨˇ ˙ㄉㄜ ㄕㄥ ㄊㄞˋ ㄅㄠˇ ㄩˋ ㄖㄨˊ ㄏㄜˊ ㄨㄟˋ ㄉㄧˋ ㄑㄧㄡˊ ㄌㄧㄡˊ ㄒㄧㄚˋ ㄒㄧ ㄨㄤˋ',
        ],
        englishGist:
          'Every winter, endangered black-faced spoonbills fly over 2,000 km to Tainan’s coastal waters, where long-term conservation now shelters over half the world’s population.',
        spotlightVocab: [
          {
            word: '棲地',
            zhuyin: 'ㄑㄧ ㄉㄧˋ',
            hint: 'habitat（野生動物生活和覓食的自然家園）',
          },
          {
            word: '高瞻遠矚',
            zhuyin: 'ㄍㄠ ㄓㄢ ㄩㄢˇ ㄓㄨˇ',
            hint: 'visionary / farsighted（站得高看得遠、有長遠眼光）',
          },
        ],
        questions: [
          {
            id: 'zh-read-p11-g5-te-p1-q1',
            skillTag: '細節閱讀',
            prompt: '黑面琵鷺如何利用牠們特別的湯匙狀黑喙來覓食？',
            choices: [
              '站在高大樹梢上俯衝捕捉飛過昆蟲',
              '在淺水左右掃動並捕食魚蝦',
              '用扁平嘴喙在海灘沙地挖掘烤地瓜',
              '站在河岸張大嘴巴在空中接雨水喝',
            ],
            correctIndex: 1,
            explanation: '第二句說明牠們扁平如湯匙的黑喙非常靈敏，在淺水左右掃動就能感應並捕食魚蝦。',
          },
          {
            id: 'zh-read-p11-g5-te-p1-q2',
            skillTag: '文意推論',
            prompt: '為什麼如今全球超過一半的黑面琵鷺都選擇來台灣度冬？',
            choices: [
              '台灣平地冬天每天都會降下厚白雪',
              '民間與政府多年攜手守護安全棲地',
              '候鳥群在長途飛行途中集體迷失方向',
              '東北亞沿岸已經沒有任何海洋與溼地',
            ],
            correctIndex: 1,
            explanation: '第三句指出，正因民間團體與政府多年攜手守護棲地，才讓黑面琵鷺族群穩定回升並安心來台度冬。',
          },
          {
            id: 'zh-read-p11-g5-te-p1-q3',
            skillTag: '成語運用',
            prompt: '文末用「高瞻遠矚」形容生態保育，表達了什麼意思？',
            choices: [
              '保育須有長遠眼光為未來著想',
              '賞鳥時必須爬到最高山頂才看得到鳥群',
              '候鳥遷徙全程飛在雲層上方從不降落休息',
              '保護野生動物只要做一天就能立刻見成效',
            ],
            correctIndex: 0,
            explanation: '「高瞻遠矚」指眼光長遠、深謀遠慮，強調長期保育規劃的重要價值。',
          },
        ],
      },
      {
        id: 'zh-read-p11-g5-te-p2',
        title: '山林裡的台灣黑熊',
        titleZhuyin: 'ㄕㄢ ㄌㄧㄣˊ ㄌㄧˇ ˙ㄉㄜ ㄊㄞˊ ㄨㄢ ㄏㄟ ㄒㄩㄥˊ',
        sentences: [
          '在層巒疊翠的中央山脈深處，棲息著台灣唯一的原生熊類——台灣黑熊。',
          '牠們胸前有一道醒目的白色新月形斑紋，不僅擅長爬樹游泳，還能沿著季節變化尋找殼斗科堅果與野果。',
          '台灣黑熊吃下果實後，會把種子帶到遙遠的山谷排泄，無形中成了森林最勤勞的「播種高手」。',
          '因此，保護黑熊其實也在保護整座高山森林的健康與豐富物種。',
        ],
        sentencesZhuyin: [
          'ㄗㄞˋ ㄘㄥˊ ㄌㄨㄢˊ ㄉㄧㄝˊ ㄘㄨㄟˋ ˙ㄉㄜ ㄓㄨㄥ ㄧㄤ ㄕㄢ ㄇㄞˋ ㄕㄣ ㄔㄨˋ ㄑㄧ ㄒㄧˊ ˙ㄓㄜ ㄊㄞˊ ㄨㄢ ㄨㄟˊ ㄧ ˙ㄉㄜ ㄩㄢˊ ㄕㄥ ㄒㄩㄥˊ ㄌㄟˋ ㄊㄞˊ ㄨㄢ ㄏㄟ ㄒㄩㄥˊ',
          'ㄊㄚ ˙ㄇㄣ ㄒㄩㄥ ㄑㄧㄢˊ ㄧㄡˇ ㄧ ㄉㄠˋ ㄒㄧㄥˇ ㄇㄨˋ ˙ㄉㄜ ㄅㄞˊ ㄙㄜˋ ㄒㄧㄣ ㄩㄝˋ ㄒㄧㄥˊ ㄅㄢ ㄨㄣˊ ㄅㄨˋ ㄐㄧㄣˇ ㄕㄢˋ ㄔㄤˊ ㄆㄚˊ ㄕㄨˋ ㄧㄡˊ ㄩㄥˇ ㄏㄞˊ ㄋㄥˊ ㄧㄢˊ ˙ㄓㄜ ㄐㄧˋ ㄐㄧㄝˊ ㄅㄧㄢˋ ㄏㄨㄚˋ ㄒㄩㄣˊ ㄓㄠˇ ㄎㄜˊ ㄉㄡˇ ㄎㄜ ㄐㄧㄢ ㄍㄨㄛˇ ㄩˇ ㄧㄝˇ ㄍㄨㄛˇ',
          'ㄊㄞˊ ㄨㄢ ㄏㄟ ㄒㄩㄥˊ ㄔ ㄒㄧㄚˋ ㄍㄨㄛˇ ㄕˊ ㄏㄡˋ ㄏㄨㄟˋ ㄅㄚˇ ㄓㄨㄥˇ ˙ㄗ ㄉㄞˋ ㄉㄠˋ ㄧㄠˊ ㄩㄢˇ ˙ㄉㄜ ㄕㄢ ㄍㄨˇ ㄆㄞˊ ㄒㄧㄝˋ ㄨˊ ㄒㄧㄥˊ ㄓㄨㄥ ㄔㄥˊ ˙ㄌㄜ ㄙㄣ ㄌㄧㄣˊ ㄗㄨㄟˋ ㄑㄧㄣˊ ㄌㄠˊ ˙ㄉㄜ ㄅㄛˋ ㄓㄨㄥˋ ㄍㄠ ㄕㄡˇ',
          'ㄧㄣ ㄘˇ ㄅㄠˇ ㄏㄨˋ ㄏㄟ ㄒㄩㄥˊ ㄑㄧˊ ㄕˊ ㄧㄝˇ ㄗㄞˋ ㄅㄠˇ ㄏㄨˋ ㄓㄥˇ ㄗㄨㄛˋ ㄍㄠ ㄕㄢ ㄙㄣ ㄌㄧㄣˊ ˙ㄉㄜ ㄐㄧㄢˋ ㄎㄤ ㄩˇ ㄈㄥ ㄈㄨˋ ㄨˋ ㄓㄨㄥˇ',
        ],
        englishGist:
          'Deep in Taiwan’s Central Mountain Range, Formosan black bears with white V-shaped chest marks climb, swim, and disperse forest seeds across distant valleys.',
        spotlightVocab: [
          {
            word: '層巒疊翠',
            zhuyin: 'ㄘㄥˊ ㄌㄨㄢˊ ㄉㄧㄝˊ ㄘㄨㄟˋ',
            hint: 'layered green mountain ridges（山峰層層重疊、一片翠綠）',
          },
          {
            word: '播種',
            zhuyin: 'ㄅㄛˋ ㄓㄨㄥˋ',
            hint: 'sow / spread seeds（把種子散布到泥土裡發芽）',
          },
        ],
        questions: [
          {
            id: 'zh-read-p11-g5-te-p2-q1',
            skillTag: '細節閱讀',
            prompt: '台灣黑熊身上最容易辨認的外觀特徵是什麼？',
            choices: [
              '長長尾巴上佈滿金黃色條紋',
              '胸前有白色新月形斑紋',
              '圓圓耳朵上長著兩根白色長羽',
              '四隻寬大腳掌呈現淡淺藍色',
            ],
            correctIndex: 1,
            explanation: '第二句提到台灣黑熊胸前有醒目的白色新月形（V 形）斑紋。',
          },
          {
            id: 'zh-read-p11-g5-te-p2-q2',
            skillTag: '語境理解',
            prompt: '文章為什麼稱台灣黑熊為森林的「播種高手」？',
            choices: [
              '牠會拿小鏟子幫高山農夫翻土種菜',
              '吃果實後把種子帶往遠谷散播',
              '牠常到花叢裡採花蜜順便幫野花授粉',
              '牠喜歡把樹枝折斷堆成整齊小花園',
            ],
            correctIndex: 1,
            explanation: '第三句說明黑熊吃果實並移動到遠處排泄種子，幫助森林植物繁衍更新。',
          },
          {
            id: 'zh-read-p11-g5-te-p2-q3',
            skillTag: '文意推論',
            prompt: '這篇文章最主要想傳達什麼核心觀念？',
            choices: [
              '台灣高山森林裡只要種滿堅果樹就足夠了',
              '黑熊與高山生態緊密相連，護熊即護林',
              '台灣黑熊只有在炎熱夏天才現身平地公園',
              '自然界裡的野生動物完全不必彼此幫忙',
            ],
            correctIndex: 1,
            explanation: '最後一句點明黑熊是森林生態鏈的關鍵成員，保護黑熊能同時維護整個高山森林的健康。',
          },
        ],
      },
    ],
  },
  {
    id: 'zh-read-p11-g5-taiwan-craft',
    subjectId: 'chinese',
    tier: 4,
    title: '台灣工藝與建築',
    shortTag: '小五文化',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
    emblemCollectibleId: 'magic-lantern-bat',
    passages: [
      {
        id: 'zh-read-p11-g5-tc-p1',
        title: '不用鐵釘的木建築',
        titleZhuyin: 'ㄅㄨˋ ㄩㄥˋ ㄊㄧㄝˇ ㄉㄧㄥ ˙ㄉㄜ ㄇㄨˋ ㄐㄧㄢˋ ㄓㄨˊ',
        sentences: [
          '走進台灣古老的寺廟與三合院，抬頭望見繁複精巧的木造屋頂，常讓旅人讚嘆鬼斧神工。',
          '令人不可思議的是，這些支撐百年風雨的巨大橫梁與斗拱，竟然完全沒有使用一根鐵釘！',
          '古代木匠運用「榫卯」原理，在木頭上精準雕出凹凸卡榫，讓木塊彼此咬合並保有彈性。',
          '相較之下，這種富有彈性的結構在地震來臨時能分散搖晃力量，展現了老祖宗驚人的建築智慧。',
        ],
        sentencesZhuyin: [
          'ㄗㄡˇ ㄐㄧㄣˋ ㄊㄞˊ ㄨㄢ ㄍㄨˇ ㄌㄠˇ ˙ㄉㄜ ㄙˋ ㄇㄧㄠˋ ㄩˇ ㄙㄢ ㄏㄜˊ ㄩㄢˋ ㄊㄞˊ ㄊㄡˊ ㄨㄤˋ ㄐㄧㄢˋ ㄈㄢˊ ㄈㄨˋ ㄐㄧㄥ ㄑㄧㄠˇ ˙ㄉㄜ ㄇㄨˋ ㄗㄠˋ ㄨ ㄉㄧㄥˇ ㄔㄤˊ ㄖㄤˋ ㄌㄩˇ ㄖㄣˊ ㄗㄢˋ ㄊㄢˋ ㄍㄨㄟˇ ㄈㄨˇ ㄕㄣˊ ㄍㄨㄥ',
          'ㄌㄧㄥˋ ㄖㄣˊ ㄅㄨˋ ㄎㄜˇ ㄙ ㄧˋ ˙ㄉㄜ ㄕˋ ㄓㄜˋ ㄒㄧㄝ ㄓ ㄔㄥ ㄅㄞˇ ㄋㄧㄢˊ ㄈㄥ ㄩˇ ˙ㄉㄜ ㄐㄩˋ ㄉㄚˋ ㄏㄥˊ ㄌㄧㄤˊ ㄩˇ ㄉㄡˇ ㄍㄨㄥˇ ㄐㄧㄥˋ ㄖㄢˊ ㄨㄢˊ ㄑㄩㄢˊ ㄇㄟˊ ㄧㄡˇ ㄕˇ ㄩㄥˋ ㄧ ㄍㄣ ㄊㄧㄝˇ ㄉㄧㄥ',
          'ㄍㄨˇ ㄉㄞˋ ㄇㄨˋ ㄐㄧㄤˋ ㄩㄣˋ ㄩㄥˋ ㄙㄨㄣˇ ㄇㄠˇ ㄩㄢˊ ㄌㄧˇ ㄗㄞˋ ㄇㄨˋ ˙ㄊㄡ ㄕㄤˋ ㄐㄧㄥ ㄓㄨㄣˇ ㄉㄧㄠ ㄔㄨ ㄠ ㄊㄨˊ ㄎㄚˇ ㄙㄨㄣˇ ㄖㄤˋ ㄇㄨˋ ㄎㄨㄞˋ ㄅㄧˇ ㄘˇ ㄧㄠˇ ㄏㄜˊ ㄅㄧㄥˋ ㄅㄠˇ ㄧㄡˇ ㄊㄢˊ ㄒㄧㄥˋ',
          'ㄒㄧㄤ ㄐㄧㄠˋ ㄓ ㄒㄧㄚˋ ㄓㄜˋ ㄓㄨㄥˇ ㄈㄨˋ ㄧㄡˇ ㄊㄢˊ ㄒㄧㄥˋ ˙ㄉㄜ ㄐㄧㄝˊ ㄍㄡˋ ㄗㄞˋ ㄉㄧˋ ㄓㄣˋ ㄌㄞˊ ㄌㄧㄣˊ ㄕˊ ㄋㄥˊ ㄈㄣ ㄙㄢˋ ㄧㄠˊ ㄏㄨㄤˋ ㄌㄧˋ ㄌㄧㄤˋ ㄓㄢˇ ㄒㄧㄢˋ ˙ㄌㄜ ㄌㄠˇ ㄗㄨˇ ㄗㄨㄥ ㄐㄧㄥ ㄖㄣˊ ˙ㄉㄜ ㄐㄧㄢˋ ㄓㄨˊ ㄓˋ ㄏㄨㄟˋ',
        ],
        englishGist:
          'Traditional Taiwanese temples and courtyards stand for centuries without iron nails, using interlocking mortise-and-tenon woodwork that flexes to absorb earthquakes.',
        spotlightVocab: [
          {
            word: '鬼斧神工',
            zhuyin: 'ㄍㄨㄟˇ ㄈㄨˇ ㄕㄣˊ ㄍㄨㄥ',
            hint: 'extraordinary craftsmanship（精巧絕妙到像神仙雕造）',
          },
          {
            word: '榫卯',
            zhuyin: 'ㄙㄨㄣˇ ㄇㄠˇ',
            hint: 'mortise-and-tenon joinery（凹凸互相卡緊的木工接合技術）',
          },
        ],
        questions: [
          {
            id: 'zh-read-p11-g5-tc-p1-q1',
            skillTag: '細節閱讀',
            prompt: '古代木匠不用鐵釘，是靠什麼技術把木頭屋頂牢牢接在一起？',
            choices: [
              '塗上厚厚天然膠水把全部橫梁黏起來',
              '凹凸互相咬合的「榫卯」結構',
              '拿粗麻草繩一圈一圈緊綁在屋瓦上面',
              '把強力磁鐵藏在木頭內部讓彼此吸引',
            ],
            correctIndex: 1,
            explanation: '第三句清楚說明木匠在木頭上雕出凹凸卡榫，運用「榫卯」原理彼此咬合。',
          },
          {
            id: 'zh-read-p11-g5-tc-p1-q2',
            skillTag: '文意推論',
            prompt: '為什麼富有彈性的榫卯木造結構特別適合地震頻繁的台灣？',
            choices: [
              '地震時能靈活分散搖晃不易斷裂',
              '因為實心木頭比鋼鐵重十倍完全不會動',
              '因為這類木建築隨時能搬到海面上漂浮',
              '因為省下鐵釘就能讓廟宇屋頂夜裡發光',
            ],
            correctIndex: 0,
            explanation: '第四句指出，有彈性的卡榫結構在地震發生時能分散搖晃力量，減少建築受損。',
          },
          {
            id: 'zh-read-p11-g5-tc-p1-q3',
            skillTag: '成語運用',
            prompt: '文中第一句說旅人讚嘆木造屋頂「鬼斧神工」，代表旅人的感受是什麼？',
            choices: [
              '覺得古老屋頂長相很可怕所以不敢走進去',
              '佩服木雕與結構工藝精巧絕倫',
              '誤以為這是昨天才用最新機器壓印出來的',
              '擔心屋頂作工太過簡陋一下大雨就會漏水',
            ],
            correctIndex: 1,
            explanation: '「鬼斧神工」用來極力讚美工藝或自然奇觀精巧神奇。',
          },
        ],
      },
      {
        id: 'zh-read-p11-g5-tc-p2',
        title: '手作鹿港花燈',
        titleZhuyin: 'ㄕㄡˇ ㄗㄨㄛˋ ㄌㄨˋ ㄍㄤˇ ㄏㄨㄚ ㄉㄥ',
        sentences: [
          '在歷史悠久的鹿港小鎮裡，老藝師堅持按部就班，用細長桂竹剖成薄竹篾編織燈籠骨架。',
          '接著他細心繃上素白棉布，再提筆彩繪祥雲、鯉魚與吉祥祝賀語，每一筆都熟能生巧。',
          '為了讓傳統工藝走進年輕世代，藝師沒有墨守成規，反而設計出小巧的親子彩繪體驗課。',
          '夜幕低垂時，一盞盞暖黃花燈亮起，不只照亮古街紅磚牆，更串起代代相傳的文化記憶。',
        ],
        sentencesZhuyin: [
          'ㄗㄞˋ ㄌㄧˋ ㄕˇ ㄧㄡ ㄐㄧㄡˇ ˙ㄉㄜ ㄌㄨˋ ㄍㄤˇ ㄒㄧㄠˇ ㄓㄣˋ ㄌㄧˇ ㄌㄠˇ ㄧˋ ㄕ ㄐㄧㄢ ㄔˊ ㄢˋ ㄅㄨˋ ㄐㄧㄡˋ ㄅㄢ ㄩㄥˋ ㄒㄧˋ ㄔㄤˊ ㄍㄨㄟˋ ㄓㄨˊ ㄆㄡˇ ㄔㄥˊ ㄅㄠˊ ㄓㄨˊ ㄇㄧㄝˋ ㄅㄧㄢ ㄓ ㄉㄥ ˙ㄌㄨㄥ ㄍㄨˇ ㄐㄧㄚˋ',
          'ㄐㄧㄝ ˙ㄓㄜ ㄊㄚ ㄒㄧˋ ㄒㄧㄣ ㄅㄥ ㄕㄤˋ ㄙㄨˋ ㄅㄞˊ ㄇㄧㄢˊ ㄅㄨˋ ㄗㄞˋ ㄊㄧˊ ㄅㄧˇ ㄘㄞˇ ㄏㄨㄟˋ ㄒㄧㄤˊ ㄩㄣˊ ㄌㄧˇ ㄩˊ ㄩˇ ㄐㄧˊ ㄒㄧㄤˊ ㄓㄨˋ ㄏㄜˋ ㄩˇ ㄇㄟˇ ㄧ ㄅㄧˇ ㄉㄡ ㄕㄨˊ ㄋㄥˊ ㄕㄥ ㄑㄧㄠˇ',
          'ㄨㄟˋ ˙ㄌㄜ ㄖㄤˋ ㄔㄨㄢˊ ㄊㄨㄥˇ ㄍㄨㄥ ㄧˋ ㄗㄡˇ ㄐㄧㄣˋ ㄋㄧㄢˊ ㄑㄧㄥ ㄕˋ ㄉㄞˋ ㄧˋ ㄕ ㄇㄟˊ ㄧㄡˇ ㄇㄛˋ ㄕㄡˇ ㄔㄥˊ ㄍㄨㄟ ㄈㄢˇ ㄦˊ ㄕㄜˋ ㄐㄧˋ ㄔㄨ ㄒㄧㄠˇ ㄑㄧㄠˇ ˙ㄉㄜ ㄑㄧㄣ ㄗˇ ㄘㄞˇ ㄏㄨㄟˋ ㄊㄧˇ ㄧㄢˋ ㄎㄜˋ',
          'ㄧㄝˋ ㄇㄨˋ ㄉㄧ ㄔㄨㄟˊ ㄕˊ ㄧ ㄓㄢˇ ㄓㄢˇ ㄋㄨㄢˇ ㄏㄨㄤˊ ㄏㄨㄚ ㄉㄥ ㄌㄧㄤˋ ㄑㄧˇ ㄅㄨˋ ㄓˇ ㄓㄠˋ ㄌㄧㄤˋ ㄍㄨˇ ㄐㄧㄝ ㄏㄨㄥˊ ㄓㄨㄢ ㄑㄧㄤˊ ㄍㄥˋ ㄔㄨㄢˋ ㄑㄧˇ ㄉㄞˋ ㄉㄞˋ ㄒㄧㄤ ㄔㄨㄢˊ ˙ㄉㄜ ㄨㄣˊ ㄏㄨㄚˋ ㄐㄧˋ ㄧˋ',
        ],
        englishGist:
          'In historic Lukang, a master lantern maker weaves bamboo frames by hand yet innovates with family painting workshops to keep tradition shining for new generations.',
        spotlightVocab: [
          {
            word: '按部就班',
            zhuyin: 'ㄢˋ ㄅㄨˋ ㄐㄧㄡˋ ㄅㄢ',
            hint: 'step by step methodically（照著工序一步步踏實製作）',
          },
          {
            word: '墨守成規',
            zhuyin: 'ㄇㄛˋ ㄕㄡˇ ㄔㄥˊ ㄍㄨㄟ',
            hint: 'cling rigidly to old habits（死守舊規矩不懂創新變通）',
          },
        ],
        questions: [
          {
            id: 'zh-read-p11-g5-tc-p2-q1',
            skillTag: '細節閱讀',
            prompt: '鹿港老藝師製作傳統燈籠骨架時，使用的是哪一種材料？',
            choices: ['彩色塑膠長吸管', '桂竹剖成薄竹篾', '粗鐵絲網和水泥', '厚紙箱與寬膠帶'],
            correctIndex: 1,
            explanation: '第一句寫道：「用細長桂竹剖成薄竹篾編織燈籠骨架」。',
          },
          {
            id: 'zh-read-p11-g5-tc-p2-q2',
            skillTag: '成語運用',
            prompt: '文中說藝師「沒有墨守成規」，具體是指他做了什麼創新嘗試？',
            choices: [
              '決定從此封筆不再製作任何手繪燈籠',
              '把傳統花燈改成完全不會發光的模型',
              '推出親子彩繪課讓年輕人親近工藝',
              '禁止外地旅客走進鹿港古街欣賞花燈',
            ],
            correctIndex: 2,
            explanation: '第三句指出藝師設計了親子彩繪體驗課，用創新方式傳承傳統工藝。',
          },
          {
            id: 'zh-read-p11-g5-tc-p2-q3',
            skillTag: '文意推論',
            prompt: '從最後一句「不只照亮古街紅磚牆，更串起代代相傳的文化記憶」，可以體會到什麼？',
            choices: [
              '花燈兼具照明並承載文化傳承',
              '鹿港古街上的紅磚牆在白天完全看不到',
              '只有從小住鹿港的人才能學會彩繪燈籠',
              '傳統花燈必須裝上藍色燈泡才能夠發亮',
            ],
            correctIndex: 0,
            explanation: '作者透過暖黃燈光象徵文化傳承，表現傳統工藝跨越世代的溫暖價值。',
          },
        ],
      },
    ],
  },
];
