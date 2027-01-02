import type { ReadingQuestSet } from '../../core/readingTypes';

/**
 * Phase 11B English Reading Expansion — 4 new sets (8 passages / 24 questions):
 * - 2 Grade 2 (`tier: 1`) picture-book-style short stories
 * - 2 Grade 5 (`tier: 4`) nonfiction & inference passages
 * Split into leaf chunk `subject-english-phase11`.
 */
export const PHASE11_ENGLISH_READING_QUESTS: ReadingQuestSet[] = [
  // ═══════════ GRADE 2 (tier: 1) — 2 SETS ═══════════
  {
    id: 'en-read-p11-g2-treehouse',
    subjectId: 'english',
    tier: 1,
    title: 'Treehouse Club Days',
    shortTag: 'G2 Story',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
    emblemCollectibleId: 'critter-sprout-bunny',
    passages: [
      {
        id: 'en-rp-p11-g2-th-1',
        title: 'The Rope-Basket Elevator',
        sentences: [
          'Leo and Maya wanted to bring warm cocoa up to their maple treehouse without spilling a single drop.',
          'Climbing the wooden ladder with a full cup was way too bumpy and wobbly.',
          'Clever Maya tied a sturdy picnic basket to a long blue rope and looped it over a smooth branch.',
          'Leo packed two lidded mugs inside, tugged the rope gently, and cheered as the cocoa elevator floated right up!',
        ],
        spotlightVocab: [
          { word: 'bumpy', hint: 'shaky and uneven' },
          { word: 'sturdy', hint: 'strong and steady' },
        ],
        questions: [
          {
            id: 'en-rq-p11-g2-th-1-q1',
            skillTag: 'Character & Plot',
            prompt: 'What problem did Leo and Maya need to solve?',
            choices: [
              'Their wooden treehouse ladder was missing two cracked steps near the top',
              'They wanted to lift cocoa up without spilling',
              'They ran out of blue rope at the shop',
              'A backyard squirrel drank their warm cocoa',
            ],
            correctIndex: 1,
            explanation: 'The first two sentences explain that carrying cups up the ladder was too wobbly, so they needed a spill-free way to lift the cocoa.',
          },
          {
            id: 'en-rq-p11-g2-th-1-q2',
            skillTag: 'Inference',
            prompt: 'Why did Leo put lids on the mugs before pulling the rope?',
            choices: [
              'To keep cocoa warm and prevent splashes',
              'To make the woven picnic basket feel much heavier on the rope',
              'Because the mugs had no handles',
              'To hide the mugs from Maya',
            ],
            correctIndex: 0,
            explanation: 'Using lidded mugs keeps the hot cocoa safe from spilling while the basket swings upward.',
          },
          {
            id: 'en-rq-p11-g2-th-1-q3',
            skillTag: 'Context Clues',
            prompt: 'What does "sturdy" tell you about the picnic basket?',
            choices: [
              'It was painted bright sunny yellow',
              'It was tiny enough to fit inside a winter coat pocket',
              'It was strong enough to lift the mugs safely',
              'It was folded out of tissue paper',
            ],
            correctIndex: 2,
            explanation: 'A basket that lifts two full mugs on a rope must be strong and steady—that is what "sturdy" means.',
          },
        ],
      },
      {
        id: 'en-rp-p11-g2-th-2',
        title: 'Rainy-Day Blanket Fort',
        sentences: [
          'When spring rain tapped against the bedroom window, Nora felt disappointed that soccer practice was canceled.',
          'Instead of frowning all afternoon, she clipped two patterned bedsheets across the backs of four dining chairs.',
          'Inside the cozy tent, Nora lined up fluffy pillows, clicked on a star flashlight, and read comic books with her puppy.',
          'By dinnertime, Nora smiled and decided rainy Saturdays could be just as fun as sunny ones.',
        ],
        spotlightVocab: [
          { word: 'disappointed', hint: 'sad when plans change' },
          { word: 'cozy', hint: 'warm, snug, and comfy' },
        ],
        questions: [
          {
            id: 'en-rq-p11-g2-th-2-q1',
            skillTag: 'Character & Plot',
            prompt: 'How did Nora’s mood change from the start to the end of the story?',
            choices: [
              'She went from sleepy to worried about the dark storm',
              'She went from disappointed to cheerful and creative',
              'She stayed upset until outdoor soccer started again next weekend',
              'She felt annoyed that her puppy crawled inside',
            ],
            correctIndex: 1,
            explanation: 'At first Nora felt disappointed, yet building the cozy fort turned her rainy afternoon into a cheerful adventure.',
          },
          {
            id: 'en-rq-p11-g2-th-2-q2',
            skillTag: 'Key Details',
            prompt: 'What did Nora use to build the walls and roof of her fort?',
            choices: [
              'Heavy cardboard moving boxes taped together with silver duct tape',
              'Wooden treehouse boards and a rope',
              'Two patterned sheets clipped to four dining chairs',
              'Three umbrellas from the hallway closet',
            ],
            correctIndex: 2,
            explanation: 'The second sentence says she clipped two patterned bedsheets across four dining chairs.',
          },
          {
            id: 'en-rq-p11-g2-th-2-q3',
            skillTag: 'Main Idea',
            prompt: 'What lesson does Nora’s afternoon show?',
            choices: [
              'Imagination can turn a rainy day into fun',
              'Youth soccer games should always be played inside a bright school gym',
              'Star flashlights work better outside in rain',
              'Puppies enjoy comic books more than treats',
            ],
            correctIndex: 0,
            explanation: 'Nora made the best of canceled plans by inventing a joyful indoor fort.',
          },
        ],
      },
    ],
  },
  {
    id: 'en-read-p11-g2-garden-pals',
    subjectId: 'english',
    tier: 1,
    title: 'Sunny Garden Helpers',
    shortTag: 'G2 Nature',
    accentHex: '#16A34A',
    bgHex: '#F0FDF4',
    emblemCollectibleId: 'critter-acorn-hedgehog',
    passages: [
      {
        id: 'en-rp-p11-g2-gp-1',
        title: 'The Tiny Ladybug Patrol',
        sentences: [
          'Eli noticed tiny green bugs nibbling the soft leaves of his backyard rosebush.',
          'Before he could worry, five bright red ladybugs fluttered down like shiny polka-dot helicopters.',
          'Each hungry ladybug walked along the stems and gobbled up the pesky leaf-eaters.',
          'Grandma explained that ladybugs are nature’s gentle garden helpers who keep flowers healthy without sprays.',
        ],
        spotlightVocab: [
          { word: 'nibbling', hint: 'taking tiny quick bites' },
          { word: 'pesky', hint: 'annoying and troublesome' },
        ],
        questions: [
          {
            id: 'en-rq-p11-g2-gp-1-q1',
            skillTag: 'Main Idea',
            prompt: 'Why does Grandma call ladybugs "nature’s gentle garden helpers"?',
            choices: [
              'They carry tiny raindrops to water thirsty rosebushes during dry summer weeks',
              'They eat pesky bugs so garden flowers stay healthy',
              'They paint red spots onto green leaves',
              'They dig deep holes for planting rose seeds',
            ],
            correctIndex: 1,
            explanation: 'Ladybugs protect garden plants naturally by eating the tiny leaf-eating bugs.',
          },
          {
            id: 'en-rq-p11-g2-gp-1-q2',
            skillTag: 'Figurative',
            prompt: 'Why does the author compare the ladybugs to "shiny polka-dot helicopters"?',
            choices: [
              'To show they are noisy and huge like airplanes',
              'To picture their spotted wings hovering down gently',
              'To tell readers Eli was flying remote-control toy helicopters in his yard',
              'To explain that ladybugs can lift heavy stones',
            ],
            correctIndex: 1,
            explanation: 'The simile paints a fun picture of spotted red ladybugs flying gently down onto the bush.',
          },
          {
            id: 'en-rq-p11-g2-gp-1-q3',
            skillTag: 'Context Clues',
            prompt: 'What does the word "nibbling" mean in the first sentence?',
            choices: [
              'Taking small quick bites',
              'Sleeping under a flower petal',
              'Singing a loud evening song',
              'Jumping over the garden fence',
            ],
            correctIndex: 0,
            explanation: 'Tiny bugs chewing small pieces out of soft leaves shows that "nibbling" means taking tiny bites.',
          },
        ],
      },
      {
        id: 'en-rp-p11-g2-gp-2',
        title: 'Sam’s Tall Sunflower',
        sentences: [
          'In April, Sam pressed one striped sunflower seed into a sunny pot filled with damp soil.',
          'Every morning before school, he checked the pot and gave the soil a gentle shower from his watering can.',
          'Soon a green sprout popped up, stretched taller than his mailbox, and opened a golden blossom wide as a dinner plate.',
          'By September, cheerful chickadees perched right on the flower head to munch its fresh seeds.',
        ],
        spotlightVocab: [
          { word: 'sprout', hint: 'a brand-new baby green stem' },
          { word: 'blossom', hint: 'an open flower' },
        ],
        questions: [
          {
            id: 'en-rq-p11-g2-gp-2-q1',
            skillTag: 'Cause & Effect',
            prompt: 'What happened right after Sam watered the pot every morning?',
            choices: [
              'Chickadees immediately ate the dry seed',
              'A green sprout popped up and grew tall',
              'Winter snow covered the sunny mailbox',
              'Sam moved the pot into a dark closet',
            ],
            correctIndex: 1,
            explanation: 'With sunlight and daily watering, the seed sprouted into a tall green plant before blooming.',
          },
          {
            id: 'en-rq-p11-g2-gp-2-q2',
            skillTag: 'Inference',
            prompt: 'Why did the chickadees visit Sam’s sunflower in September?',
            choices: [
              'To hide from the bright afternoon sun',
              'To munch the ripe sunflower seeds in the bloom',
              'To borrow Sam’s bright green garden watering can from the porch',
              'To build a winter nest out of yellow petals',
            ],
            correctIndex: 1,
            explanation: 'The final sentence says the chickadees perched on the flower head to munch its fresh seeds.',
          },
          {
            id: 'en-rq-p11-g2-gp-2-q3',
            skillTag: 'Key Details',
            prompt: 'How big was the golden sunflower blossom when it opened?',
            choices: [
              'Smaller than a shirt button',
              'As wide as a dinner plate',
              'As tiny as a single striped seed',
              'As wide as the backyard fence',
            ],
            correctIndex: 1,
            explanation: 'The third sentence describes the golden blossom as "wide as a dinner plate."',
          },
        ],
      },
    ],
  },

  // ═══════════ GRADE 5 (tier: 4) — 2 SETS ═══════════
  {
    id: 'en-read-p11-g5-ocean-explorers',
    subjectId: 'english',
    tier: 4,
    title: 'Deep-Sea Bioluminescence',
    shortTag: 'G5 Science',
    accentHex: '#0284C7',
    bgHex: '#F0F9FF',
    emblemCollectibleId: 'ocean-glow-octopus',
    passages: [
      {
        id: 'en-rp-p11-g5-oc-1',
        title: 'Living Lanterns of the Midnight Zone',
        sentences: [
          'More than one thousand meters below the ocean surface lies the midnight zone, where sunlight never penetrates and temperatures hover near freezing.',
          'Remarkably, nearly four out of five creatures in this dark realm produce their own cold light through a chemical phenomenon called bioluminescence.',
          'Unlike a hot household bulb, this living glow wastes almost no energy as heat, allowing anglerfish to dangle luminous lures and tiny shrimp to puff glowing decoy clouds that startle predators.',
          'Marine biologists study these natural light molecules to design safer medical imaging dyes that illuminate cells inside the human body.',
        ],
        spotlightVocab: [
          { word: 'penetrates', hint: 'reaches or shines through' },
          { word: 'phenomenon', hint: 'a remarkable observable natural event' },
        ],
        questions: [
          {
            id: 'en-rq-p11-g5-oc-1-q1',
            skillTag: 'Main Idea',
            prompt: 'What is the central idea of this nonfiction passage?',
            choices: [
              'Deep-sea creatures use living light to survive and inspire science',
              'Ordinary household light bulbs shine far brighter than deep-sea anglerfish lures',
              'Warm sunlight easily reaches one thousand meters down',
              'Only giant whales can survive the midnight zone',
            ],
            correctIndex: 0,
            explanation: 'The passage explains how bioluminescence helps deep-sea animals survive and how biologists apply those molecules to medicine.',
          },
          {
            id: 'en-rq-p11-g5-oc-1-q2',
            skillTag: 'Inference',
            prompt: 'Why is producing "cold light" without wasted heat especially valuable in the deep ocean?',
            choices: [
              'Because deep-sea predators try to boil freezing seawater around their rocky dens',
              'It saves scarce energy without overheating the animal',
              'Because cold light travels slower than warm light',
              'Because shrimp only glow during warm summer months',
            ],
            correctIndex: 1,
            explanation: 'Efficiency means animals spend minimal energy making bright light without overheating their own bodies.',
          },
          {
            id: 'en-rq-p11-g5-oc-1-q3',
            skillTag: 'Key Details',
            prompt: 'How do marine biologists apply deep-sea bioluminescence to human health?',
            choices: [
              'By training anglerfish to catch fish for hospital kitchens',
              'By designing glass research submarines powered exclusively by glowing deep-sea shrimp',
              'By creating safer medical imaging dyes that light up cells',
              'By warming up icy ocean currents near coastal towns',
            ],
            correctIndex: 2,
            explanation: 'The final sentence states biologists study these molecules to design safer medical imaging dyes that illuminate cells.',
          },
        ],
      },
      {
        id: 'en-rp-p11-g5-oc-2',
        title: 'Kelp Forests and Sea Otter Engineers',
        sentences: [
          'Along the chilly Pacific coast, giant kelp grows up to half a meter per day, forming towering underwater forests that shelter hundreds of fish species.',
          'Without sea otters, however, spiky purple sea urchins multiply unchecked and chew through kelp holdfasts until a thriving forest collapses into a bare rocky floor.',
          'Because sea otters eat dozens of urchins daily, ecologists call otters a keystone species—one animal whose presence holds an entire ecosystem in equilibrium.',
          'Furthermore, healthy kelp forests absorb substantial carbon dioxide from seawater, demonstrating how protecting one furry mammal safeguards the wider biosphere.',
        ],
        spotlightVocab: [
          { word: 'equilibrium', hint: 'healthy steady balance' },
          { word: 'biosphere', hint: 'Earth’s interconnected living zone' },
        ],
        questions: [
          {
            id: 'en-rq-p11-g5-oc-2-q1',
            skillTag: 'Context Clues',
            prompt: 'Based on the third sentence, what is a "keystone species"?',
            choices: [
              'The tallest underwater plant growing along a cold rocky Pacific coastline',
              'A species essential for keeping a whole ecosystem balanced',
              'Any spiky animal that lives near stone cliffs',
              'A mammal migrating across five continents every winter',
            ],
            correctIndex: 1,
            explanation: 'The em-dash directly defines a keystone species as "one animal whose presence holds an entire ecosystem in equilibrium."',
          },
          {
            id: 'en-rq-p11-g5-oc-2-q2',
            skillTag: 'Cause & Effect',
            prompt: 'What happens when sea otters disappear from a Pacific kelp forest?',
            choices: [
              'Giant kelp grows twice as fast because chilly coastal water becomes much warmer',
              'Purple sea urchins overgraze and collapse the kelp forest',
              'Fish species quickly move onto dry rocks',
              'Carbon dioxide vanishes from Pacific seawater',
            ],
            correctIndex: 1,
            explanation: 'Without otters eating them, urchins multiply unchecked and chew away kelp holdfasts.',
          },
          {
            id: 'en-rq-p11-g5-oc-2-q3',
            skillTag: "Author's Purpose",
            prompt: 'Why does the author mention carbon dioxide in the last sentence?',
            choices: [
              'To prove that furry sea otters can breathe completely underwater like reef fish',
              'To show saving otters brings wider climate benefits',
              'To warn swimmers that kelp forests are unsafe',
              'To compare sea urchins with desert cactus plants',
            ],
            correctIndex: 1,
            explanation: 'Connecting otters → healthy kelp → carbon absorption proves that protecting one keystone animal helps the broader biosphere.',
          },
        ],
      },
    ],
  },
  {
    id: 'en-read-p11-g5-civic-bridges',
    subjectId: 'english',
    tier: 4,
    title: 'Inventors & Civic Bridges',
    shortTag: 'G5 History',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
    emblemCollectibleId: 'magic-crystal-owl',
    passages: [
      {
        id: 'en-rp-p11-g5-cb-1',
        title: 'Emily Roebling and the Brooklyn Bridge',
        sentences: [
          'In 1869, construction began on the Brooklyn Bridge, an ambitious steel suspension span intended to link Manhattan and Brooklyn across the rushing East River.',
          'When chief engineer Washington Roebling fell seriously ill from decompression sickness, many skeptics predicted the unfinished bridge would fail.',
          'Nevertheless, his wife Emily Warren Roebling studied advanced mathematics, cable tension, and materials engineering so thoroughly that she directed daily work on site for eleven years.',
          'When the bridge opened in 1883, Emily rode across first in a carriage carrying a rooster—a traditional symbol of triumph—leaving an enduring legacy in engineering history.',
        ],
        spotlightVocab: [
          { word: 'ambitious', hint: 'bold and challenging to achieve' },
          { word: 'legacy', hint: 'a lasting gift remembered by future generations' },
        ],
        questions: [
          {
            id: 'en-rq-p11-g5-cb-1-q1',
            skillTag: 'Character & Plot',
            prompt: 'Which character trait best describes Emily Warren Roebling in this passage?',
            choices: [
              'Tenacious and resourceful under pressure',
              'Reluctant to learn new math skills',
              'Impatient with bridge workers in Brooklyn',
              'Doubtful that steel cables could hold weight',
            ],
            correctIndex: 0,
            explanation: 'Mastering advanced engineering to lead an eleven-year project despite skeptics proves Emily was tenacious and resourceful.',
          },
          {
            id: 'en-rq-p11-g5-cb-1-q2',
            skillTag: 'Inference',
            prompt: 'Why did skeptics worry the Brooklyn Bridge might never be completed?',
            choices: [
              'The East River dried up completely during construction',
              'Chief engineer Washington Roebling became seriously ill',
              'Neither city wanted a road linking Manhattan and Brooklyn',
              'No ships could deliver steel before 1883',
            ],
            correctIndex: 1,
            explanation: 'The second sentence explains that skeptics feared failure after chief engineer Washington Roebling fell seriously ill.',
          },
          {
            id: 'en-rq-p11-g5-cb-1-q3',
            skillTag: 'Figurative',
            prompt: 'Why did Emily carry a rooster during the first carriage crossing in 1883?',
            choices: [
              'To deliver fresh farm supplies to a busy market in downtown Brooklyn',
              'The rooster symbolized triumph after tough obstacles',
              'Because city rules required carriages to bring a pet',
              'To wake up bridge workers early each morning',
            ],
            correctIndex: 1,
            explanation: 'The last sentence notes that the rooster was a traditional symbol of triumph.',
          },
        ],
      },
      {
        id: 'en-rp-p11-g5-cb-2',
        title: 'How Public Libraries Built Communities',
        sentences: [
          'Before the late 1800s, many American libraries charged annual membership fees, meaning families with tight budgets could rarely borrow books.',
          'Believing that free access to knowledge strengthens a democratic republic, reformers and community donors funded more than two thousand free public libraries across towns big and small.',
          'Each town had to sign a civic promise to support its library with local funding so bookshelves would remain open to every resident, young or old.',
          'Today, public libraries continue that egalitarian mission by lending not only print books and audiobooks, but also science kits, museum passes, and quiet study space.',
        ],
        spotlightVocab: [
          { word: 'republic', hint: 'a nation governed by elected citizens' },
          { word: 'egalitarian', hint: 'open and fair to everyone equally' },
        ],
        questions: [
          {
            id: 'en-rq-p11-g5-cb-2-q1',
            skillTag: 'Inference',
            prompt: 'Why couldn’t many families borrow books from early libraries before the late 1800s?',
            choices: [
              'Early libraries only stocked fragile reference books printed in ancient Latin',
              'Many early libraries charged yearly membership fees',
              'Towns had not invented wooden bookshelves yet',
              'Children were forbidden from reading stories at home',
            ],
            correctIndex: 1,
            explanation: 'The first sentence explains that annual membership fees blocked families with tight budgets.',
          },
          {
            id: 'en-rq-p11-g5-cb-2-q2',
            skillTag: 'Inference',
            prompt: 'Why did donors require each town to promise ongoing local funding?',
            choices: [
              'To ensure towns kept libraries open long-term',
              'To prevent rural towns from lending audiobooks, science kits, and museum passes',
              'To charge higher entry fees at the front door',
              'To make sure only historians could enter the room',
            ],
            correctIndex: 0,
            explanation: 'Local funding ensured the library remained a permanent, free community resource after the building opened.',
          },
          {
            id: 'en-rq-p11-g5-cb-2-q3',
            skillTag: 'Main Idea',
            prompt: 'How do modern public libraries continue the original civic mission?',
            choices: [
              'By charging steep annual museum passes for every student visitor in town',
              'By freely sharing books, learning kits, and study space',
              'By replacing paper books with sports gear',
              'By closing small-town branches in favor of private clubs',
            ],
            correctIndex: 1,
            explanation: 'The final sentence shows modern libraries still provide free, equal access to books, kits, passes, and study space.',
          },
        ],
      },
    ],
  },
];
