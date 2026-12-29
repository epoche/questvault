import type { FigurativeQuestSet } from './figurativeTypes';

/**
 * Grade 6 (Middle School Bridge, tier: 5) Figurative Language & Literary Analysis Sets — 3 sets / 15 Qs.
 * Covers CCSS RL.6.4 & L.6.5: extended metaphors, symbolism, connotation/tone, mythic allusions, and irony.
 * Every question pairs a clear English explanation with a Taiwan Traditional Chinese bridge note.
 * Split into dedicated leaf chunk `subject-english-grade6`.
 */
export const GRADE6_FIGURATIVE_SETS: FigurativeQuestSet[] = [
  // ═══════════ 1. EXTENDED METAPHORS & SYMBOLISM ═══════════
  {
    id: 'en-fig-g6-01',
    tier: 5,
    category: 'metaphor',
    categoryTag: 'Extended Metaphor',
    title: 'Extended Metaphors & Symbolism',
    subtitle: 'Trace sustained metaphors and literary symbols across sixth-grade passages',
    emblemCollectibleId: 'critter-moon-owl',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    questions: [
      {
        id: 'en-fig-g6-01-q1',
        emoji: '⛵',
        passage:
          'Sixth grade is an uncharted sea: some mornings bring smooth tailwinds, while tricky math tests roll in like sudden squalls—yet every storm teaches you how to steer.',
        question: 'What is the extended metaphor comparing sixth grade to?',
        highlightPhrase: 'an uncharted sea',
        spokenText:
          'Sixth grade is an uncharted sea: some mornings bring smooth tailwinds, while tricky math tests roll in like sudden squalls—yet every storm teaches you how to steer.',
        choices: [
          'An ocean voyage where challenges help you grow into a skilled navigator',
          'A swimming race inside an indoor school pool',
          'A geography quiz solely about Pacific islands',
          'A leaky rowboat that cannot survive rain',
        ],
        correctIndex: 0,
        explanationEn:
          'An extended metaphor carries one comparison across multiple phrases ("uncharted sea", "tailwinds", "squalls", "steer") to show how challenges build resilience.',
        explanationZh:
          '「延伸隱喻（Extended Metaphor）」會把同一個比喻貫穿整段（未知海域、順風、驟雨、掌舵），生動展現六年級在風浪中學會駕馭挑戰的成長！',
      },
      {
        id: 'en-fig-g6-01-q2',
        emoji: '🌉',
        passage:
          'Learning a second language builds bridges across oceans that no airplane alone could ever cross.',
        question: 'What do "bridges" symbolize in this sentence?',
        highlightPhrase: 'builds bridges across oceans',
        spokenText:
          'Learning a second language builds bridges across oceans that no airplane alone could ever cross.',
        choices: [
          'Steel highways engineered over the Pacific Ocean',
          'Deep human understanding and friendships between cultures',
          'Expensive airline tickets to visit other continents',
          'Tall towers used to broadcast radio signals',
        ],
        correctIndex: 1,
        explanationEn:
          'Here, "bridges" symbolize meaningful connections and empathy between people from different cultures and languages.',
        explanationZh:
          '這裡的「橋梁（bridges）」象徵跨越文化與語言的心靈連結與友誼，不只是實體的鋼鐵大橋。',
      },
      {
        id: 'en-fig-g6-01-q3',
        emoji: '🕯️',
        passage:
          'When Maya hesitated before her first violin solo, her grandmother tucked an old brass compass into her pocket—not to find north, but to remind her she always knew her own true direction.',
        question: 'What does the brass compass symbolize in this story?',
        highlightPhrase: 'old brass compass',
        spokenText:
          'When Maya hesitated before her first violin solo, her grandmother tucked an old brass compass into her pocket—not to find north, but to remind her she always knew her own true direction.',
        choices: [
          'Inner confidence and staying true to yourself during nervous moments',
          'Getting lost inside a gigantic concert hall',
          'Selling antique metal instruments at a market',
          'Studying magnetism for next week’s physics lab',
        ],
        correctIndex: 0,
        explanationEn:
          'A literary symbol is a real object that carries a deeper emotional meaning; the compass represents Maya’s inner confidence and sense of purpose.',
        explanationZh:
          '文學裡的「象徵（Symbolism）」讓實體物品代表深層意義：這枚舊銅羅盤象徵內心的定力與自信，提醒瑪雅相信自己的方向。',
      },
      {
        id: 'en-fig-g6-01-q4',
        emoji: '🎼',
        passage:
          'Our classroom science project was a symphony: Leo wrote the code like steady percussion, Ava painted the charts in bright brass notes, and Sam’s presentation tied every melody together.',
        question: 'Why does the author compare the group project to a symphony?',
        highlightPhrase: 'was a symphony',
        spokenText:
          'Our classroom science project was a symphony: Leo wrote the code like steady percussion, Ava painted the charts in bright brass notes, and Sam’s presentation tied every melody together.',
        choices: [
          'Because their science experiment measured loud drum volumes',
          'To show each teammate’s different talent blended in harmony for one great result',
          'Because the teacher required everyone to play an instrument during class',
          'To hint that the group argued loudly while building the poster',
        ],
        correctIndex: 1,
        explanationEn:
          'Comparing each teammate to an orchestra section shows how distinct skills work in harmony to create something greater together.',
        explanationZh:
          '把小組合作比喻成一首「交響樂（symphony）」，精準展現每位夥伴各展所長、彼此和諧配合的默契！',
      },
      {
        id: 'en-fig-g6-01-q5',
        emoji: '🌱',
        passage:
          'Kind words are quiet seeds: you rarely hear them sprout on Monday, yet by spring they can turn a lonely hallway into a blooming garden.',
        question: 'What idea does the extended metaphor of "seeds" and "garden" highlight?',
        highlightPhrase: 'quiet seeds',
        spokenText:
          'Kind words are quiet seeds: you rarely hear them sprout on Monday, yet by spring they can turn a lonely hallway into a blooming garden.',
        choices: [
          'Small acts of kindness grow steadily over time to transform a whole community',
          'Students should plant flower boxes inside school lockers',
          'Kind words work only during warm spring weather',
          'Seeds make loud popping sounds whenever they sprout',
        ],
        correctIndex: 0,
        explanationEn:
          'Comparing kind words to seeds emphasizes that encouragement may seem tiny at first, yet grows quietly into lasting warmth.',
        explanationZh:
          '把善意的話語比作「安靜的種子」，強調小小的鼓勵雖然當下不張揚，卻會在時間裡慢慢發芽，讓整條走廊開出溫暖的花園。',
      },
    ],
  },

  // ═══════════ 2. TONE, CONNOTATION & NUANCE ═══════════
  {
    id: 'en-fig-g6-02',
    tier: 5,
    category: 'context-clues',
    categoryTag: 'Tone & Connotation',
    title: 'Tone, Connotation & Nuance',
    subtitle: 'Distinguish positive, neutral, and negative word shades in Grade 6 texts',
    emblemCollectibleId: 'critter-crystal-fox',
    accentHex: '#0D9488',
    bgHex: '#F0FDFA',
    questions: [
      {
        id: 'en-fig-g6-02-q1',
        emoji: '🔍',
        passage:
          'Sentence A: "Elena is deeply inquisitive about how clockwork gears spin." Sentence B: "Elena is nosy about everyone’s notebook."',
        question: 'Both "inquisitive" and "nosy" mean "curious," so how do their connotations differ?',
        highlightPhrase: 'inquisitive',
        spokenText:
          'Sentence A: Elena is deeply inquisitive about how clockwork gears spin. Sentence B: Elena is nosy about everyone’s notebook.',
        choices: [
          '"Inquisitive" sounds admiring and eager to learn, while "nosy" sounds rude and meddling',
          '"Nosy" sounds polite and scholarly, while "inquisitive" sounds impolite',
          'Both words have the exact same negative feeling',
          '"Inquisitive" means sleepy, while "nosy" means loud',
        ],
        correctIndex: 0,
        explanationEn:
          'Connotation is the emotional shade behind a word: "inquisitive" carries a positive, bright-minded tone, whereas "nosy" carries a negative tone.',
        explanationZh:
          '「字詞聯想色彩（Connotation）」決定語氣！inquisitive 帶有正面求知慾的讚美感，而 nosy 則帶有愛打聽隱私的負面語氣。',
      },
      {
        id: 'en-fig-g6-02-q2',
        emoji: '💰',
        passage:
          'Rather than buying flashy gadgets, Grandma was wonderfully thrifty—saving spare jars for wildflowers and baking bread from scratch.',
        question: 'Why did the author choose "thrifty" instead of "stingy"?',
        highlightPhrase: 'thrifty',
        spokenText:
          'Rather than buying flashy gadgets, Grandma was wonderfully thrifty—saving spare jars for wildflowers and baking bread from scratch.',
        choices: [
          '"Thrifty" praises wise, resourceful saving, whereas "stingy" sounds selfish and unkind',
          '"Thrifty" means Grandma never bought groceries for anyone',
          '"Stingy" is a synonym for cheerful and artistic',
          'Both words describe spending money carelessly',
        ],
        correctIndex: 0,
        explanationEn:
          'Both words describe careful spending, yet "thrifty" celebrates smart stewardship while "stingy" criticizes selfishness.',
        explanationZh:
          'thrifty 是褒義的「節儉有智慧」，而 stingy 是貶義的「小氣吝嗇」——選字立刻決定作者對人物的態度！',
      },
      {
        id: 'en-fig-g6-02-q3',
        emoji: '🏡',
        passage:
          'Even though the attic bedroom had low slanted beams, string lights and woven quilts made it feel wonderfully snug rather than cramped.',
        question: 'What contrast is the author drawing between "snug" and "cramped"?',
        highlightPhrase: 'snug rather than cramped',
        spokenText:
          'Even though the attic bedroom had low slanted beams, string lights and woven quilts made it feel wonderfully snug rather than cramped.',
        choices: [
          '"Cramped" means giant and airy, while "snug" means freezing cold',
          'Both words describe a huge palace ballroom',
          '"Snug" suggests cozy comfort in a small space, while "cramped" suggests uncomfortable crowding',
          '"Snug" means noisy, while "cramped" means quiet',
        ],
        correctIndex: 2,
        explanationEn:
          'Two words can describe the exact same physical size while creating totally opposite moods: cozy "snug" vs. uncomfortable "cramped".',
        explanationZh:
          '同樣形容空間不大，snug 帶來溫暖舒適的幸福感，cramped 卻給人擁擠喘不過氣的壓迫感！',
      },
      {
        id: 'en-fig-g6-02-q4',
        emoji: '🦁',
        passage:
          'When our first bridge model collapsed, Coach smiled: "Good engineers are persistent—not stubborn. Keep your goal, yet stay willing to rethink the design!"',
        question: 'According to Coach, what separates "persistent" from "stubborn"?',
        highlightPhrase: 'persistent—not stubborn',
        spokenText:
          'When our first bridge model collapsed, Coach smiled: Good engineers are persistent—not stubborn. Keep your goal, yet stay willing to rethink the design!',
        choices: [
          '"Persistent" means quitting quickly, while "stubborn" means cheering loudly',
          '"Persistent" pairs grit with smart flexibility, while "stubborn" refuses to listen or adapt',
          'Both words mean forgetting to test a bridge model',
          '"Stubborn" is always more complimentary than "persistent"',
        ],
        correctIndex: 1,
        explanationEn:
          '"Persistent" has a positive connotation of steady determination and learning; "stubborn" suggests rigidly refusing to adjust even when facts change.',
        explanationZh:
          'persistent 是「堅持目標又願意調整改進（有韌性）」，stubborn 則是「固執不聽建議」——這也是六年級作文超實用的精準用詞！',
      },
      {
        id: 'en-fig-g6-02-q5',
        emoji: '🌅',
        passage:
          'With trembling hands, Noah unlatched the wooden aviary gate and watched the healed falcon glide upward into the golden morning.',
        question: 'Which word best describes the overall tone of this sentence?',
        highlightPhrase: 'glide upward into the golden morning',
        spokenText:
          'With trembling hands, Noah unlatched the wooden aviary gate and watched the healed falcon glide upward into the golden morning.',
        choices: [
          'Sarcastic and annoyed',
          'Frightened and chaotic',
          'Bored and indifferent',
          'Moved, hopeful, and triumphant',
        ],
        correctIndex: 3,
        explanationEn:
          'Details like "trembling hands," "healed falcon," and "golden morning" combine to create a deeply moved, hopeful, triumphant tone.',
        explanationZh:
          '從「微顫的手」、「康復的隼」到「金色晨光」，字裡行間流露出感動、充滿希望與欣慰的語氣（Tone）。',
      },
    ],
  },

  // ═══════════ 3. MYTHIC ALLUSIONS & LITERARY IRONY ═══════════
  {
    id: 'en-fig-g6-03',
    tier: 5,
    category: 'mixed',
    categoryTag: 'Allusion & Irony',
    title: 'Mythic Allusions & Literary Irony',
    subtitle: 'Spot Greek myth allusions, situational irony, and clever understatement',
    emblemCollectibleId: 'space-astro-corgi',
    accentHex: '#E11D48',
    bgHex: '#FFF1F2',
    questions: [
      {
        id: 'en-fig-g6-03-q1',
        emoji: '🏛️',
        passage:
          'Leo aced every single math equation on the quiz, yet spelling the word "necessary" remained his Achilles’ heel.',
        question: 'What does the Greek myth allusion "Achilles’ heel" mean here?',
        highlightPhrase: 'Achilles’ heel',
        spokenText:
          'Leo aced every single math equation on the quiz, yet spelling the word necessary remained his Achilles’ heel.',
        choices: [
          'A shiny new pair of running sneakers for track meet',
          'His one small weak spot despite being strong almost everywhere else',
          'A secret superpower that helps him spell every word right',
          'A sore ankle caused by hiking up Mount Olympus',
        ],
        correctIndex: 1,
        explanationEn:
          'In Greek mythology, the warrior Achilles was invincible everywhere except his heel—so "Achilles’ heel" alludes to a single vulnerable spot.',
        explanationZh:
          '典故（Allusion）源自希臘神話英雄阿基里斯，他全身刀槍不入、唯獨腳跟脆弱，因此 Achilles’ heel 比喻「強者唯一的弱點／致命傷」。',
      },
      {
        id: 'en-fig-g6-03-q2',
        emoji: '👑',
        passage:
          'Every bake-sale recipe Mia invented sold out in ten minutes—everyone joked she had the Midas touch in the kitchen!',
        question: 'What does the allusion "the Midas touch" suggest about Mia?',
        highlightPhrase: 'the Midas touch',
        spokenText:
          'Every bake-sale recipe Mia invented sold out in ten minutes—everyone joked she had the Midas touch in the kitchen!',
        choices: [
          'She accidentally dropped gold coins into the cookie batter',
          'She refuses to share her recipes with classmates',
          'She bakes only using solid gold measuring spoons',
          'Everything she tries turns into instant golden success',
        ],
        correctIndex: 3,
        explanationEn:
          'This alludes to King Midas, whose touch turned objects to gold—meaning Mia seems to make every project she touches succeed effortlessly.',
        explanationZh:
          '源自「點石成金的邁達斯國王（King Midas）」神話，形容一個人彷彿有神奇魔力，做什麼都大獲成功！',
      },
      {
        id: 'en-fig-g6-03-q3',
        emoji: '🚒',
        passage:
          'Our school’s Fire Safety Poster Contest had to be paused for five minutes when a burnt bagel set off the faculty-lounge smoke alarm!',
        question: 'Why is this situation an example of situational irony?',
        highlightPhrase: 'Fire Safety Poster Contest',
        spokenText:
          'Our school’s Fire Safety Poster Contest had to be paused for five minutes when a burnt bagel set off the faculty-lounge smoke alarm!',
        choices: [
          'Because everyone at school loves eating toasted bagels for breakfast',
          'Because the posters were painted with bright red and orange paint',
          'Because a smoke alarm went off right in the middle of a Fire Safety event—the exact opposite of what you expect',
          'Because five minutes is a very short time to stand outside',
        ],
        correctIndex: 2,
        explanationEn:
          'Situational irony happens when reality turns out to be the humorous or surprising opposite of what you would expect.',
        explanationZh:
          '「情境反諷（Situational Irony）」就是現實發生的事與預期正好相反：在舉辦防火海報比賽時竟然響起煙霧警報器，令人會心一笑！',
      },
      {
        id: 'en-fig-g6-03-q4',
        emoji: '📦',
        passage:
          '“Wait before you click that mysterious pop-up link,” warned Sam. “Opening it could be a real Pandora’s box of computer headaches!”',
        question: 'What does Sam’s allusion to "Pandora’s box" warn against?',
        highlightPhrase: 'Pandora’s box',
        spokenText:
          'Wait before you click that mysterious pop-up link, warned Sam. Opening it could be a real Pandora’s box of computer headaches!',
        choices: [
          'An action that looks small yet unleashes a flood of unexpected troubles',
          'A cardboard shipping crate delivered to the computer lab',
          'A music box that plays peaceful classical tunes',
          'A free software update that speeds up your laptop',
        ],
        correctIndex: 0,
        explanationEn:
          'In Greek myth, opening Pandora’s jar unleashed all sorts of troubles into the world—so calling something a "Pandora’s box" warns of hidden chain-reaction problems.',
        explanationZh:
          '「潘朵拉的盒子（Pandora’s box）」源自希臘神話，比喻一旦打開或輕舉妄動，就會引發一連串意想不到的麻煩！',
      },
      {
        id: 'en-fig-g6-03-q5',
        emoji: '⛈️',
        passage:
          'After hiking two miles through sideways rain and ankle-deep puddles, Dad wrung out his soggy cap and chuckled, "Well, it was a tiny bit damp out there."',
        question: 'Which literary device is Dad using when he calls a wild rainstorm "a tiny bit damp"?',
        highlightPhrase: 'a tiny bit damp',
        spokenText:
          'After hiking two miles through sideways rain and ankle-deep puddles, Dad wrung out his soggy cap and chuckled, Well, it was a tiny bit damp out there.',
        choices: [
          'Hyperbole—wildly exaggerating how wet the rain felt',
          'Onomatopoeia—imitating the exact sound of falling raindrops',
          'Understatement—playfully downplaying a huge storm for dry humor',
          'Alliteration—repeating the same starting consonant sound five times',
        ],
        correctIndex: 2,
        explanationEn:
          'Understatement deliberately makes a dramatic event sound much smaller than it really is, often creating lighthearted humor.',
        explanationZh:
          '「低調陳述／輕描淡寫（Understatement）」和誇飾（Hyperbole）剛好相反：淋成落湯雞卻笑說「有點微溼」，營造幽默反差感！',
      },
    ],
  },
];
