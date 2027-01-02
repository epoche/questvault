import type { GrammarRepairSet } from './rootsGrammarTypes';

/**
 * Wave 4: English Paragraph & Revision Lab (4 G4–G6 sets · 20 questions)
 * Covers Topic Sentences, Off-Topic Sentence Removal, Academic Transitions, and Show Don't Tell.
 * Isolated in lazy leaf chunk `subject-english-wave4`.
 */
export const WAVE4_ENGLISH_GRAMMAR_SETS: GrammarRepairSet[] = [
  {
    id: 'en-gram-w4-topic-sentence',
    tier: 3,
    categoryTag: 'Paragraph Lab',
    title: 'Paragraph Lab 1: Topic Sentences',
    subtitle: 'Choose the sharpest opening topic sentence that anchors every detail in the paragraph',
    emblemCollectibleId: 'space-astro-corgi',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    questions: [
      {
        id: 'en-gq-w4-ts-1',
        emoji: '🐝',
        promptSentence:
          '___ First, they carry sticky pollen from blossom to blossom. Second, they help apple orchards grow crisp fruit. Without these tiny flyers, grocery aisles would look surprisingly empty.',
        spokenFullSentence:
          'Honeybees play a vital role in growing the foods we eat every day. First, they carry sticky pollen from blossom to blossom. Second, they help apple orchards grow crisp fruit. Without these tiny flyers, grocery aisles would look surprisingly empty.',
        targetAnswer: 'Honeybees play a vital role in growing the foods we eat every day.',
        choices: [
          'Honeybees play a vital role in growing the foods we eat every day.',
          'Yesterday my neighbor bought a bright yellow rain jacket on sale.',
          'Wasps sometimes build gray paper nests near wooden porch ceilings.',
          'Apples can be sliced into thin wedges and baked inside warm pies.',
        ],
        correctIndex: 0,
        ruleTip: 'A strong topic sentence states the main idea that ALL supporting details prove—not just one narrow detail.',
        ruleTipZh: '主題句（Topic Sentence）要能總括整段所有支持細節，不能只講其中一個小點或偏題。',
      },
      {
        id: 'en-gq-w4-ts-2',
        emoji: '🚲',
        promptSentence:
          '___ Riders avoid morning traffic jams while getting fresh air before class. In addition, bicycles burn zero gasoline, keeping neighborhood streets quieter and cleaner.',
        spokenFullSentence:
          'Biking to school brings clear benefits for both students and the planet. Riders avoid morning traffic jams while getting fresh air before class. In addition, bicycles burn zero gasoline, keeping neighborhood streets quieter and cleaner.',
        targetAnswer: 'Biking to school brings clear benefits for both students and the planet.',
        choices: [
          'My cousin painted his silver bicycle helmet with glowing star stickers.',
          'Biking to school brings clear benefits for both students and the planet.',
          'Traffic lights turn from green to amber before flashing bright red.',
          'Many city buses arrive at the main station every fifteen minutes.',
        ],
        correctIndex: 1,
        ruleTip: 'Notice both details: student health/speed AND cleaner air—pick the topic sentence that covers both!',
        ruleTipZh: '本段同時提到「避開塞車＋呼吸新鮮空氣」與「零汽油更環保」，主題句要涵蓋兩大面向。',
      },
      {
        id: 'en-gq-w4-ts-3',
        emoji: '🌋',
        promptSentence:
          '___ Deep underground, melted rock slowly builds enormous pressure inside magma chambers. Eventually, gases push that molten rock upward through cracks in Earth’s crust.',
        spokenFullSentence:
          'Volcanic eruptions begin long before lava ever reaches the surface. Deep underground, melted rock slowly builds enormous pressure inside magma chambers. Eventually, gases push that molten rock upward through cracks in Earth’s crust.',
        targetAnswer: 'Volcanic eruptions begin long before lava ever reaches the surface.',
        choices: [
          'Hawaii offers sandy beaches where surfers practice riding tall waves.',
          'Volcanoes exist in several regions across the Pacific Ring of Fire.',
          'Volcanic eruptions begin long before lava ever reaches the surface.',
          'Some rocks feel rough while smooth river pebbles feel cool and flat.',
        ],
        correctIndex: 2,
        ruleTip: 'Match the paragraph’s focus: the sentences explain HOW underground pressure triggers an eruption.',
        ruleTipZh: '段落聚焦「噴發前的地底壓力累積過程」，選最貼合「成因步驟」的主題句。',
      },
      {
        id: 'en-gq-w4-ts-4',
        emoji: '📚',
        promptSentence:
          '___ Quiet booths let students study for exams without noise. Meanwhile, weekend story hours and free robotics kits turn the building into a lively community workshop.',
        spokenFullSentence:
          'Modern public libraries offer far more than rows of dusty shelves. Quiet booths let students study for exams without noise. Meanwhile, weekend story hours and free robotics kits turn the building into a lively community workshop.',
        targetAnswer: 'Modern public libraries offer far more than rows of dusty shelves.',
        choices: [
          'Librarians organize fiction novels alphabetically by each author’s last name.',
          'Borrowing books costs nothing if you return them before the due date.',
          'Robotics kits require tiny screwdrivers and rechargeable battery packs.',
          'Modern public libraries offer far more than rows of dusty shelves.',
        ],
        correctIndex: 3,
        ruleTip: 'When a paragraph lists several surprising features, use a broad umbrella topic sentence.',
        ruleTipZh: '當段落並列多種功能（安靜自習＋說故事＋機器人套件），要用能涵蓋全部的傘狀主題句。',
      },
      {
        id: 'en-gq-w4-ts-5',
        emoji: '🧭',
        promptSentence:
          '___ First, pack a refillable water bottle and a lightweight whistle. Next, tell a trusted adult your exact trail route and expected return time.',
        spokenFullSentence:
          'Smart preparation keeps every family hike safe and stress-free. First, pack a refillable water bottle and a lightweight whistle. Next, tell a trusted adult your exact trail route and expected return time.',
        targetAnswer: 'Smart preparation keeps every family hike safe and stress-free.',
        choices: [
          'Smart preparation keeps every family hike safe and stress-free.',
          'Mountain trails often wind past tall pine trees and wooden bridges.',
          'Whistles make a sharp sound that echoes clearly across open valleys.',
          'Refillable steel bottles keep ice water cold during sunny summer days.',
        ],
        correctIndex: 0,
        ruleTip: 'Look for transition clues like "First" and "Next"—the topic sentence should introduce the whole checklist.',
        ruleTipZh: '看到 First、Next 列舉安全清單時，主題句應點出「出發前的安全準備」。',
      },
    ],
  },
  {
    id: 'en-gram-w4-off-topic',
    tier: 4,
    categoryTag: 'Paragraph Lab',
    title: 'Paragraph Lab 2: Cut Off-Topic Sentences',
    subtitle: 'Spot and remove the one distracting sentence that breaks paragraph unity',
    emblemCollectibleId: 'critter-crystal-fox',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    questions: [
      {
        id: 'en-gq-w4-ot-1',
        emoji: '🐙',
        promptSentence:
          'Topic: How octopuses hide from predators. Which sentence should be REMOVED as off-topic? ___',
        spokenFullSentence:
          'Topic: How octopuses hide from predators. Which sentence should be REMOVED as off-topic? Modern submarines use tall glass periscopes to peek above ocean waves.',
        targetAnswer: 'Modern submarines use tall glass periscopes to peek above ocean waves.',
        choices: [
          'Special skin cells let an octopus match rocky reefs within seconds.',
          'Modern submarines use tall glass periscopes to peek above ocean waves.',
          'Because it has no backbone, it can slip into tight coral crevices.',
          'When cornered, the animal releases a dark ink cloud to escape.',
        ],
        correctIndex: 1,
        ruleTip: 'Even if a sentence shares a broad setting (the ocean), cut it if it does not support the specific topic sentence.',
        ruleTipZh: '即使同屬「海洋」主題，只要與本段核心（章魚如何躲避天敵）無關，就是必須刪除的離題句。',
      },
      {
        id: 'en-gq-w4-ot-2',
        emoji: '🥟',
        promptSentence:
          'Topic: Steps for folding homemade dumplings. Which sentence should be REMOVED as off-topic? ___',
        spokenFullSentence:
          'Topic: Steps for folding homemade dumplings. Which sentence should be REMOVED as off-topic? Last Saturday our cousins visited a bowling alley near the mall.',
        targetAnswer: 'Last Saturday our cousins visited a bowling alley near the mall.',
        choices: [
          'Place a small spoonful of savory filling right in the center.',
          'Dab clean water around the outer edge of the round wrapper.',
          'Last Saturday our cousins visited a bowling alley near the mall.',
          'Pinch tiny pleats along the top rim so the seam stays sealed.',
        ],
        correctIndex: 2,
        ruleTip: 'A how-to paragraph needs every sentence to move the reader to the next step.',
        ruleTipZh: '步驟說明段的每一句都必須推進操作流程，無關的個人行程應刪除。',
      },
      {
        id: 'en-gq-w4-ot-3',
        emoji: '🌧️',
        promptSentence:
          'Topic: Why rainforest canopies shelter rich wildlife. Which sentence should be REMOVED as off-topic? ___',
        spokenFullSentence:
          'Topic: Why rainforest canopies shelter rich wildlife. Which sentence should be REMOVED as off-topic? Heavy winter snowplows spread coarse salt on icy highways before dawn.',
        targetAnswer: 'Heavy winter snowplows spread coarse salt on icy highways before dawn.',
        choices: [
          'Dense leafy branches trap warm moisture high above the forest floor.',
          'Toucans and tree frogs find both food and shelter among the treetops.',
          'Climbing vines act like natural bridges for agile monkeys.',
          'Heavy winter snowplows spread coarse salt on icy highways before dawn.',
        ],
        correctIndex: 3,
        ruleTip: 'Paragraph unity means every sentence stays glued to the controlling idea.',
        ruleTipZh: '段落統一性（Unity）要求全段緊扣「雨林樹冠層的生態棲地」。',
      },
      {
        id: 'en-gq-w4-ot-4',
        emoji: '🎻',
        promptSentence:
          'Topic: How daily practice improves violin tone. Which sentence should be REMOVED as off-topic? ___',
        spokenFullSentence:
          'Topic: How daily practice improves violin tone. Which sentence should be REMOVED as off-topic? Many rectangular violin cases feature shiny metal latches outside.',
        targetAnswer: 'Many rectangular violin cases feature shiny metal latches outside.',
        choices: [
          'Many rectangular violin cases feature shiny metal latches outside.',
          'Drawing the bow steadily across open strings builds smooth volume.',
          'Slow scale drills train each finger to land accurately in tune.',
          'Listening to recordings helps players notice crisp phrasing.',
        ],
        correctIndex: 0,
        ruleTip: 'Watch out for "topic drift"—mentioning the word "violin" is not enough if the sentence ignores "daily practice."',
        ruleTipZh: '小心「關鍵字陷阱」：提到小提琴盒（violin case）不代表扣緊「每日練習改善音色」！',
      },
      {
        id: 'en-gq-w4-ot-5',
        emoji: '🛰️',
        promptSentence:
          'Topic: How weather satellites warn coastal towns about typhoons. Which sentence should be REMOVED as off-topic? ___',
        spokenFullSentence:
          'Topic: How weather satellites warn coastal towns about typhoons. Which sentence should be REMOVED as off-topic? Astronauts sometimes sample freeze-dried ice cream in orbit.',
        targetAnswer: 'Astronauts sometimes sample freeze-dried ice cream in orbit.',
        choices: [
          'Orbiting cameras capture spinning cloud bands hours before landfall.',
          'Astronauts sometimes sample freeze-dried ice cream in orbit.',
          'Forecasters track wind speed shifts to issue timely flood alerts.',
          'Early warnings give fishing boats time to return safely to harbor.',
        ],
        correctIndex: 1,
        ruleTip: 'Ask of every sentence: "Does this prove my topic sentence?" If not, revise or delete it.',
        ruleTipZh: '檢驗每一句是否都在證明主題句（氣象衛星如何預警颱風），無關的太空趣聞要刪掉。',
      },
    ],
  },
  {
    id: 'en-gram-w4-transitions',
    tier: 4,
    categoryTag: 'Revision Lab',
    title: 'Revision Lab 3: Academic Transitions',
    subtitle: 'Connect ideas with precise transitions: however, therefore, furthermore, meanwhile',
    emblemCollectibleId: 'twwl-blue-magpie',
    accentHex: '#0D9488',
    bgHex: '#F0FDFA',
    questions: [
      {
        id: 'en-gq-w4-tr-1',
        emoji: '⚖️',
        promptSentence:
          'Solar panels require an upfront investment; ___, they dramatically lower monthly electric bills over time.',
        spokenFullSentence:
          'Solar panels require an upfront investment; however, they dramatically lower monthly electric bills over time.',
        targetAnswer: 'however',
        choices: ['however', 'therefore', 'for example', 'similarly'],
        correctIndex: 0,
        ruleTip: 'Use "however" to signal a contrast between a drawback and a benefit.',
        ruleTipZh: '前後語意轉折（前期成本高 vs. 長期省電費），用表轉折的 however（然而）。',
      },
      {
        id: 'en-gq-w4-tr-2',
        emoji: '🧪',
        promptSentence:
          'The pond water turned cloudy after the heavy storm; ___, the science club postponed its clarity test until Friday.',
        spokenFullSentence:
          'The pond water turned cloudy after the heavy storm; therefore, the science club postponed its clarity test until Friday.',
        targetAnswer: 'therefore',
        choices: ['in contrast', 'therefore', 'meanwhile', 'although'],
        correctIndex: 1,
        ruleTip: 'Use "therefore" to introduce a logical result caused by the first clause.',
        ruleTipZh: '前因後果（暴風雨弄濁池水 → 社團延期檢測），用表因果結果的 therefore（因此）。',
      },
      {
        id: 'en-gq-w4-tr-3',
        emoji: '🌱',
        promptSentence:
          'Community gardens supply fresh vegetables to neighbors. ___, they give children hands-on lessons in biology.',
        spokenFullSentence:
          'Community gardens supply fresh vegetables to neighbors. Furthermore, they give children hands-on lessons in biology.',
        targetAnswer: 'Furthermore',
        choices: ['Instead', 'Otherwise', 'Furthermore', 'Nevertheless'],
        correctIndex: 2,
        ruleTip: 'Use "Furthermore" (or "In addition") when stacking a second supporting point in the same direction.',
        ruleTipZh: '同方向疊加第二個優點（提供蔬菜＋自然實作課），用遞進轉折詞 Furthermore（此外／更進一步）。',
      },
      {
        id: 'en-gq-w4-tr-4',
        emoji: '⏱️',
        promptSentence:
          'Maya sketched the volcano diagram on poster board. ___, Leo timed the baking-soda eruption trial at the lab table.',
        spokenFullSentence:
          'Maya sketched the volcano diagram on poster board. Meanwhile, Leo timed the baking-soda eruption trial at the lab table.',
        targetAnswer: 'Meanwhile',
        choices: ['Consequently', 'In contrast', 'For instance', 'Meanwhile'],
        correctIndex: 3,
        ruleTip: 'Use "Meanwhile" to show two actions happening at the exact same time.',
        ruleTipZh: '兩人同時分工進行兩件事，用表同時的 Meanwhile（與此同時）。',
      },
      {
        id: 'en-gq-w4-tr-5',
        emoji: '🗺️',
        promptSentence:
          'Coastal plains stay warm throughout winter. ___, high mountain passes in central Taiwan can drop below freezing.',
        spokenFullSentence:
          'Coastal plains stay warm throughout winter. In contrast, high mountain passes in central Taiwan can drop below freezing.',
        targetAnswer: 'In contrast',
        choices: ['In contrast', 'As a result', 'Moreover', 'In conclusion'],
        correctIndex: 0,
        ruleTip: 'Use "In contrast" when placing two opposite facts side by side.',
        ruleTipZh: '對比兩種相反現象（平地溫暖 vs. 高山結冰），用對比轉折詞 In contrast（相較之下）。',
      },
    ],
  },
  {
    id: 'en-gram-w4-show-dont-tell',
    tier: 5,
    categoryTag: 'Revision Lab',
    title: "Revision Lab 4: Show, Don't Tell",
    subtitle: 'Upgrade flat "telling" sentences into vivid sensory "showing" prose',
    emblemCollectibleId: 'twnm-lantern-fox',
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
    questions: [
      {
        id: 'en-gq-w4-sdt-1',
        emoji: '🎭',
        promptSentence:
          'Upgrade the flat sentence "Nora was nervous before her speech" with vivid showing detail: ___',
        spokenFullSentence:
          'Upgrade the flat sentence "Nora was nervous before her speech" with vivid showing detail: Nora’s damp palms gripped her note cards as her knees trembled behind the podium.',
        targetAnswer:
          'Nora’s damp palms gripped her note cards as her knees trembled behind the podium.',
        choices: [
          'Nora felt really, very nervous right before walking onstage to give her class speech.',
          'Nora’s damp palms gripped her note cards as her knees trembled behind the podium.',
          'Nora had lots of anxious, nervous feelings while waiting for her speech turn onstage.',
          'Before her turn started, Nora knew deep down that she felt super nervous.',
        ],
        correctIndex: 1,
        ruleTip: 'Show emotions through physical clues (damp palms, trembling knees) instead of naming the emotion word.',
        ruleTipZh: '「展示而非平述」（Show, Don’t Tell）：用具體動作與生理反應（手心冒汗、雙膝微顫）取代直白寫 nervous。',
      },
      {
        id: 'en-gq-w4-sdt-2',
        emoji: '☀️',
        promptSentence:
          'Upgrade "The summer afternoon was very hot" into vivid sensory showing: ___',
        spokenFullSentence:
          'Upgrade "The summer afternoon was very hot" into vivid sensory showing: Heat shimmered off the blacktop as melting popsicle drops raced down our wrists.',
        targetAnswer:
          'Heat shimmered off the blacktop as melting popsicle drops raced down our wrists.',
        choices: [
          'The outdoor temperature stayed extremely hot all summer afternoon across the playground.',
          'Everyone on the field agreed that the bright July afternoon felt uncomfortably hot.',
          'Heat shimmered off the blacktop as melting popsicle drops raced down our wrists.',
          'It was easily the hottest summer afternoon that we had felt this July.',
        ],
        correctIndex: 2,
        ruleTip: 'Appeal to sight and touch—shimmering air and melting popsicles let readers feel the heat themselves.',
        ruleTipZh: '運用視覺與觸覺（柏油熱浪、融化的冰棒），讓讀者自己「感覺到」酷熱。',
      },
      {
        id: 'en-gq-w4-sdt-3',
        emoji: '🍜',
        promptSentence:
          'Upgrade "Grandpa’s soup smelled good" using strong sensory verbs and nouns: ___',
        spokenFullSentence:
          'Upgrade "Grandpa’s soup smelled good" using strong sensory verbs and nouns: Ginger-and-scallion steam curled from the simmering pot, pulling us to the kitchen.',
        targetAnswer:
          'Ginger-and-scallion steam curled from the simmering pot, pulling us to the kitchen.',
        choices: [
          'Grandpa cooked a big pot of lunch soup that smelled really nice and tasty to everyone.',
          'The whole downstairs kitchen smelled very good because Grandpa made warm noodle soup.',
          'We all noticed a super pleasant soup smell floating from the stove.',
          'Ginger-and-scallion steam curled from the simmering pot, pulling us to the kitchen.',
        ],
        correctIndex: 3,
        ruleTip: 'Replace vague adjectives ("good", "nice") with exact ingredients (ginger, scallion) and active verbs (curled, simmering).',
        ruleTipZh: '把空洞形容詞（good/nice）換成具體氣味名詞（薑絲、青蔥）與精準動詞（curled, simmering）。',
      },
      {
        id: 'en-gq-w4-sdt-4',
        emoji: '🏆',
        promptSentence:
          'Upgrade "The team was happy after winning" with action-packed showing: ___',
        spokenFullSentence:
          'Upgrade "The team was happy after winning" with action-packed showing: Caps flew skyward as teammates piled into a cheering huddle around the goalie.',
        targetAnswer:
          'Caps flew skyward as teammates piled into a cheering huddle around the goalie.',
        choices: [
          'Caps flew skyward as teammates piled into a cheering huddle around the goalie.',
          'All the players on our soccer team felt extremely happy after winning the championship.',
          'After winning the final match, every single teammate felt joyful and very excited.',
          'Winning the shiny trophy made the whole team super happy and proud.',
        ],
        correctIndex: 0,
        ruleTip: 'Paint a movie scene with motion and sound—readers immediately feel the celebration without the word "happy."',
        ruleTipZh: '用動態畫面（帽子飛向空中、隊友衝上前擁抱）演出喜悅，不必平鋪直敘寫 happy。',
      },
      {
        id: 'en-gq-w4-sdt-5',
        emoji: '🏚️',
        promptSentence:
          'Upgrade "The old attic was spooky" into atmospheric showing detail: ___',
        spokenFullSentence:
          'Upgrade "The old attic was spooky" into atmospheric showing detail: Silver cobwebs swayed like curtains whenever a gust rattled the loose shutters.',
        targetAnswer:
          'Silver cobwebs swayed like curtains whenever a gust rattled the loose shutters.',
        choices: [
          'Climbing up into the dusty old attic at dusk felt quite spooky to all of us.',
          'Silver cobwebs swayed like curtains whenever a gust rattled the loose shutters.',
          'The dark upstairs attic at the top of the creaky wooden stairs looked super creepy.',
          'My older brother insisted that the attic was the spookiest room upstairs.',
        ],
        correctIndex: 1,
        ruleTip: 'Combine a vivid simile with a sharp sound verb ("rattled") to build mood naturally.',
        ruleTipZh: '結合視覺譬喻（蜘蛛網如簾幕垂盪）與聽覺動詞（rattled 喀嗒作響），自然營造氣氛。',
      },
    ],
  },
];
