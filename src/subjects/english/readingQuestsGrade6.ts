import type { ReadingQuestSet } from '../../core/readingTypes';

/**
 * Grade 6 (Middle School Bridge, tier: 5) English Reading Quests — 4 sets / 8 passages / 24 questions.
 * Covers ancient STEM history, ocean ecology, civic argument, and literary mystery.
 * Split into dedicated leaf chunk `subject-english-grade6`.
 */
export const GRADE6_ENGLISH_READING_QUESTS: ReadingQuestSet[] = [
  // ═══════════ 1. ANCIENT INNOVATORS ═══════════
  {
    id: 'en-read-g6-ancient-innovators',
    subjectId: 'english',
    tier: 5,
    title: 'Ancient Innovators',
    shortTag: 'G6 History',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
    emblemCollectibleId: 'dino-crystal-ankylo',
    passages: [
      {
        id: 'en-rp-g6-anc-1',
        title: 'The Antikythera Star Calculator',
        sentences: [
          'In 1901, sponge divers off a tiny Greek island hauled up a corroded lump of bronze from an ancient shipwreck.',
          'Decades later, X-ray scans revealed more than thirty interlocking bronze gears crafted over two thousand years ago.',
          'Turning a hand crank on the side predicted eclipses, moon phases, and even the four-year schedule of the ancient Olympic Games.',
          'Scientists now call the Antikythera mechanism the world’s earliest known analog computer, proving ancient engineers possessed extraordinary precision.',
        ],
        spotlightVocab: [
          { word: 'corroded', hint: 'worn away by saltwater and rust' },
          { word: 'interlocking', hint: 'fitting tightly together like puzzle teeth' },
        ],
        questions: [
          {
            id: 'en-rq-g6-anc-1-q1',
            skillTag: 'Main Idea',
            prompt: 'What makes the Antikythera mechanism so remarkable to modern scientists?',
            choices: [
              'It was the heaviest ancient bronze statue ever hauled up from the ocean floor',
              'Its interlocking gears computed astronomical cycles 2,000 years ago',
              'It was powered by steam during the Renaissance',
              'It belonged to an Olympic sprinter who dropped it in a race',
            ],
            correctIndex: 1,
            explanation:
              'The passage explains that X-rays uncovered 30+ interlocking gears that predicted eclipses, moon phases, and Olympic dates—earning it the title of earliest known analog computer.',
          },
          {
            id: 'en-rq-g6-anc-1-q2',
            skillTag: 'Inference',
            prompt: 'Why did researchers need X-ray scans to discover how the device worked?',
            choices: [
              'The gears were hidden inside seawater-corroded bronze',
              'The sponge divers accidentally tossed away the carved outer cedar case',
              'The tiny Greek island museum strictly forbade anyone from touching metal',
              'Ancient bronze shines only when photographed in darkness',
            ],
            correctIndex: 0,
            explanation:
              'Because the artifact was hauled up as a corroded lump of bronze after millennia underwater, X-rays were needed to see the delicate gears hidden inside without damaging them.',
          },
          {
            id: 'en-rq-g6-anc-1-q3',
            skillTag: 'Context Clues',
            prompt: 'In sentence 1, what does "corroded" mean?',
            choices: [
              'Freshly polished with cloth until it shines like a bright silver mirror',
              'Carefully painted with ocean patterns',
              'Worn away and crusted over by rust or saltwater',
              'Carved smoothly out of pale marble stone',
            ],
            correctIndex: 2,
            explanation:
              'Sitting on an ocean shipwreck for two thousand years causes bronze to rust and wear away—that is what "corroded" describes.',
          },
        ],
      },
      {
        id: 'en-rp-g6-anc-2',
        title: 'How Papyrus Built the Great Library',
        sentences: [
          'Long before paper mills existed, Egyptian craftspeople sliced stalks of Nile river reeds into thin, overlapping strips.',
          'Pressed flat and dried under the desert sun, the plant’s natural sap glued the strips into smooth, flexible papyrus scrolls.',
          'Scholars in Alexandria eventually filled their Great Library with hundreds of thousands of these lightweight scrolls covering astronomy, medicine, and poetry.',
          'When visiting ships docked at the harbor, port officials even borrowed travelers’ scrolls to copy every page before returning the originals!',
        ],
        spotlightVocab: [
          { word: 'sap', hint: 'sticky natural liquid inside a plant' },
          { word: 'scholars', hint: 'people who study and research deeply' },
        ],
        questions: [
          {
            id: 'en-rq-g6-anc-2-q1',
            skillTag: 'Main Idea',
            prompt: 'How did papyrus help the Great Library of Alexandria grow so vast?',
            choices: [
              'Papyrus reeds could grow inside stone library basements without any desert sunlight',
              'Lightweight scrolls made writing, storing, and copying practical',
              'Visiting ships traded heavy clay tablets for Egyptian boats',
              'Alexandria banned poetry so only astronomy stayed on shelves',
            ],
            correctIndex: 1,
            explanation:
              'Because papyrus was smooth, flexible, and lightweight, scholars could easily store and copy hundreds of thousands of scrolls across many fields.',
          },
          {
            id: 'en-rq-g6-anc-2-q2',
            skillTag: 'Inference',
            prompt: 'What does Alexandria’s harbor rule about borrowing ships’ scrolls show about the city’s leaders?',
            choices: [
              'They wanted to prevent visiting sailors from reading during long voyages at sea',
              'They eagerly prized gathering knowledge from everywhere',
              'They had completely run out of Nile reeds',
              'They believed only local poets should write scrolls for the library',
            ],
            correctIndex: 1,
            explanation:
              'Borrowing and copying every scroll on arriving ships shows how deeply Alexandria’s leaders valued gathering all human knowledge in one place.',
          },
          {
            id: 'en-rq-g6-anc-2-q3',
            skillTag: 'Key Details',
            prompt: 'What held the overlapping papyrus reed strips together as they dried?',
            choices: [
              'Fine golden thread stitched along the edges',
              'Wet clay spread across the back of the scroll',
              'The reed plant’s own sticky natural sap',
              'Melted beeswax poured from clay pitchers',
            ],
            correctIndex: 2,
            explanation:
              'Sentence 2 directly states that "the plant’s natural sap glued the strips into smooth, flexible papyrus scrolls."',
          },
        ],
      },
    ],
  },

  // ═══════════ 2. DEEP OCEAN FRONTIERS ═══════════
  {
    id: 'en-read-g6-ocean-frontiers',
    subjectId: 'english',
    tier: 5,
    title: 'Deep Ocean Frontiers',
    shortTag: 'G6 Science',
    accentHex: '#0284C7',
    bgHex: '#F0F9FF',
    emblemCollectibleId: 'space-comet-whale',
    passages: [
      {
        id: 'en-rp-g6-ocn-1',
        title: 'Chimneys of Fire on the Ocean Floor',
        sentences: [
          'Two miles below the Pacific surface, superheated mineral water blasts out of rocky seafloor cracks called hydrothermal vents.',
          'Although no sunlight ever reaches these dark chimneys, dense clusters of crimson tube worms and pale crabs thrive beside the scalding plumes.',
          'Instead of photosynthesis, specialized microbes perform chemosynthesis—converting sulfur chemicals from the vent fluid into energy that feeds the entire colony.',
          'Discovering these sunless oases stunned scientists because it proved complex ecosystems can flourish even without a single ray from the sun.',
        ],
        spotlightVocab: [
          { word: 'chemosynthesis', hint: 'making food energy from chemicals instead of sunlight' },
          { word: 'plumes', hint: 'tall rising columns of smoke or heated fluid' },
        ],
        questions: [
          {
            id: 'en-rq-g6-ocn-1-q1',
            skillTag: 'Main Idea',
            prompt: 'Which sentence best summarizes the main idea of this passage?',
            choices: [
              'Submarines can no longer dive deeper than two miles without melting their metal hulls',
              'Hydrothermal vent colonies survive in total darkness using chemical energy',
              'Crimson tube worms migrate upward to sunlit coral reefs every summer to feed',
              'Pacific ocean currents have completely cooled all active seafloor chimneys over time',
            ],
            correctIndex: 1,
            explanation:
              'The passage explains how vent microbes turn sulfur chemicals into food via chemosynthesis, sustaining rich ecosystems far below sunlight.',
          },
          {
            id: 'en-rq-g6-ocn-1-q2',
            skillTag: 'Figurative',
            prompt: 'Why does the author call hydrothermal vent colonies "sunless oases"?',
            choices: [
              'They are pockets of abundant life thriving inside a bleak, pitch-black seafloor',
              'They form wide sandy beaches surrounded by swaying palm trees underwater',
              'They store clean freshwater ponds that deep-diving whales drink during winter',
              'They glow bright golden yellow whenever the midday sun shines straight overhead',
            ],
            correctIndex: 0,
            explanation:
              'Like a desert oasis full of life amid barren sand, vent colonies are lively habitats surrounded by cold, dark ocean floor.',
          },
          {
            id: 'en-rq-g6-ocn-1-q3',
            skillTag: 'Inference',
            prompt: 'How do vent microbes differ from green plants living near the ocean surface?',
            choices: [
              'Vent microbes depend on moonlight reflected through clear water rather than daytime sun',
              'Vent microbes use sulfur chemicals for energy instead of sunlight',
              'Vent microbes freeze solid whenever warm mineral water rises from seafloor cracks',
              'Vent microbes absorb energy only by eating crimson tube worms and pale crabs',
            ],
            correctIndex: 1,
            explanation:
              'Green plants use sunlight for photosynthesis, whereas vent microbes run chemosynthesis using sulfur chemicals from the vent fluid.',
          },
        ],
      },
      {
        id: 'en-rp-g6-ocn-2',
        title: 'The Secret Symphony of Coral Reefs',
        sentences: [
          'Press an underwater microphone near a thriving coral reef and you will hear a roaring chorus of snapping shrimp, grunting damselfish, and crunching parrotfish.',
          'Far out in the open sea, microscopic fish and crab larvae drift on currents—listening for this lively acoustic beacon to guide them home.',
          'When coral bleaching quiets a damaged reef, drifting young fish struggle to locate shelter and often swim right past the silent rubble.',
          'Marine biologists now test underwater speakers that replay healthy reef recordings, helping double the number of juvenile fish returning to rebuild degraded habitats.',
        ],
        spotlightVocab: [
          { word: 'acoustic', hint: 'relating to sound or hearing' },
          { word: 'degraded', hint: 'damaged or lowered in health and quality' },
        ],
        questions: [
          {
            id: 'en-rq-g6-ocn-2-q1',
            skillTag: 'Inference',
            prompt: 'Why do marine biologists play recordings of healthy reefs through underwater speakers?',
            choices: [
              'To warn large sharks and cargo ships to stay away from shallow coastal reefs',
              'To attract drifting baby fish back to quiet, recovering coral reefs',
              'To measure how loudly snapping shrimp can crack open shells during summer storms',
              'To help adult parrotfish memorize migration routes across the open Pacific Ocean',
            ],
            correctIndex: 1,
            explanation:
              'Young fish larvae follow reef sounds to find safe habitat; replaying healthy reef audio attracts juvenile fish back to silent, damaged reefs.',
          },
          {
            id: 'en-rq-g6-ocn-2-q2',
            skillTag: 'Context Clues',
            prompt: 'In sentence 2, what does the phrase "acoustic beacon" refer to?',
            choices: [
              'A flashing solar buoy floating above the reef to guide fishing boats at night',
              'The natural sounds of a healthy reef that guide young fish home',
              'A colorful ridge of bright coral that reflects sunlight down into deep water',
              'A warm ocean current that pushes tiny shrimp directly toward rocky shorelines',
            ],
            correctIndex: 1,
            explanation:
              'Sentence 2 describes how drifting larvae listen for the reef’s lively chorus to guide them home—like a sound lighthouse.',
          },
          {
            id: 'en-rq-g6-ocn-2-q3',
            skillTag: 'Cause & Effect',
            prompt: 'What happens when coral bleaching makes a reef fall silent?',
            choices: [
              'Young fish struggle to find the reef and swim past it',
              'Snapping shrimp multiply twice as fast and quickly repair all the bleached coral',
              'Microscopic crab larvae switch from swimming in currents to crawling on sandy beaches',
              'Underwater microphones automatically boost the volume of distant parrotfish choruses',
            ],
            correctIndex: 0,
            explanation:
              'Without the sound cue of a bustling reef, drifting juvenile fish miss the shelter and swim right past the silent rubble.',
          },
        ],
      },
    ],
  },

  // ═══════════ 3. YOUNG CHANGEMAKERS ═══════════
  {
    id: 'en-read-g6-civic-voices',
    subjectId: 'english',
    tier: 5,
    title: 'Young Changemakers',
    shortTag: 'G6 Argument',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'critter-sprout-bunny',
    passages: [
      {
        id: 'en-rp-g6-civ-1',
        title: 'The Rooftop Pollinator Pact',
        sentences: [
          'When sixth grader Priya noticed how few butterflies visited her concrete schoolyard, she mapped the flat, unused roof above the gym.',
          'Some skeptics worried that potted plants would be too heavy, so Priya teamed up with an engineer to verify lightweight soil trays.',
          'She presented a budget, safety diagram, and maintenance roster to the school board, winning unanimous approval in ten minutes.',
          'By June, native milkweed and lavender swayed overhead, cooling the classrooms below while welcoming dozens of migrating monarchs.',
        ],
        spotlightVocab: [
          { word: 'skeptics', hint: 'people who have doubts at first' },
          { word: 'unanimous', hint: 'agreed upon by every single person' },
        ],
        questions: [
          {
            id: 'en-rq-g6-civ-1-q1',
            skillTag: 'Inference',
            prompt: 'How did Priya win over the skeptics on the school board?',
            choices: [
              'She ignored their roof-weight worries and secretly planted milkweed on Sunday morning',
              'She answered their doubts with engineer data and a clear plan',
              'She promised every member a jar of lavender honey',
              'She asked the mayor to force the school to rebuild the gym',
            ],
            correctIndex: 1,
            explanation:
              'Instead of arguing emotionally, Priya partnered with an engineer to verify lightweight trays and presented a concrete budget, diagram, and maintenance schedule.',
          },
          {
            id: 'en-rq-g6-civ-1-q2',
            skillTag: 'Key Details',
            prompt: 'What unexpected bonus did the rooftop garden create besides helping butterflies?',
            choices: [
              'It cooled down the classrooms right below the roof',
              'It doubled the floor space of the school’s indoor basketball gymnasium',
              'It produced enough fruit to supply the town market',
              'It prevented rain from falling on the schoolyard',
            ],
            correctIndex: 0,
            explanation:
              'The final sentence notes that the plants were "cooling the classrooms below while welcoming dozens of migrating monarchs."',
          },
          {
            id: 'en-rq-g6-civ-1-q3',
            skillTag: 'Context Clues',
            prompt: 'What does "unanimous approval" tell you about the school board’s vote?',
            choices: [
              'Only half of the members showed up to the meeting',
              'Every single member voted yes on Priya’s proposal',
              'The board postponed the vote until next autumn',
              'One member disagreed while everyone else stayed silent',
            ],
            correctIndex: 1,
            explanation:
              '"Unanimous" comes from roots meaning "one mind"—every single person on the board agreed.',
          },
        ],
      },
      {
        id: 'en-rp-g6-civ-2',
        title: 'Two Sides of Screen-Free Sundays',
        sentences: [
          'Last month, Oakridge Middle School invited families to test a monthly Screen-Free Sunday challenge with board games and park hikes.',
          'Supporters praised how conversations flowed at dinner and noticed kids sleeping more deeply without late-night tablet glare.',
          'Meanwhile, several sixth graders raised a fair counterpoint: digital tools also help distant cousins chat across time zones and let young coders build music.',
          'Rather than choosing an all-or-nothing rule, the student council designed a balanced pledge—unplugging from passive scrolling while keeping creative and family calls welcome.',
        ],
        spotlightVocab: [
          { word: 'counterpoint', hint: 'thoughtful argument from the other side' },
          { word: 'passive', hint: 'just watching without actively creating' },
        ],
        questions: [
          {
            id: 'en-rq-g6-civ-2-q1',
            skillTag: 'Main Idea',
            prompt: 'How did the student council resolve the two viewpoints in the passage?',
            choices: [
              'They canceled Screen-Free Sundays completely after hearing complaints from sixth graders',
              'They banned every phone and tablet all weekend',
              'They cut passive scrolling while allowing creative or family use',
              'They asked only teachers to unplug while students played games',
            ],
            correctIndex: 2,
            explanation:
              'Sentence 4 explains that the council avoided an all-or-nothing rule and crafted a compromise focusing on cutting passive scrolling.',
          },
          {
            id: 'en-rq-g6-civ-2-q2',
            skillTag: 'Context Clues',
            prompt: 'In sentence 3, what is a "counterpoint"?',
            choices: [
              'A wooden scoreboard tally used during family evening board games',
              'A fair opposing view added to a discussion',
              'A broken charger that stops a tablet from charging',
              'A strict punishment for breaking a school pledge',
            ],
            correctIndex: 1,
            explanation:
              'The sixth graders introduced the other side’s valid point—that screens also connect distant family and power creativity.',
          },
          {
            id: 'en-rq-g6-civ-2-q3',
            skillTag: 'Inference',
            prompt: 'Which activity would STILL fit the student council’s new balanced Sunday pledge?',
            choices: [
              'Mindlessly swiping short clips for two hours before bedtime',
              'Video-calling Grandma in Taipei to share a freshly drawn comic',
              'Leaving autoplay videos running in the background during dinner',
              'Refreshing social-media feeds every five minutes at the park',
            ],
            correctIndex: 1,
            explanation:
              'The balanced pledge welcomes creative projects and connecting with distant family, while pausing passive scrolling.',
          },
        ],
      },
    ],
  },

  // ═══════════ 4. LITERARY CRAFT & MYSTERY ═══════════
  {
    id: 'en-read-g6-literary-mysteries',
    subjectId: 'english',
    tier: 5,
    title: 'Literary Craft & Mystery',
    shortTag: 'G6 Fiction',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    emblemCollectibleId: 'critter-moon-owl',
    passages: [
      {
        id: 'en-rp-g6-lit-1',
        title: 'The Clockmaker’s Missing Blueprint',
        sentences: [
          'Every brass pendulum in Master Lin’s workshop ticked in crisp harmony—until Tuesday morning, when his prized star-clock blueprint vanished from the oak desk.',
          'Only three visitors had stopped by: the baker carrying a dusty flour sack, the courier in rain-soaked boots, and the violinist tuning a cedar case.',
          'Apprentice Tessa crouched beside the desk lamp and noticed tiny golden rosin flakes sparkling along the edge of the oak desk.',
          '“No need to panic, Master,” Tessa smiled, recognizing the violin bow dust—and sure enough, the violinist soon hurried back, blushing that the rolled sketch had slipped inside his sheet music!',
        ],
        spotlightVocab: [
          { word: 'rosin', hint: 'amber tree-resin dust rubbed on violin bows' },
          { word: 'apprentice', hint: 'learner training beside a skilled master' },
        ],
        questions: [
          {
            id: 'en-rq-g6-lit-1-q1',
            skillTag: 'Inference',
            prompt: 'Which clue led Tessa straight to the person who accidentally took the blueprint?',
            choices: [
              'Wet mud tracks leading out toward the rainy street',
              'White flour handprints stamped across the tall brass pendulum case',
              'Golden rosin flakes along the edge of the oak desk',
              'A torn receipt tucked beneath the oak workbench',
            ],
            correctIndex: 2,
            explanation:
              'Tessa spotted golden rosin flakes—used exclusively on violin bows—sparkling along the edge of the oak desk.',
          },
          {
            id: 'en-rq-g6-lit-1-q2',
            skillTag: 'Inference',
            prompt: 'How do we know the violinist did NOT steal the blueprint on purpose?',
            choices: [
              'He hurried back blushing after it slipped into his sheet music',
              'Master Lin had already mailed him a signed copy of the star-clock blueprint',
              'He returned the scroll only after the baker called police',
              'He never actually entered the workshop on Tuesday morning',
            ],
            correctIndex: 0,
            explanation:
              'His embarrassed blush and immediate return show it was an honest mix-up with his rolled sheet music.',
          },
          {
            id: 'en-rq-g6-lit-1-q3',
            skillTag: 'Figurative',
            prompt: 'What mood does "ticked in crisp harmony" create at the very beginning of the story?',
            choices: [
              'A chaotic, noisy repair shop where antique clocks are constantly breaking down',
              'A calm, orderly rhythm before the blueprint vanishes',
              'A spooky haunted house where nobody dares to speak',
              'A sleepy summer afternoon where clocks have stopped',
            ],
            correctIndex: 1,
            explanation:
              'Starting with orderly musical harmony sets a calm baseline so the missing blueprint immediately feels like a disruption.',
          },
        ],
      },
      {
        id: 'en-rp-g6-lit-2',
        title: 'The Violin in the Subway Station',
        sentences: [
          'During the Monday rush hour, commuters surged past Platform 4 like a hurried river of briefcases and umbrellas.',
          'Near the tiled pillar, a girl in a patched denim jacket lifted a weathered violin and drew a single silver note across the strings.',
          'At first only a toddler paused, tugging his father’s sleeve; within two minutes, a semicircle of strangers stood silently breathing in the Bach melody.',
          'When the final chord faded, applause echoed off the tunnel arches—reminding everyone that beauty rarely shouts; it simply waits for ears willing to slow down.',
        ],
        spotlightVocab: [
          { word: 'commuters', hint: 'people traveling daily to work or school' },
          { word: 'weathered', hint: 'worn with age and lots of loving use' },
        ],
        questions: [
          {
            id: 'en-rq-g6-lit-2-q1',
            skillTag: 'Main Idea',
            prompt: 'What central theme does this short story convey?',
            choices: [
              'Express subway trains always run much faster whenever classical violin music plays',
              'Pausing to notice everyday beauty brightens a busy day',
              'Brand-new expensive instruments always sound better than old ones',
              'Toddlers should not ride trains during Monday rush hour',
            ],
            correctIndex: 1,
            explanation:
              'The closing line crystallizes the theme: beauty quietly transforms hurried routines whenever people pause to listen.',
          },
          {
            id: 'en-rq-g6-lit-2-q2',
            skillTag: 'Figurative',
            prompt: 'Why does the author compare rush-hour commuters to "a hurried river"?',
            choices: [
              'Heavy rainwater had flooded Platform 4 right before the Monday morning train arrived',
              'It shows the crowd streaming past in one nonstop flow',
              'Everyone on the platform carried fishing poles to a lake',
              'The subway tunnels were painted bright turquoise blue',
            ],
            correctIndex: 1,
            explanation:
              'The simile "like a hurried river" vividly conveys a dense, fast-moving crowd sweeping past without stopping.',
          },
          {
            id: 'en-rq-g6-lit-2-q3',
            skillTag: 'Character & Plot',
            prompt: 'Why is the toddler’s reaction important to the turning point of the scene?',
            choices: [
              'He accidentally dropped his bright red toy drum beside the street violinist’s shoes',
              'His curiosity broke the rush and drew adults to pause',
              'He asked the violinist to stop so he could hear trains',
              'He recognized the violinist as his older sister from home',
            ],
            correctIndex: 1,
            explanation:
              'The toddler is the first person unhurried enough to notice the music, sparking a ripple effect as strangers gather around.',
          },
        ],
      },
    ],
  },
];
