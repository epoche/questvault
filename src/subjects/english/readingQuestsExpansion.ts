import type { ReadingQuestSet } from '../../core/readingTypes';

/**
 * Wave 2 — Grade 3 & Grade 4 English Reading Expansion (4 sets · 8 passages · 24 questions)
 * Fills the G3 (tier 2) and G4 (tier 3) reading gap with practical non-fiction, letters,
 * marine STEM articles, and museum schedule reasoning.
 */
export const EXPANSION_ENGLISH_READING_QUESTS: ReadingQuestSet[] = [
  // ── G3 (tier 2) Set 1: Community Science Fair Poster & Maker Workshop ──
  {
    id: 'en-read-g3-science-poster',
    subjectId: 'english',
    tier: 2,
    title: 'Science Fair Poster & Club News',
    shortTag: 'Practical Texts',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    emblemCollectibleId: 'puppypark-golden-fetch',
    passages: [
      {
        id: 'en-rp-g3-sp-1',
        title: 'Oakridge Community Science Fair Poster',
        sentences: [
          'JOIN US THIS SATURDAY, APRIL 12, FROM 10:00 AM TO 2:30 PM IN THE SCHOOL GYMNASIUM!',
          'Young inventors in Grades 2 through 6 will showcase solar ovens, balloon rockets, and recycled-paper bridges.',
          'Admission is free for all families, and visitors who test at least four booths earn a glow-in-the-dark star badge at the welcome table.',
        ],
        spotlightVocab: [
          { word: 'showcase', hint: 'display proudly for others to see' },
          { word: 'admission', hint: 'the fee or permission needed to enter an event' },
        ],
        questions: [
          {
            id: 'en-rq-g3-sp-1-q1',
            skillTag: 'Text Features',
            prompt: 'Where and when does the Oakridge Community Science Fair take place?',
            choices: [
              'Sunday afternoon in the quiet upstairs public library auditorium',
              'Saturday, April 12, 10:00 AM–2:30 PM in the gym',
              'Friday evening on the grass soccer field',
              'Monday morning in the cafeteria',
            ],
            correctIndex: 1,
            explanation: 'The first line of the poster lists Saturday, April 12, 10:00 AM–2:30 PM in the school gymnasium.',
          },
          {
            id: 'en-rq-g3-sp-1-q2',
            skillTag: 'Key Details',
            prompt: 'How can a visitor earn a glow-in-the-dark star badge?',
            choices: [
              'By paying ten dollars at the entrance gate',
              'By bringing a recycled-paper bridge built at home to the science fair',
              'By testing four booths and visiting the welcome table',
              'By staying until midnight',
            ],
            correctIndex: 2,
            explanation: 'The third sentence explains that testing at least four booths earns the star badge at the welcome table.',
          },
          {
            id: 'en-rq-g3-sp-1-q3',
            skillTag: 'Context Clues',
            prompt: 'What does the phrase "Admission is free" mean?',
            choices: [
              'Families do not pay money to enter',
              'Only Grade 6 students may walk inside the gymnasium',
              'Visitors must reserve tickets two weeks before the science fair',
              'All booths give away free solar ovens',
            ],
            correctIndex: 0,
            explanation: '"Admission" is entry into an event, so "free admission" means it costs nothing to come in.',
          },
        ],
      },
      {
        id: 'en-rp-g3-sp-2',
        title: 'Paper Airplane Engineering Rules',
        sentences: [
          'Every glider in the gym contest must be folded from one single sheet of standard printer paper—no tape, glue, or paperclips allowed.',
          'Before your official throw, you may take two practice launches behind the blue starting line to adjust your wing flaps.',
          'Judges measure the straight distance from the starting line to where the nose of the plane first touches the floor.',
        ],
        spotlightVocab: [
          { word: 'adjust', hint: 'make a small change so something works better' },
          { word: 'official', hint: 'the real contest attempt that counts for a score' },
        ],
        questions: [
          {
            id: 'en-rq-g3-sp-2-q1',
            skillTag: 'Key Details',
            prompt: 'Which item is NOT allowed on your contest glider?',
            choices: [
              'One sheet of standard printer paper',
              'Folded wing flaps',
              'A paperclip or piece of tape',
              'Two practice throws before the real launch',
            ],
            correctIndex: 2,
            explanation: 'The first rule clearly states "no tape, glue, or paperclips allowed."',
          },
          {
            id: 'en-rq-g3-sp-2-q2',
            skillTag: 'Inference',
            prompt: 'Why does the contest give builders two practice launches before the official throw?',
            choices: [
              'So builders can test and adjust wing flaps',
              'So judges can pick the brightest colored paper from across the gym',
              'So paper planes fly out the gym doors',
              'So everyone forgets the starting line',
            ],
            correctIndex: 0,
            explanation: 'The second sentence explains the practice launches let you adjust your wing flaps.',
          },
          {
            id: 'en-rq-g3-sp-2-q3',
            skillTag: 'Key Details',
            prompt: 'How do the judges measure a throw?',
            choices: [
              'By counting how many loops the plane makes while gliding across the gym',
              'By weighing the sheet of paper on a scale',
              'By timing how long it takes to fold wings',
              'From the blue line to where the nose first lands',
            ],
            correctIndex: 3,
            explanation: 'Judges measure straight from the starting line to where the plane’s nose first touches the floor.',
          },
        ],
      },
    ],
  },

  // ── G3 (tier 2) Set 2: Letters to a Pen Pal in Taipei ──
  {
    id: 'en-read-g3-penpal-letters',
    subjectId: 'english',
    tier: 2,
    title: 'Letters Across the Pacific',
    shortTag: 'Pen Pal Letters',
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
    emblemCollectibleId: 'thanksgiving-acorn-turkey',
    passages: [
      {
        id: 'en-rp-g3-pp-1',
        title: 'A Letter to My Pen Pal in Taipei',
        sentences: [
          'Dear Kevin, Thank you for sending the colorful sticker of Taipei 101 and the photo of your school’s mango tree!',
          'Here in California, autumn mornings feel crisp, so our class went on a nature hike to sketch acorns and red maple leaves.',
          'Next month I am going to bake pineapple tarts with my mom—can you tell me your favorite after-school snack in Taiwan? Your friend, Chloe.',
        ],
        spotlightVocab: [
          { word: 'crisp', hint: 'cool, fresh, and invigorating (describing air or weather)' },
          { word: 'sketch', hint: 'make a quick, simple drawing' },
        ],
        questions: [
          {
            id: 'en-rq-g3-pp-1-q1',
            skillTag: 'Key Details',
            prompt: 'Who wrote this letter, and where does the writer live?',
            choices: [
              'Kevin wrote it from Taipei',
              'Chloe wrote it from California',
              'Chloe’s teacher wrote it from a bakery',
              'Kevin’s mom wrote it from New York',
            ],
            correctIndex: 1,
            explanation: 'The letter begins "Dear Kevin," mentions "Here in California," and signs off "Your friend, Chloe."',
          },
          {
            id: 'en-rq-g3-pp-1-q2',
            skillTag: 'Context Clues',
            prompt: 'In the second sentence, what does "crisp" mean when describing autumn mornings?',
            choices: [
              'Crunchy like a potato chip',
              'Extremely hot and stormy',
              'Cool and refreshingly fresh',
              'Dark and hard to see through',
            ],
            correctIndex: 2,
            explanation: 'When used for weather, "crisp" describes pleasantly cool, fresh air.',
          },
          {
            id: 'en-rq-g3-pp-1-q3',
            skillTag: 'Key Details',
            prompt: 'What question does Chloe ask Kevin at the end of her letter?',
            choices: [
              'What his favorite after-school snack is',
              'How tall Taipei 101 stands in meters',
              'Whether he likes sketching red maple leaves on autumn hikes',
              'When California starts summer vacation',
            ],
            correctIndex: 0,
            explanation: 'Chloe asks, "can you tell me your favorite after-school snack in Taiwan?"',
          },
        ],
      },
      {
        id: 'en-rp-g3-pp-2',
        title: 'Kevin’s Reply from Taipei',
        sentences: [
          'Dear Chloe, Your pineapple tarts sound delicious, and I would love to try drawing California oak leaves one day!',
          'My favorite after-school snack is a warm red-bean wheel cake from the tiny stand right outside our school gate.',
          'When it rains in Taipei, the steam rising from the griddle smells sweet and cozy, and I always share half with my little sister. Best wishes, Kevin.',
        ],
        spotlightVocab: [
          { word: 'griddle', hint: 'a flat metal cooking surface used for pancakes or cakes' },
          { word: 'cozy', hint: 'warm, comfortable, and inviting' },
        ],
        questions: [
          {
            id: 'en-rq-g3-pp-2-q1',
            skillTag: 'Key Details',
            prompt: 'What is Kevin’s favorite after-school snack?',
            choices: [
              'Cold mango shaved ice with condensed milk',
              'Peanut butter toast',
              'Chocolate chip cookies',
              'A warm red-bean wheel cake',
            ],
            correctIndex: 3,
            explanation: 'Kevin writes that his favorite snack is a warm red-bean wheel cake from outside his school gate.',
          },
          {
            id: 'en-rq-g3-pp-2-q2',
            skillTag: 'Inference',
            prompt: 'What detail shows that Kevin is thoughtful and generous?',
            choices: [
              'He walks home quickly before heavy afternoon rainstorms reach the street',
              'He always shares half his wheel cake with his sister',
              'He wants to draw oak leaves in class',
              'He lives near a tall skyscraper',
            ],
            correctIndex: 1,
            explanation: 'Always sharing half of his favorite treat with his little sister shows generosity and kindness.',
          },
          {
            id: 'en-rq-g3-pp-2-q3',
            skillTag: 'Main Idea',
            prompt: 'What do both Chloe’s and Kevin’s letters have in common?',
            choices: [
              'Both describe snowy mountain trails and winter camping trips',
              'Both complain about rainy weather',
              'Both share favorite snacks and curiosity about each other',
              'Both invite friends to a science fair',
            ],
            correctIndex: 2,
            explanation: 'Both pen pals talk warmly about tasty snacks (pineapple tarts, wheel cakes) and show genuine interest in each other’s worlds.',
          },
        ],
      },
    ],
  },

  // ── G4 (tier 3) Set 3: How Coral Reefs Work (Marine STEM) ──
  {
    id: 'en-read-g4-coral-reefs',
    subjectId: 'english',
    tier: 3,
    title: 'Ocean Cities: How Coral Reefs Work',
    shortTag: 'Marine Science',
    accentHex: '#0284C7',
    bgHex: '#F0F9FF',
    emblemCollectibleId: 'deepsea-sea-bunny',
    passages: [
      {
        id: 'en-rp-g4-cr-1',
        title: 'Tiny Builders of Underwater Cities',
        sentences: [
          'Although coral reefs look like colorful underwater rocks or gardens, they are actually built by millions of tiny animals called coral polyps.',
          'Inside each polyp live microscopic algae that use sunlight to make food for the coral while receiving a safe limestone home in return.',
          'Even though reefs cover less than one percent of the ocean floor, they shelter roughly a quarter of all marine species on Earth.',
        ],
        spotlightVocab: [
          { word: 'microscopic', hint: 'too tiny to see without a microscope' },
          { word: 'shelter', hint: 'protect and give a safe home to' },
        ],
        questions: [
          {
            id: 'en-rq-g4-cr-1-q1',
            skillTag: 'Key Details',
            prompt: 'What actually builds coral reefs?',
            choices: [
              'Millions of tiny animals called coral polyps',
              'Deep underwater volcanoes erupting glowing piles of lava sand',
              'Giant whales stacking smooth pebbles',
              'Seaweed roots turning into plastic',
            ],
            correctIndex: 0,
            explanation: 'The first sentence explains that coral reefs are built by millions of tiny animals called coral polyps.',
          },
          {
            id: 'en-rq-g4-cr-1-q2',
            skillTag: 'Inference',
            prompt: 'How do coral polyps and microscopic algae help each other?',
            choices: [
              'The polyps chase sharks while the algae sing',
              'Algae make food with sunlight, and coral gives them shelter',
              'The algae carve deep underwater tunnels while the coral freezes warm seawater',
              'They live in separate oceans',
            ],
            correctIndex: 1,
            explanation: 'It is a mutual partnership: algae use sunlight to make food, and polyps provide a safe limestone home.',
          },
          {
            id: 'en-rq-g4-cr-1-q3',
            skillTag: "Author's Purpose",
            prompt: 'Why does the author mention that reefs cover less than 1% of the ocean floor yet shelter about a quarter of marine species?',
            choices: [
              'To argue that deep oceans are too empty for marine biologists to explore',
              'To prove coral reefs are the largest landform on Earth',
              'To show how vital and biodiversity-rich coral reefs are',
              'To explain why fish prefer freshwater rivers',
            ],
            correctIndex: 2,
            explanation: 'Contrasting their tiny area (<1%) with their huge share of ocean life (~25%) emphasizes how vital reefs are.',
          },
        ],
      },
      {
        id: 'en-rp-g4-cr-2',
        title: 'Protecting Kenting’s Reefs',
        sentences: [
          'When ocean water grows unusually warm, stressed coral polyps expel their helpful algae and turn ghostly white—a warning sign known as coral bleaching.',
          'Marine biologists in southern Taiwan’s Kenting National Park monitor reef temperatures and grow baby coral fragments in underwater nurseries.',
          'Swimmers can help too by never stepping on live coral and choosing reef-safe sunscreen without harsh chemicals.',
        ],
        spotlightVocab: [
          { word: 'expel', hint: 'push or force out' },
          { word: 'nurseries', hint: 'protected places where young plants or corals grow safely' },
        ],
        questions: [
          {
            id: 'en-rq-g4-cr-2-q1',
            skillTag: 'Cause & Effect',
            prompt: 'What causes coral bleaching when ocean temperatures rise too high?',
            choices: [
              'Stressed polyps expel their colorful algae and turn white',
              'Careless snorkelers accidentally brush white waterproof paint across the reef rocks',
              'Cold winter snow falls directly onto reefs',
              'Baby corals hide inside underwater nurseries',
            ],
            correctIndex: 0,
            explanation: 'Warm water stresses the polyps so they expel the algae that give them food and color, turning the coral white.',
          },
          {
            id: 'en-rq-g4-cr-2-q2',
            skillTag: 'Key Details',
            prompt: 'How are marine biologists in Kenting National Park actively helping reefs recover?',
            choices: [
              'By draining the shallow bays every summer',
              'By catching every colorful reef fish and transferring them to indoor city aquariums',
              'By blocking sunlight from reaching reefs',
              'By tracking temperatures and growing coral in underwater nurseries',
            ],
            correctIndex: 3,
            explanation: 'The second sentence states biologists monitor reef temperatures and grow baby coral fragments in underwater nurseries.',
          },
          {
            id: 'en-rq-g4-cr-2-q3',
            skillTag: 'Inference',
            prompt: 'Which action by a beach visitor best protects a coral reef?',
            choices: [
              'Standing on flat coral heads to take a long rest while snorkeling near shore',
              'Breaking off a small branch as a souvenir',
              'Using reef-safe sunscreen and avoiding live coral',
              'Leaving plastic snack wrappers on the sand',
            ],
            correctIndex: 2,
            explanation: 'The third sentence recommends never stepping on live coral and using reef-safe sunscreen.',
          },
        ],
      },
    ],
  },

  // ── G4 (tier 3) Set 4: Reading a Museum Map & Schedule ──
  {
    id: 'en-read-g4-museum-guide',
    subjectId: 'english',
    tier: 3,
    title: 'Natural Science Museum Map & Schedule',
    shortTag: 'Charts & Schedules',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    emblemCollectibleId: 'deepsea-flap-octo',
    passages: [
      {
        id: 'en-rp-g4-mg-1',
        title: 'Taichung Science Museum Visitor Guide',
        sentences: [
          'FLOOR 1 houses the Dinosaur Hall (West Wing) and the Hands-On Optics Lab (East Wing), while FLOOR 2 features the Space Theater and Tropical Botanical Dome bridge.',
          'The Space Theater screens "Journey Through Saturn’s Rings" at 10:30 AM, 1:00 PM, and 3:30 PM; doors close strictly five minutes before showtime.',
          'Strollers and large backpacks must be stored in the free coin-return lockers beside the North Entrance before entering the theater.',
        ],
        spotlightVocab: [
          { word: 'strictly', hint: 'exactly following a rule with no exceptions' },
          { word: 'wing', hint: 'a side section or branch of a large building' },
        ],
        questions: [
          {
            id: 'en-rq-g4-mg-1-q1',
            skillTag: 'Text Features',
            prompt: 'If a visitor wants to see both the Dinosaur Hall and the Hands-On Optics Lab, which floor should they explore?',
            choices: ['Floor 1', 'Floor 2', 'The Basement', 'Only the outdoor courtyard'],
            correctIndex: 0,
            explanation: 'Floor 1 contains both the Dinosaur Hall (West Wing) and the Hands-On Optics Lab (East Wing).',
          },
          {
            id: 'en-rq-g4-mg-1-q2',
            skillTag: 'Text Features',
            prompt: 'Hannah wants to watch the 1:00 PM Space Theater show. What is the LATEST time she can enter the theater doors?',
            choices: ['1:05 PM', '12:55 PM', '12:30 PM', '1:00 PM sharp after doors lock'],
            correctIndex: 1,
            explanation: 'Doors close five minutes before showtime, so for the 1:00 PM show she must enter by 12:55 PM.',
          },
          {
            id: 'en-rq-g4-mg-1-q3',
            skillTag: 'Key Details',
            prompt: 'Where should families store a large backpack before going into the Space Theater?',
            choices: [
              'Under the giant fossil skeleton inside the West Wing Dinosaur Hall',
              'On the Tropical Botanical Dome bridge',
              'In the coin-return lockers by the North Entrance',
              'Inside the Hands-On Optics Lab',
            ],
            correctIndex: 2,
            explanation: 'The third sentence instructs visitors to store large backpacks in the coin-return lockers beside the North Entrance.',
          },
        ],
      },
      {
        id: 'en-rp-g4-mg-2',
        title: 'Planning a Half-Day Museum Route',
        sentences: [
          'The Lin family arrives at 9:45 AM and wants to visit the Dinosaur Hall (35 minutes), catch the 10:30 AM Space Theater show (40 minutes), and eat lunch at noon.',
          'Seeing that 35 minutes in the Dinosaur Hall would make them arrive at 10:20 AM—just five minutes before theater doors close—Mom suggests adjusting their route by saving the Optics Lab for after the show.',
          'Because the show ends at 11:10 AM, they still have fifty full minutes to experiment with prisms and mirrors before heading to the café at 12:00 PM.',
        ],
        spotlightVocab: [
          { word: 'route', hint: 'a planned path or order of stops' },
          { word: 'experiment', hint: 'try out tests to see how something works' },
        ],
        questions: [
          {
            id: 'en-rq-g4-mg-2-q1',
            skillTag: 'Inference',
            prompt: 'Why did Mom suggest visiting the Optics Lab AFTER the 10:30 AM show instead of before?',
            choices: [
              'Because the Hands-On Optics Lab stays locked for school tours until 4:00 PM',
              'Dinosaur Hall ends at 10:20 AM, leaving no time before 10:25 doors close',
              'Because nobody in the family enjoys mirrors or prisms',
              'Because lunch is served inside the Space Theater',
            ],
            correctIndex: 1,
            explanation: 'Arriving at 9:45 AM plus 35 minutes reaches 10:20 AM—leaving only 5 minutes before the 10:25 AM door cutoff.',
          },
          {
            id: 'en-rq-g4-mg-2-q2',
            skillTag: 'Key Details',
            prompt: 'How many minutes does the family have in the Optics Lab between the end of the show and lunch?',
            choices: ['15 minutes', '35 minutes', '50 minutes', '90 minutes'],
            correctIndex: 2,
            explanation: 'The show ends at 11:10 AM and lunch is at 12:00 PM, leaving 50 minutes for the Optics Lab.',
          },
          {
            id: 'en-rq-g4-mg-2-q3',
            skillTag: 'Inference',
            prompt: 'What planning strategy helped the Lin family fit every activity smoothly without rushing?',
            choices: [
              'Skipping the Space Theater show completely to spend the morning at the café',
              'Arriving two hours after noon',
              'Running through Dinosaur Hall in five minutes',
              'Planning around fixed showtimes first, then placing flexible halls',
            ],
            correctIndex: 3,
            explanation: 'By anchoring their route around the fixed 10:30 AM showtime, they comfortably fit both flexible halls before lunch.',
          },
        ],
      },
    ],
  },
];
