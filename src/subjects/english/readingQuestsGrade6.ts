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
              'It was the heaviest bronze statue ever pulled from the ocean floor',
              'It used interlocking gears to compute astronomical cycles over 2,000 years ago',
              'It was powered by steam and built during the Renaissance',
              'It belonged to an Olympic sprinter who lost it during a race',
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
              'The gears were hidden inside a corroded lump fused together by seawater',
              'The sponge divers accidentally threw away the outer wooden box',
              'The Greek island museum forbade anyone from touching the metal',
              'Ancient bronze glows only when photographed in complete darkness',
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
              'Freshly polished until it shines like a mirror',
              'Carefully painted with colorful ocean patterns',
              'Slowly eaten away and crusted over by rust or saltwater',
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
              'Papyrus reeds could grow inside stone library basements without sunlight',
              'Lightweight papyrus scrolls made writing, storing, and copying knowledge practical',
              'Visiting ships traded heavy clay tablets for Egyptian wooden boats',
              'Alexandria banned all poetry so only astronomy books stayed on the shelves',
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
              'They wanted to prevent sailors from ever reading on long voyages',
              'They eagerly prized collecting knowledge from every corner of the world',
              'They had run completely out of Nile reeds to make new scrolls',
              'They believed only local poets should write books for the library',
            ],
            correctIndex: 1,
            explanation:
              'Borrowing and copying every scroll on arriving ships shows how deeply Alexandria’s leaders valued gathering all human knowledge in one place.',
          },
          {
            id: 'en-rq-g6-anc-2-q3',
            skillTag: 'Context Clues',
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
        title: 'Glowing Cities in the Midnight Zone',
        sentences: [
          'More than a thousand meters beneath the ocean waves lies the midnight zone, a freezing world untouched by sunlight.',
          'Yet this ink-black abyss is far from lifeless: nearly four out of five deep-sea creatures generate their own bioluminescent glow.',
          'Anglerfish dangle lantern-like lures to attract curious prey, while tiny vampire squids release clouds of sparkling blue mucus to dazzle predators.',
          'For marine biologists exploring in submarines, these living constellations reveal how evolution invents brilliant tools for extreme habitats.',
        ],
        spotlightVocab: [
          { word: 'abyss', hint: 'vast, deep, dark space' },
          { word: 'bioluminescent', hint: 'producing natural living light' },
        ],
        questions: [
          {
            id: 'en-rq-g6-ocn-1-q1',
            skillTag: 'Main Idea',
            prompt: 'Which sentence best summarizes the main idea of this passage?',
            choices: [
              'Submarines can no longer dive deeper than one thousand meters safely',
              'Even in total darkness, deep-sea animals thrive by using natural light for survival',
              'Vampire squids are the only creatures capable of glowing underwater',
              'Sunlight reaches the ocean floor only during summer months',
            ],
            correctIndex: 1,
            explanation:
              'The passage highlights how 80% of midnight-zone creatures produce bioluminescent light to hunt prey or escape predators in complete darkness.',
          },
          {
            id: 'en-rq-g6-ocn-1-q2',
            skillTag: 'Figurative',
            prompt: 'Why does the author call deep-sea animals "living constellations"?',
            choices: [
              'They swim in exact triangles shaped like summer stars',
              'Their glowing bodies shine against dark water like stars in the night sky',
              'They float up to the surface whenever the moon is full',
              'Biologists named every squid species after a famous planet',
            ],
            correctIndex: 1,
            explanation:
              'This vivid metaphor compares glowing ocean creatures scattered through pitch-black water to bright star constellations in a night sky.',
          },
          {
            id: 'en-rq-g6-ocn-1-q3',
            skillTag: 'Inference',
            prompt: 'How do anglerfish and vampire squids use light in opposite ways?',
            choices: [
              'Anglerfish use light to hunt prey, while vampire squids use light to escape predators',
              'Anglerfish use light to warm the water, while vampire squids use light to sleep',
              'Anglerfish glow only in daylight, while vampire squids glow only at noon',
              'Both animals flash red lights solely to signal nearby submarines',
            ],
            correctIndex: 0,
            explanation:
              'Anglerfish dangle glowing lures to attract prey (hunting), whereas vampire squids spray sparkling clouds to dazzle predators (defense).',
          },
        ],
      },
      {
        id: 'en-rp-g6-ocn-2',
        title: 'Kelp Forests: Underwater Skyscrapers',
        sentences: [
          'Along cool Pacific coastlines, giant kelp can race upward half a meter in a single sunny day, forming towering underwater forests.',
          'Tiny gas-filled bladders at the base of each blade act like miniature balloons, lifting the leafy canopy toward the sunlight.',
          'Sea otters anchor themselves in the swaying fronds while napping—and by munching hungry purple sea urchins, they act as a keystone helper that keeps the entire forest healthy.',
          'Whenever otter populations drop, unchecked urchins chew through kelp holdfasts (the root-like anchors gripping the reef) and turn vibrant underwater cities into bare rocky deserts.',
        ],
        spotlightVocab: [
          { word: 'canopy', hint: 'high leafy roof of a forest' },
          { word: 'unchecked', hint: 'growing without any natural limit' },
        ],
        questions: [
          {
            id: 'en-rq-g6-ocn-2-q1',
            skillTag: 'Inference',
            prompt: 'Why does the passage call sea otters a "keystone" helper in kelp forests?',
            choices: [
              'Otters plant new kelp seeds along sandy beaches every autumn',
              'By eating sea urchins, otters stop urchins from destroying the kelp forest',
              'Otters fill the kelp’s gas bladders with air bubbles while diving',
              'Otters scare away large whales from swimming near Pacific shores',
            ],
            correctIndex: 1,
            explanation:
              'Without otters eating purple sea urchins, urchins overgraze kelp holdfasts and collapse the whole ecosystem.',
          },
          {
            id: 'en-rq-g6-ocn-2-q2',
            skillTag: 'Context Clues',
            prompt: 'What is the job of the tiny gas-filled bladders on giant kelp?',
            choices: [
              'They trap hungry sea urchins inside sticky bubbles',
              'They help kelp blades float upward toward sunlight',
              'They store freshwater for sleeping sea otters',
              'They keep the kelp frozen during warm summer currents',
            ],
            correctIndex: 1,
            explanation:
              'Sentence 2 explains that the gas-filled bladders "act like miniature balloons, lifting the leafy canopy toward the sunlight."',
          },
          {
            id: 'en-rq-g6-ocn-2-q3',
            skillTag: 'Figurative',
            prompt: 'Why does the title compare kelp forests to "Underwater Skyscrapers"?',
            choices: [
              'Giant kelp grows tall and straight, housing many ocean creatures on different levels',
              'Kelp stalks are built out of hard steel and glass',
              'People live in floating apartments anchored to the kelp canopy',
              'Kelp grows only inside crowded harbor cities',
            ],
            correctIndex: 0,
            explanation:
              'Calling kelp forests "underwater skyscrapers" highlights both their towering height and how they shelter bustling marine communities.',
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
              'She ignored their weight worries and planted flowers secretly on Sunday',
              'She addressed their safety concern with an engineer’s data, a budget, and a care plan',
              'She promised every board member a jar of homemade lavender honey',
              'She asked the mayor to force the school to rebuild the gymnasium',
            ],
            correctIndex: 1,
            explanation:
              'Instead of arguing emotionally, Priya partnered with an engineer to verify lightweight trays and presented a concrete budget, diagram, and maintenance schedule.',
          },
          {
            id: 'en-rq-g6-civ-1-q2',
            skillTag: 'Main Idea',
            prompt: 'What unexpected bonus did the rooftop garden create besides helping butterflies?',
            choices: [
              'It lowered temperatures in the classrooms right underneath the roof',
              'It doubled the size of the school’s indoor basketball court',
              'It produced enough fruit to supply the whole town market',
              'It prevented rain from ever falling on the schoolyard',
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
              'They canceled Screen-Free Sundays completely after hearing complaints',
              'They banned every phone, tablet, and computer for the entire weekend',
              'They created a balanced pledge pausing passive scrolling while allowing creative or family use',
              'They asked only teachers to unplug while students kept playing games',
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
              'A scoreboard tally used during family board games',
              'A reasonable opposing perspective added to a discussion',
              'A broken charger that stops a tablet from turning on',
              'A strict punishment for breaking a classroom pledge',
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
              'White flour handprints stamped across the brass pendulum',
              'Sparkling golden rosin dust left on the desk drawer handle',
              'A torn receipt tucked beneath the oak workbench',
            ],
            correctIndex: 2,
            explanation:
              'Tessa spotted golden rosin flakes—used exclusively on violin bows—proving the violinist had touched the drawer.',
          },
          {
            id: 'en-rq-g6-lit-1-q2',
            skillTag: 'Inference',
            prompt: 'How do we know the violinist did NOT steal the blueprint on purpose?',
            choices: [
              'He hurried back blushing because the scroll had slipped into his sheet music',
              'Master Lin had already mailed him a copy the week before',
              'He returned the blueprint only after the baker called the police',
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
              'A chaotic, noisy workshop where clocks are always breaking',
              'A peaceful, orderly rhythm that makes the sudden disappearance stand out',
              'A spooky haunted house where nobody dares to speak',
              'A sleepy summer afternoon where all the clocks have stopped',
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
              'Subway trains always run faster when classical music plays',
              'Slowing down to notice everyday artistry can brighten even the busiest day',
              'Brand-new expensive instruments always sound better than old ones',
              'Toddlers should never ride the train during Monday rush hour',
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
              'Rainwater had flooded Platform 4 before the train arrived',
              'It shows the crowd streaming rapidly forward in one nonstop current',
              'Everyone on the platform was carrying fishing poles to a lake',
              'The subway tunnels were painted bright turquoise blue',
            ],
            correctIndex: 1,
            explanation:
              'The simile "like a hurried river" vividly conveys a dense, fast-moving crowd sweeping past without stopping.',
          },
          {
            id: 'en-rq-g6-lit-2-q3',
            skillTag: 'Inference',
            prompt: 'Why is the toddler’s reaction important to the turning point of the scene?',
            choices: [
              'He accidentally dropped his toy drum beside the violinist’s shoes',
              'His curiosity broke the rush-hour spell and encouraged adults to pause too',
              'He asked the violinist to stop playing so he could hear the train',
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
