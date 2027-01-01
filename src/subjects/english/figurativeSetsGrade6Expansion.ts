import type { FigurativeQuestSet } from './figurativeTypes';

/**
 * Wave 3 — Grade 6 (tier: 5) Figurative Language & Poetics Expansion — 3 sets / 15 Qs.
 * Covers:
 * 1. Onomatopoeia & Sound Imagery
 * 2. Puns & Clever Wordplay
 * 3. Rhyme Scheme & Poetic Meter
 * Split into dedicated leaf chunk `subject-english-g6-exp`.
 */
export const GRADE6_FIGURATIVE_EXPANSION: FigurativeQuestSet[] = [
  // ═══════════ 1. ONOMATOPOEIA & SOUND IMAGERY ═══════════
  {
    id: 'en-fig-g6-onomatopoeia',
    tier: 5,
    category: 'hyperbole-alliteration',
    categoryTag: 'Onomatopoeia',
    title: 'Onomatopoeia & Soundscapes',
    subtitle: 'Hear how sound-imitating words bring vivid energy to stories and poems',
    emblemCollectibleId: 'dragonboat-paddle-otter',
    accentHex: '#0284C7',
    bgHex: '#F0F9FF',
    questions: [
      {
        id: 'en-fig-g6e-1-q1',
        emoji: '🌧️',
        passage:
          'Raindrops pattered on the tin awning while a distant rumble rolled across the mountain valley.',
        question: 'Which two words in this sentence are examples of onomatopoeia?',
        spokenText:
          'Raindrops pattered on the tin awning while a distant rumble rolled across the mountain valley.',
        choices: [
          'pattered and rumble',
          'tin and mountain',
          'awning and valley',
          'across and distant',
        ],
        correctIndex: 0,
        explanationEn:
          '"Pattered" imitates light, rapid taps of rain, and "rumble" mimics the low rolling sound of thunder.',
        explanationZh:
          '「擬聲詞（Onomatopoeia）」直接摹擬真實世界的聲音：pattered 模擬雨滴輕敲，rumble 模擬遠方隆隆雷聲！',
      },
      {
        id: 'en-fig-g6e-1-q2',
        emoji: '🍳',
        passage:
          'As soon as Grandma poured the scallion pancake batter into the cast-iron skillet, it let out a cheerful sizzle.',
        question: 'Why did the author choose the onomatopoeia "sizzle" instead of writing "made a noise"?',
        highlightPhrase: 'cheerful sizzle',
        spokenText:
          'As soon as Grandma poured the scallion pancake batter into the cast-iron skillet, it let out a cheerful sizzle.',
        choices: [
          'To show the kitchen stove had been turned off completely for the morning',
          'To let readers hear the hot oil crisping the batter',
          'To compare the golden pancake to a small sleeping kitchen kitten',
          'To prove that Grandma strongly dislikes cooking savory breakfasts',
        ],
        correctIndex: 1,
        explanationEn:
          '"Sizzle" immediately creates a sensory sound image of hot oil and crispy edges, far richer than a vague phrase like "made a noise."',
        explanationZh:
          'sizzle（滋滋作響）能讓讀者立刻「聽見」熱鍋煎蔥油餅的焦香感官畫面，比平淡寫「發出聲音」生動許多！',
      },
      {
        id: 'en-fig-g6e-1-q3',
        emoji: '🐝',
        passage:
          'Bumblebees hummed lazily among the lavender blossoms, and dry oak leaves rustled whenever a breeze drifted past.',
        question: 'What mood do the sound words "hummed" and "rustled" create in this passage?',
        highlightPhrase: 'hummed lazily',
        spokenText:
          'Bumblebees hummed lazily among the lavender blossoms, and dry oak leaves rustled whenever a breeze drifted past.',
        choices: [
          'A frantic, noisy emergency in a busy city',
          'A terrifying horror scene during a blizzard',
          'A calm, gentle afternoon outdoors in nature',
          'A loud stadium celebration after a championship',
        ],
        correctIndex: 2,
        explanationEn:
          'Soft, gentle sound words like "hummed" and "rustled" match the slow, peaceful mood of a breezy garden.',
        explanationZh:
          '輕柔的擬聲詞 hummed（嗡嗡低鳴）與 rustled（沙沙作響）能精準營造寧靜愜意的午後花園氛圍。',
      },
      {
        id: 'en-fig-g6e-1-q4',
        emoji: '🚪',
        passage:
          'In the hushed attic, a loose floorboard creaked beneath Noah’s sneaker, and an old shutter banged against the frame.',
        question: 'How does the contrast between "creaked" and "banged" build suspense?',
        highlightPhrase: 'banged against the frame',
        spokenText:
          'In the hushed attic, a loose floorboard creaked beneath Noah’s sneaker, and an old shutter banged against the frame.',
        choices: [
          'It shows Noah is secretly planning a joyful surprise birthday party',
          'It shifts from an eerie sound to a sudden startle',
          'It explains step-by-step how skilled carpenters repair wooden roofs',
          'It proves the entire upstairs attic is built completely soundproof',
        ],
        correctIndex: 1,
        explanationEn:
          'Pairing a slow, drawn-out "creaked" with a sudden, loud "banged" makes the reader jump right along with Noah.',
        explanationZh:
          '先用緩慢刺耳的 creaked（嘎吱聲）鋪陳緊張，再接上突如其來的 banged（砰然巨響），製造出強烈的懸疑驚嚇感！',
      },
      {
        id: 'en-fig-g6e-1-q5',
        emoji: '💧',
        passage:
          'Great descriptive writers choose specific sound words (onomatopoeia) so readers can hear a lively scene instead of only being told about it.',
        question: 'Which sentence uses onomatopoeia most effectively to describe a summer night market?',
        highlightPhrase: 'specific sound words (onomatopoeia)',
        spokenText:
          'Great descriptive writers choose specific sound words so readers can hear a lively scene. Which sentence uses onomatopoeia most effectively to describe a summer night market?',
        choices: [
          'Hundreds of cheerful families strolled slowly down the bright neon street buying tasty evening snacks.',
          'The popular neighborhood night market stayed open for hungry visitors until eleven every weekend.',
          'Ice clinked in boba cups while spatulas clattered on hot woks.',
          'Rows of glowing red paper lanterns looked remarkably colorful hanging high above the busy crosswalk.',
        ],
        correctIndex: 2,
        explanationEn:
          '"Clinked" and "clattered" directly imitate the lively metallic and icy sounds of a bustling Taiwan night market.',
        explanationZh:
          'clinked（叮噹作響）與 clattered（鏗鏘碰撞）都是鮮明的擬聲詞，讓台灣夜市的熱鬧聲響躍然紙上！',
      },
    ],
  },

  // ═══════════ 2. PUNS & CLEVER WORDPLAY ═══════════
  {
    id: 'en-fig-g6-puns-wordplay',
    tier: 5,
    category: 'idiom',
    categoryTag: 'Puns & Wordplay',
    title: 'Puns & Wordplay Workshop',
    subtitle: 'Decode double meanings, homophones, and witty literary wordplay',
    emblemCollectibleId: 'valentine-choco-bear',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
    questions: [
      {
        id: 'en-fig-g6e-2-q1',
        emoji: '🚲',
        passage:
          'Why couldn’t the bicycle stand up by itself on the playground? Because it was two-tired!',
        question: 'How does the pun "two-tired" create humor?',
        highlightPhrase: 'two-tired',
        spokenText:
          'Why couldn’t the bicycle stand up by itself on the playground? Because it was two-tired!',
        choices: [
          'It plays on the sound-alike phrases "two-tired" (two wheels) and "too tired" (exhausted)',
          'It exaggerates how tall a bicycle frame can grow',
          'It compares a bicycle to a roaring thunderstorm',
          'It gives a bicycle human fingers to ride a scooter',
        ],
        correctIndex: 0,
        explanationEn:
          'A pun twists words that sound alike or have two meanings: a bike has "two tires" (two-tired), which sounds identical to "too tired"!',
        explanationZh:
          '「雙關語（Pun）」利用同音或一詞多義製造趣味：腳踏車有兩個輪胎（two-tired），念起來剛好跟「太累了（too tired）」完全同音！',
      },
      {
        id: 'en-fig-g6e-2-q2',
        emoji: '⏰',
        passage:
          'When our teacher hung a thrifted antique clock on the wall, Maya grinned and said, "That’s truly a second-hand clock!"',
        question: 'What are the two meanings hidden inside the pun "second-hand clock"?',
        highlightPhrase: 'second-hand clock',
        spokenText:
          'When our teacher hung a thrifted antique clock on the wall, Maya grinned and said, That is truly a second-hand clock!',
        choices: [
          'A clock made of paper and a clock powered by sunlight',
          'A used clock AND a clock with a hand that counts seconds',
          'A clock placed in second grade AND a clock held by two students',
          'A clock that chimes twice AND a clock that never stops ticking',
        ],
        correctIndex: 1,
        explanationEn:
          '"Second-hand" can mean previously owned (thrifted/used) OR literally having a "second hand" pointing to the seconds!',
        explanationZh:
          'second-hand 一語雙關：既可以指「二手的」，字面上又剛好是指時鐘上有「秒針（second hand）」！',
      },
      {
        id: 'en-fig-g6e-2-q3',
        emoji: '📐',
        passage:
          'Our math club poster joked: "Without geometry, life would be pointless!"',
        question: 'Which word carries the double meaning in this math pun?',
        spokenText:
          'Our math club poster joked: Without geometry, life would be pointless!',
        choices: [
          'without',
          'geometry',
          'pointless',
          'life',
        ],
        correctIndex: 2,
        explanationEn:
          '"Pointless" means both "having no meaning or purpose" and literally "having no geometric points"!',
        explanationZh:
          'pointless 同時有「毫無意義的」以及幾何學字面「沒有『點（point）』的」雙重意思，是經典的數學雙關語！',
      },
      {
        id: 'en-fig-g6e-2-q4',
        emoji: '📖',
        passage:
          'In the library mural, a cheerful owl wore sunglasses and held a banner reading: "A good book is always read—even when its cover is blue!"',
        question: 'Which pair of homophones powers this library pun?',
        spokenText:
          'A good book is always read—even when its cover is blue!',
        choices: [
          'owl (the wise bird) / all (every single one)',
          'book (a bound volume) / brook (a small stream)',
          'cover (the outer jacket) / clover (a wild plant)',
          'read (past participle) / red (the color)',
        ],
        correctIndex: 3,
        explanationEn:
          'The past participle "read" sounds exactly like the color "red", creating a playful contrast with a "blue" cover!',
        explanationZh:
          '這裡玩的是同音雙關：read 的過去分詞念起來跟紅色（red）一樣，所以就算封面是藍色，好書也永遠會被「讀（read / red）」！',
      },
      {
        id: 'en-fig-g6e-2-q5',
        emoji: '🌊',
        passage:
          'At the aquarium gift shop, a sign above the plush otters read: "You are otterly amazing!"',
        question: 'What word is "otterly" playfully standing in for?',
        highlightPhrase: 'otterly amazing',
        spokenText:
          'At the aquarium gift shop, a sign above the plush otters read: You are otterly amazing!',
        choices: [
          'utterly (completely)',
          'ordinarily (usually)',
          'outer (outside)',
          'awkwardly (clumsily)',
        ],
        correctIndex: 0,
        explanationEn:
          '"Otterly" swaps in the animal "otter" for the similar-sounding adverb "utterly" ("completely").',
        explanationZh:
          'otterly 把水獺（otter）巧妙替換進音近的副詞 utterly（完全地、徹底地），成為可愛的水族館招牌雙關！',
      },
    ],
  },

  // ═══════════ 3. RHYME SCHEME & POETIC METER ═══════════
  {
    id: 'en-fig-g6-rhyme-meter',
    tier: 5,
    category: 'mixed',
    categoryTag: 'Rhyme & Meter',
    title: 'Rhyme Scheme & Poetic Rhythm',
    subtitle: 'Label ABAB / AABB rhyme patterns, stanzas, and steady poetic beats',
    emblemCollectibleId: 'thanksgiving-maple-fox',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    questions: [
      {
        id: 'en-fig-g6e-3-q1',
        emoji: '🎵',
        passage:
          'Golden lanterns light the street, (line 1) / Drummers keep a steady beat, (line 2) / Paper dragons twist and soar, (line 3) / Cheering crowds ask for one more. (line 4)',
        question: 'What is the rhyme scheme of this four-line stanza?',
        highlightPhrase: 'light the street',
        spokenText:
          'Golden lanterns light the street, Drummers keep a steady beat, Paper dragons twist and soar, Cheering crowds ask for one more.',
        choices: [
          'AABB',
          'ABAB',
          'ABBA',
          'ABCB',
        ],
        correctIndex: 0,
        explanationEn:
          'Lines 1 & 2 rhyme ("street / beat" = A, A) and lines 3 & 4 rhyme ("soar / more" = B, B), forming an AABB couplet pattern!',
        explanationZh:
          '判斷韻腳（Rhyme Scheme）要看每行最後一個字：street/beat 同韻標為 A、A，soar/more 同韻標為 B、B，所以是 AABB！',
      },
      {
        id: 'en-fig-g6e-3-q2',
        emoji: '⛵',
        passage:
          'The harbor mist begins to lift, (line 1) / Bright sailboats glide across the bay, (line 2) / Across the blue the seagulls drift, (line 3) / To greet a crisp and sunny day. (line 4)',
        question: 'Which rhyme scheme pattern does this stanza follow?',
        highlightPhrase: 'begins to lift',
        spokenText:
          'The harbor mist begins to lift, Bright sailboats glide across the bay, Across the blue the seagulls drift, To greet a crisp and sunny day.',
        choices: [
          'AABB',
          'ABAB',
          'AAAA',
          'ABCD',
        ],
        correctIndex: 1,
        explanationEn:
          'Alternating lines rhyme ("lift / drift" = A, "bay / day" = B), creating the classic ABAB alternating rhyme scheme.',
        explanationZh:
          '第 1、3 行（lift / drift）押 A 韻，第 2、4 行（bay / day）押 B 韻，這種交錯押韻就是經典的 ABAB 韻式！',
      },
      {
        id: 'en-fig-g6e-3-q3',
        emoji: '🥁',
        passage:
          'Read aloud and tap the stressed syllables: "The SIL-ver MOON was SHIN-ing BRIGHT / a-BOVE the HAR-bor IN the NIGHT."',
        question: 'What poetic element are you hearing when unstressed and stressed syllables alternate like a heartbeat (da-DUM da-DUM)?',
        highlightPhrase: 'The SIL-ver MOON was SHIN-ing BRIGHT',
        spokenText:
          'The silver moon was shining bright, above the harbor in the night.',
        choices: [
          'Plot conflict',
          'Stage directions',
          'Poetic meter (rhythm)',
          'Glossary footnote',
        ],
        correctIndex: 2,
        explanationEn:
          'The regular pattern of unstressed and stressed beats (da-DUM da-DUM) is called poetic meter—specifically iambic rhythm!',
        explanationZh:
          '輕重音規律交替（da-DUM da-DUM，像心跳般）的節拍稱為「詩歌格律／節奏（Poetic Meter）」，這正是英文詩抑揚格的魅力！',
      },
      {
        id: 'en-fig-g6e-3-q4',
        emoji: '🌸',
        passage:
          'Cool mountain breezes (5 syllables) / Sweep across pink cherry blooms (7 syllables) / Petals dance like snow (5 syllables)',
        question: 'Which traditional poetic form follows this 5–7–5 syllable structure without needing end rhymes?',
        highlightPhrase: '(5 syllables)',
        spokenText:
          'Cool mountain breezes, sweep across pink cherry blooms, petals dance like snow.',
        choices: [
          'A limerick',
          'A ballad',
          'A sonnet',
          'A haiku',
        ],
        correctIndex: 3,
        explanationEn:
          'A haiku is a three-line nature poem built on a 5–7–5 syllable rhythm rather than rhyming endings.',
        explanationZh:
          '三行分別為 5、7、5 個音節、不強求押韻且常描寫自然四季的詩體，正是「俳句（Haiku）」！',
      },
      {
        id: 'en-fig-g6e-3-q5',
        emoji: '✨',
        passage:
          'Once upon a midnight dreary, while I pondered, weak and weary...',
        question: 'Notice how "dreary" and "weary" rhyme INSIDE the very same line. What is this poetic technique called?',
        highlightPhrase: 'midnight dreary',
        spokenText:
          'Once upon a midnight dreary, while I pondered, weak and weary.',
        choices: [
          'Internal rhyme',
          'Free verse',
          'Allusion',
          'Onomatopoeia',
        ],
        correctIndex: 0,
        explanationEn:
          'When rhyming words appear within a single line of poetry (instead of only at line endings), it is called internal rhyme!',
        explanationZh:
          '押韻詞不出現在行尾，而是出現在「同一行詩句內部（dreary / weary）」，這叫做「行內韻（Internal Rhyme）」！',
      },
    ],
  },
];
