import type { SpellingSet } from './spellingTypes';

/**
 * Phase 13B Grade 4 Scripps-Style Spelling Bee Expansion
 * 14 curated Two-Bee (Tier 3) sets · 70 words (sp-201 .. sp-270)
 * Covers Greek ph/ch, silent letters, double-consonant traps, academic suffixes,
 * Grade 4 cross-curricular vocabulary (Earth Science, Life Science, Civics, Math, Arts),
 * and world-origin loanwords.
 */
export const SPELLING_SETS_PHASE13B_G4: SpellingSet[] = [
  // ═══════════ SET 1: GREEK PH & CH ═══════════
  {
    id: 'en-spell-p13b-g4-01',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Greek PH & CH',
    subtitle: 'Decode Greek words where PH says /f/ and CH says /k/',
    badge: 'Greek PH / CH',
    emblemCollectibleId: 'magic-crystal-owl',
    items: [
      {
        id: 'sp-201',
        word: 'phantom',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'phan-tom',
        ruleTag: 'Greek ph says /f/',
        trickyPart: 'ph',
        definition: 'A ghostly figure or shadowy illusion that seems to appear out of thin air.',
        contextSentence:
          'In the spooky campfire tale, a glowing ___ drifted silently across the misty lake.',
        memoryTip:
          'Greek PH makes the /f/ sound in PH-antom, followed by -tom just like "atom"!',
      },
      {
        id: 'sp-202',
        word: 'trophy',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'tro-phy',
        ruleTag: 'Greek ph says /f/',
        trickyPart: 'ph',
        definition: 'A shiny cup, plaque, or prize awarded to celebrate winning a contest.',
        contextSentence:
          'Our robotics team placed the golden championship ___ in the front hallway display case.',
        memoryTip:
          'Picture holding up a gleaming tro-PH-y—Greek PH says /f/, and Y says long /ee/ at the end!',
      },
      {
        id: 'sp-203',
        word: 'elephant',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'el-e-phant',
        ruleTag: 'Greek ph + -ant',
        trickyPart: 'ph',
        definition: 'The largest land mammal on Earth, known for its long flexible trunk and ivory tusks.',
        contextSentence:
          'At the wildlife sanctuary, a gentle ___ sprayed cool water over its back with its trunk.',
        memoryTip:
          'Break it into three clean beats: el-e-PH-ant—use Greek PH for /f/ and end with "ant"!',
      },
      {
        id: 'sp-204',
        word: 'anchor',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'an-chor',
        ruleTag: 'Greek ch says /k/',
        trickyPart: 'ch',
        definition: 'A heavy metal hook lowered on a chain to keep a boat or ship steady in one spot.',
        contextSentence:
          'The captain dropped the iron ___ into the calm cove before we unpacked our picnic.',
        memoryTip:
          'In Greek-root an-CH-or, CH makes a hard /k/ sound—and finish it with -or, not -er!',
      },
      {
        id: 'sp-205',
        word: 'echo',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'ech-o',
        ruleTag: 'Greek ch says /k/',
        trickyPart: 'ch',
        definition: 'A sound wave that bounces off a distant wall, canyon, or cave and repeats back to you.',
        contextSentence:
          'When Sofia shouted "Hello!" inside the stone cavern, a crisp ___ bounced right back.',
        memoryTip:
          'Greek CH sounds like /k/ in e-CH-o—short and crisp with just four letters!',
      },
    ],
  },

  // ═══════════ SET 2: SILENT LETTERS III ═══════════
  {
    id: 'en-spell-p13b-g4-02',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Silent Letters III',
    subtitle: 'Track down hidden W, B, and C letters in G4 words',
    badge: 'Silent W / B / C',
    emblemCollectibleId: 'critter-crystal-fox',
    items: [
      {
        id: 'sp-206',
        word: 'wreath',
        partOfSpeech: 'noun',
        languageOfOrigin: 'old-english',
        syllables: 'wreath',
        ruleTag: 'Silent wr + ea',
        trickyPart: 'wr',
        definition: 'A decorative ring woven from evergreen branches, leaves, or flowers.',
        contextSentence:
          'We hung a fragrant pine and red-berry ___ on our front door for the winter holidays.',
        memoryTip:
          'Twisted things start with silent W before R—WR-eath twists branches into a circle, with EA in the middle!',
      },
      {
        id: 'sp-207',
        word: 'wrench',
        partOfSpeech: 'noun',
        languageOfOrigin: 'old-english',
        syllables: 'wrench',
        ruleTag: 'Silent wr',
        trickyPart: 'wr',
        definition: 'A sturdy metal hand tool with jaws used for gripping and turning nuts or bolts.',
        contextSentence:
          'Dad used an adjustable steel ___ to tighten the loose bolt on my bicycle seat.',
        memoryTip:
          'You twist and turn a WR-ench—remember silent W in front of R for twisting words!',
      },
      {
        id: 'sp-208',
        word: 'plumber',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'plumb-er',
        ruleTag: 'Silent b in -mb-',
        trickyPart: 'mb',
        definition: 'A skilled worker who installs and repairs water pipes, faucets, and drains.',
        contextSentence:
          'We called a licensed ___ to fix the dripping pipe underneath our kitchen sink.',
        memoryTip:
          'The silent B in plu-MB-er comes from Latin "plumbum" (lead), the metal used in ancient pipes!',
      },
      {
        id: 'sp-209',
        word: 'doubt',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'doubt',
        ruleTag: 'Silent b before t',
        trickyPart: 'bt',
        definition: 'To feel unsure or hesitant about whether something is true or will happen.',
        contextSentence:
          'Never ___ your own preparation when you step up to the spelling bee microphone.',
        memoryTip:
          'Keep the silent B before T in dou-BT—it shares roots with "double," like being caught in two minds!',
      },
      {
        id: 'sp-210',
        word: 'muscle',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'mus-cle',
        ruleTag: 'Silent c in -sc-',
        trickyPart: 'sc',
        definition: 'A bundle of stretchy body tissue attached to bone that tightens to create movement.',
        contextSentence:
          'Always warm up with gentle stretches before sprinting so you do not pull a leg ___.',
        memoryTip:
          'Spot the silent C inside mu-SC-le—you can hear that C wake right up in the cousin word "muscular"!',
      },
    ],
  },

  // ═══════════ SET 3: DOUBLE CONSONANT TRAPS ═══════════
  {
    id: 'en-spell-p13b-g4-03',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Double Consonant Traps',
    subtitle: 'Nail famous food and home words with sneaky twin letters',
    badge: 'Twin Trap',
    emblemCollectibleId: 'sweet-boba-bear',
    items: [
      {
        id: 'sp-211',
        word: 'broccoli',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'broc-co-li',
        ruleTag: 'Double c, single l',
        trickyPart: 'cc',
        definition: 'A crunchy green vegetable shaped like a tiny tree with tightly packed flower buds.',
        contextSentence:
          'We steamed fresh green ___ and tossed it with a squeeze of lemon juice for dinner.',
        memoryTip:
          'Remember: TWO C\'s and only ONE L in bro-CC-o-L-i—picture two Crunchy florets on one Long stem!',
      },
      {
        id: 'sp-212',
        word: 'cinnamon',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'cin-na-mon',
        ruleTag: 'Soft c + double n',
        trickyPart: 'nn',
        definition: 'A sweet, warm brown spice ground from the dried inner bark of tropical trees.',
        contextSentence:
          'The kitchen smelled cozy as Grandpa sprinkled brown sugar and ___ over the baked apples.',
        memoryTip:
          'Start with soft C, put TWO N\'s in the middle, and finish with -mon: ci-NN-amon!',
      },
      {
        id: 'sp-213',
        word: 'umbrella',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'um-brel-la',
        ruleTag: 'Double l',
        trickyPart: 'll',
        definition: 'A folding fabric canopy on a handle carried to shield you from rain or bright sun.',
        contextSentence:
          'I popped open my bright yellow ___ as soon as fat raindrops started tapping the sidewalk.',
        memoryTip:
          'Two tall L\'s stand like sturdy ribs holding up an umbre-LL-a in a storm!',
      },
      {
        id: 'sp-214',
        word: 'mattress',
        partOfSpeech: 'noun',
        languageOfOrigin: 'arabic',
        syllables: 'mat-tress',
        ruleTag: 'Double t & double s',
        trickyPart: 'tt',
        definition: 'A thick, cushioned pad placed on top of a bed frame for sleeping comfortably.',
        contextSentence:
          'After the long road trip, jumping onto a soft hotel ___ felt like landing on a cloud.',
        memoryTip:
          'Double-double alert! Ma-TT-re-SS has TWO T\'s in the middle and TWO S\'s at the end!',
      },
      {
        id: 'sp-215',
        word: 'hammock',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'ham-mock',
        ruleTag: 'Double m + -ock',
        trickyPart: 'mm',
        definition: 'A hanging sling bed made of woven rope or sturdy cloth tied between two trees or posts.',
        contextSentence:
          'On Saturday afternoon, Maya swayed gently in the backyard ___ while reading her adventure book.',
        memoryTip:
          'Tie ha-MM-ock to TWO trees—just like the TWO M\'s right in the middle—then end with -ock!',
      },
    ],
  },

  // ═══════════ SET 4: -TION, -SION & -CIAN ═══════════
  {
    id: 'en-spell-p13b-g4-04',
    tier: 3,
    beeLevel: 'two-bee',
    title: '-tion, -sion & -cian',
    subtitle: 'Tell apart ideas, blasts, and skilled pros ending in /shun/',
    badge: '-tion / -sion / -cian',
    emblemCollectibleId: 'magic-spellbook-fox',
    items: [
      {
        id: 'sp-216',
        word: 'invention',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'in-ven-tion',
        ruleTag: '-tion ending',
        trickyPart: 'tion',
        definition: 'A brand-new device, machine, or clever method created for the very first time.',
        contextSentence:
          'Her solar-powered pet water bowl was the cleverest ___ at the whole science fair.',
        memoryTip:
          'Take the base verb "invent" and add -ion to build inven-TION with T-I-O-N!',
      },
      {
        id: 'sp-217',
        word: 'explosion',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ex-plo-sion',
        ruleTag: '-sion says /zhun/',
        trickyPart: 'sion',
        definition: 'A sudden, loud outward blast of energy, gas, or colorful sparks.',
        contextSentence:
          'The grand finale lit up the harbor sky with a dazzling ___ of gold and violet fireworks.',
        memoryTip:
          'Hear that buzzy /zhun/ sound? Words from -de verbs like "explode" take S-I-O-N: explo-SION!',
      },
      {
        id: 'sp-218',
        word: 'musician',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'mu-si-cian',
        ruleTag: '-cian (skilled pro)',
        trickyPart: 'cian',
        definition: 'A skilled artist who plays an instrument, sings, or composes melodies.',
        contextSentence:
          'The street ___ played a joyful violin tune that made passersby stop and clap.',
        memoryTip:
          'People skilled in a craft often end in -CIAN! Start with "music" and add -ian: musi-CIAN!',
      },
      {
        id: 'sp-219',
        word: 'magician',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'ma-gi-cian',
        ruleTag: '-cian (skilled pro)',
        trickyPart: 'cian',
        definition: 'A stage entertainer who amazes crowds with illusions and sleight-of-hand tricks.',
        contextSentence:
          'Everyone gasped when the ___ pulled a colorful string of silk scarves from an empty hat.',
        memoryTip:
          'Snap "magic" + "-ian" together for a skilled stage pro: magi-CIAN always uses C-I-A-N!',
      },
      {
        id: 'sp-220',
        word: 'electrician',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'e-lec-tri-cian',
        ruleTag: '-cian (skilled pro)',
        trickyPart: 'cian',
        definition: 'A trained technician who installs, inspects, and repairs wiring, switches, and lighting.',
        contextSentence:
          'An ___ visited our gymnasium to rewire the flickering scoreboard lights safely.',
        memoryTip:
          'Start with the full word "electric" and add -ian for the skilled pro: electri-CIAN!',
      },
    ],
  },

  // ═══════════ SET 5: -ANCE & -ENCE ═══════════
  {
    id: 'en-spell-p13b-g4-05',
    tier: 3,
    beeLevel: 'two-bee',
    title: '-ance & -ence',
    subtitle: 'Choose A or E cleanly in classic abstract noun endings',
    badge: '-ance / -ence',
    emblemCollectibleId: 'critter-otter-mage',
    items: [
      {
        id: 'sp-221',
        word: 'balance',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'bal-ance',
        ruleTag: 'Single l + -ance',
        trickyPart: 'ance',
        definition: 'An even distribution of weight or steadiness that keeps you upright without tipping.',
        contextSentence:
          'The gymnast held her arms out wide to keep perfect ___ along the narrow wooden beam.',
        memoryTip:
          'Remember just ONE L and A-N-C-E at the end—picture a balanced A-frame scale in bal-ANCE!',
      },
      {
        id: 'sp-222',
        word: 'distance',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'dis-tance',
        ruleTag: '-ance ending',
        trickyPart: 'ance',
        definition: 'The measured amount of space separating two points, landmarks, or places.',
        contextSentence:
          'We used a map scale to calculate the exact ___ between our campsite and the waterfall.',
        memoryTip:
          'Link it to its cousin "dist-ANT"—words with -ANT switch neatly to -ANCE: dist-ANCE!',
      },
      {
        id: 'sp-223',
        word: 'silence',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'si-lence',
        ruleTag: '-ence ending',
        trickyPart: 'ence',
        definition: 'Complete quiet and stillness with no voices or background noise at all.',
        contextSentence:
          'A peaceful ___ settled over the forest right after the fresh snow began to fall.',
        memoryTip:
          'Pair it with "sil-ENT"—words ending in -ENT switch cleanly to -ENCE: sil-ENCE!',
      },
      {
        id: 'sp-224',
        word: 'patience',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'pa-tience',
        ruleTag: 'ti says /sh/ + -ence',
        trickyPart: 'tience',
        definition: 'The calm ability to wait steadily or keep practicing without getting frustrated.',
        contextSentence:
          'Finishing a thousand-piece starry night jigsaw puzzle takes focus and plenty of ___.',
        memoryTip:
          'Link it to "pati-ENT" (NOT "patients" at a doctor\'s office!)—swap -nt for -nce: pa-TIENCE!',
      },
      {
        id: 'sp-225',
        word: 'evidence',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ev-i-dence',
        ruleTag: '-ence ending',
        trickyPart: 'ence',
        definition: 'Facts, clues, or physical proof that show whether a claim or theory is true.',
        contextSentence:
          'The fossilized leaf prints gave scientists strong ___ that a warm forest once grew there.',
        memoryTip:
          'Connect it to "evid-ENT"—middle I plus -ENCE builds ev-i-d-ENCE!',
      },
    ],
  },

  // ═══════════ SET 6: -OUS DESCRIBING WORDS ═══════════
  {
    id: 'en-spell-p13b-g4-06',
    tier: 3,
    beeLevel: 'two-bee',
    title: '-ous Describing Words',
    subtitle: 'Power up Grade 4 stories with vivid -ous adjectives',
    badge: '-ous Squad',
    emblemCollectibleId: 'sweet-macaron-unicorn',
    items: [
      {
        id: 'sp-226',
        word: 'famous',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'fa-mous',
        ruleTag: 'Drop e + -ous',
        trickyPart: 'ous',
        definition: 'Widely known, admired, or recognized by many people across the world.',
        contextSentence:
          'Tourists lined up outside the Paris museum to see the ___ painting up close.',
        memoryTip:
          'Take "fame," drop the silent E, and attach -OUS: fam-OUS!',
      },
      {
        id: 'sp-227',
        word: 'nervous',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'ner-vous',
        ruleTag: 'Drop e + -ous',
        trickyPart: 'ous',
        definition: 'Feeling jittery, worried, or full of butterflies before a big moment.',
        contextSentence:
          'Liam felt a little ___ backstage, but he smiled brightly as soon as his piano solo began.',
        memoryTip:
          'Start with "nerve," drop the silent E, and snap on -OUS: ner-v-OUS!',
      },
      {
        id: 'sp-228',
        word: 'generous',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'gen-er-ous',
        ruleTag: 'Soft g + -erous',
        trickyPart: 'erous',
        definition: 'Warmhearted and eager to share or give freely to help others.',
        contextSentence:
          'Our ___ neighbor donated three crates of fresh orchard apples to the school food drive.',
        memoryTip:
          'Soft G starts it, followed by three crisp beats: gen-ER-OUS—never skip the middle E!',
      },
      {
        id: 'sp-229',
        word: 'enormous',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'e-nor-mous',
        ruleTag: 'e- + norm + -ous',
        trickyPart: 'orm',
        definition: 'Extraordinarily huge in size, weight, or amount—far beyond ordinary.',
        contextSentence:
          'The blue whale\'s ___ tail fin rose out of the ocean like a giant dark sail.',
        memoryTip:
          'Spot "NORM" inside e-NORM-ous—it literally comes from Latin meaning "way outside the normal size"!',
      },
      {
        id: 'sp-230',
        word: 'marvelous',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'mar-vel-ous',
        ruleTag: 'Single l + -ous',
        trickyPart: 'lous',
        definition: 'So wonderfully good, creative, or extraordinary that it sparks pure delight.',
        contextSentence:
          'The fourth-grade choir gave a ___ spring concert that earned a standing ovation.',
        memoryTip:
          'In American English, just glue "marvel" + "-ous" with ONE L: marve-L-OUS!',
      },
    ],
  },

  // ═══════════ SET 7: EARTH & HABITATS ═══════════
  {
    id: 'en-spell-p13b-g4-07',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Earth & Habitats',
    subtitle: 'Spell world landforms and biomes from G4 geography',
    badge: 'Earth Explorer',
    emblemCollectibleId: 'ocean-dolphin-scout',
    items: [
      {
        id: 'sp-231',
        word: 'equator',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'e-qua-tor',
        ruleTag: 'qu + -or ending',
        trickyPart: 'qua',
        definition: 'The imaginary line around the middle of Earth dividing it into northern and southern halves.',
        contextSentence:
          'Tropical rainforests near the ___ stay warm and lush throughout every month of the year.',
        memoryTip:
          'Think "EQUAL halves"! Start with e-QUA- (like equal) and end with -tor, not -ter!',
      },
      {
        id: 'sp-232',
        word: 'peninsula',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'pen-in-su-la',
        ruleTag: 'Four clean Latin beats',
        trickyPart: 'insu',
        definition: 'A stretch of land surrounded by water on three sides and attached to the mainland on one.',
        contextSentence:
          'On the map of North America, sunny Florida stands out as a long, narrow ___.',
        memoryTip:
          'Latin "pen-" (almost) + "insula" (island) = pen-INSU-la—an "almost-island"!',
      },
      {
        id: 'sp-233',
        word: 'plateau',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'pla-teau',
        ruleTag: 'French -eau says /oh/',
        trickyPart: 'eau',
        definition: 'A wide, high landform with steep sides and a broad, mostly flat top.',
        contextSentence:
          'After climbing the winding canyon trail, hikers reached a breezy sandstone ___ with views for miles.',
        memoryTip:
          'Think of a flat "plate" raised high—then add French -EAU for the long /oh/ sound: plat-EAU!',
      },
      {
        id: 'sp-234',
        word: 'estuary',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'es-tu-ar-y',
        ruleTag: 'tu says /choo/ + -ary',
        trickyPart: 'tuar',
        definition: 'A sheltered coastal waterway where fresh river water mixes with salty ocean tides.',
        contextSentence:
          'Young crabs and wading herons thrive in the sheltered ___ where the river meets the salty bay.',
        memoryTip:
          'Sound out all four beats cleanly: es-TU-ar-y—remember U-A-R-Y at the end!',
      },
      {
        id: 'sp-235',
        word: 'savanna',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'sa-van-na',
        ruleTag: 'Single v, double n',
        trickyPart: 'nn',
        definition: 'A wide, sunny tropical grassland dotted with scattered acacia trees and grazing herds.',
        contextSentence:
          'Zebras and giraffes wandered peacefully across the golden African ___ at sunrise.',
        memoryTip:
          'Just ONE V and TWO N\'s in sa-va-NN-a—no silent H needed at the end in U.S. science books!',
      },
    ],
  },

  // ═══════════ SET 8: LIFE SCIENCE LAB ═══════════
  {
    id: 'en-spell-p13b-g4-08',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Life Science Lab',
    subtitle: 'Master essential Grade 4 animal and biology vocabulary',
    badge: 'Bio Lab',
    emblemCollectibleId: 'dino-fossil-rex',
    items: [
      {
        id: 'sp-236',
        word: 'habitat',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'hab-i-tat',
        ruleTag: 'habit + -at',
        trickyPart: 'tat',
        definition: 'The natural home environment where a plant or animal finds food, water, and shelter.',
        contextSentence:
          'Cleaning trash from the creek keeps the wetland ___ healthy for frogs and dragonflies.',
        memoryTip:
          'Every creature has a "habit" of living in its hab-i-TAT—just spell "habit" + "at"!',
      },
      {
        id: 'sp-237',
        word: 'predator',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'pred-a-tor',
        ruleTag: 'Ends in -ator',
        trickyPart: 'ator',
        definition: 'A wild animal that hunts and catches other creatures for its food.',
        contextSentence:
          'With razor-sharp vision, the golden eagle is an apex ___ soaring above the valley.',
        memoryTip:
          'Say all three beats clearly: pred-A-TOR—it ends in -OR just like "alligator" and "raptor"!',
      },
      {
        id: 'sp-238',
        word: 'mammal',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'mam-mal',
        ruleTag: 'Double m + -al',
        trickyPart: 'mm',
        definition: 'A warm-blooded animal with a backbone and fur or hair that feeds its young milk.',
        contextSentence:
          'Even though a dolphin swims in the sea like a fish, it breathes air and is a true ___.',
        memoryTip:
          'Picture three M\'s in total—one at the front and TWO twins in the middle: M-a-MM-al!',
      },
      {
        id: 'sp-239',
        word: 'reptile',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'rep-tile',
        ruleTag: '-ile ending',
        trickyPart: 'tile',
        definition: 'A cold-blooded, scaly-skinned animal with a backbone, such as a lizard, turtle, or snake.',
        contextSentence:
          'The green iguana basked on a sunlit rock because every ___ needs outside warmth.',
        memoryTip:
          'Picture a lizard resting on a warm floor TILE: rep-TILE ends in T-I-L-E!',
      },
      {
        id: 'sp-240',
        word: 'skeleton',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'skel-e-ton',
        ruleTag: 'sk + middle e + -ton',
        trickyPart: 'ele',
        definition: 'The sturdy internal framework of bones that supports a body and protects its organs.',
        contextSentence:
          'In the natural history hall, we stood beneath the towering fossil ___ of a Tyrannosaurus.',
        memoryTip:
          'Break it into three steady parts: skel-E-ton—watch that quiet middle E and end with "ton"!',
      },
    ],
  },

  // ═══════════ SET 9: HISTORY & CIVICS ═══════════
  {
    id: 'en-spell-p13b-g4-09',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'History & Civics',
    subtitle: 'Spell key American history and museum words with pride',
    badge: 'Time Traveler',
    emblemCollectibleId: 'critter-moon-owl',
    items: [
      {
        id: 'sp-241',
        word: 'frontier',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'fron-tier',
        ruleTag: 'ie says /ee/ (-tier)',
        trickyPart: 'tier',
        definition: 'The outer edge of settled land bordering open wilderness, or a brand-new area of discovery.',
        contextSentence:
          'Wagon trains crossed wide prairies to reach towns along the western ___ in the 1800s.',
        memoryTip:
          'Snap "front" + "ier" together: fron-TIER uses I-E before R, just like "pier"!',
      },
      {
        id: 'sp-242',
        word: 'pioneer',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'pi-o-neer',
        ruleTag: 'Double e (-eer)',
        trickyPart: 'eer',
        definition: 'One of the earliest settlers in a new region, or a trailblazer who leads the way in a new field.',
        contextSentence:
          'Amelia Earhart is celebrated as a fearless ___ of long-distance aviation.',
        memoryTip:
          'Sound out all three beats—pi-o-NEER—and give the trailblazer twin E\'s like "engineer"!',
      },
      {
        id: 'sp-243',
        word: 'colony',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'col-o-ny',
        ruleTag: 'Middle o + -ny',
        trickyPart: 'olo',
        definition: 'A settlement formed in a distant territory, or a large community of ants, bees, or penguins living together.',
        contextSentence:
          'In social studies, we mapped how each early Atlantic ___ traded timber, grain, and fish.',
        memoryTip:
          'Only ONE L and TWO O\'s: c-O-l-O-ny—say "col-O-ny" clearly so you never swap the middle O for A!',
      },
      {
        id: 'sp-244',
        word: 'monument',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'mon-u-ment',
        ruleTag: 'Middle u + -ment',
        trickyPart: 'monu',
        definition: 'A statue, pillar, or stone structure built to honor and remember an important person or event.',
        contextSentence:
          'During our trip to Washington, D.C., we stood at the base of the tall marble ___.',
        memoryTip:
          'Do not drop the U in the middle—say mon-U-ment ("mon-yoo-ment") and finish with -ment!',
      },
      {
        id: 'sp-245',
        word: 'artifact',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ar-ti-fact',
        ruleTag: 'Middle i (arti- + fact)',
        trickyPart: 'arti',
        definition: 'A historic object such as a pottery bowl, coin, or tool crafted by humans long ago.',
        contextSentence:
          'Archaeologists gently brushed dust off a painted clay ___ buried for six hundred years.',
        memoryTip:
          'Glue "art" + "I" + "fact" together: ART-I-FACT—remember middle I in American spelling!',
      },
    ],
  },

  // ═══════════ SET 10: MATH & GEOMETRY ═══════════
  {
    id: 'en-spell-p13b-g4-10',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Math & Geometry',
    subtitle: 'Spell Grade 4 Common Core math terms with laser accuracy',
    badge: 'Math Whiz',
    emblemCollectibleId: 'space-saturn-cat',
    items: [
      {
        id: 'sp-246',
        word: 'fraction',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'frac-tion',
        ruleTag: '-tion ending',
        trickyPart: 'tion',
        definition: 'A number representing equal parts of a whole, written with a numerator over a denominator.',
        contextSentence:
          'When you slice a pizza into eight equal pieces and eat three, the ___ eaten is three-eighths.',
        memoryTip:
          'Latin "fract" means "broken piece" (like fracture)—add -ion to get frac-TION!',
      },
      {
        id: 'sp-247',
        word: 'polygon',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'pol-y-gon',
        ruleTag: 'Greek y + -gon',
        trickyPart: 'poly',
        definition: 'A flat, closed geometric shape made entirely of three or more straight line segments.',
        contextSentence:
          'Because a hexagon has six straight connected sides, it counts as a classic ___.',
        memoryTip:
          'Greek "POLY" (many, with a Y!) + "GON" (angles/corners) = POL-Y-GON!',
      },
      {
        id: 'sp-248',
        word: 'perimeter',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'pe-rim-e-ter',
        ruleTag: 'Greek peri- + meter',
        trickyPart: 'rim',
        definition: 'The total distance measured all the way around the outside boundary of a flat shape.',
        contextSentence:
          'To buy enough wooden fencing for the rectangular garden, we added all four sides to find the ___.',
        memoryTip:
          'Spot the word "RIM" right inside pe-RIM-eter—measuring the RIM around a shape uses I, not A!',
      },
      {
        id: 'sp-249',
        word: 'symmetry',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'sym-me-try',
        ruleTag: 'Greek y + double m',
        trickyPart: 'ymm',
        definition: 'An exact mirror-like match where two halves of a design line up identically across a center line.',
        contextSentence:
          'Folding a paper heart down the center showed perfect left-and-right ___ on both sides.',
        memoryTip:
          'S-Y-MM-etr-Y is balanced just like its meaning: TWO Y\'s and TWO M\'s!',
      },
      {
        id: 'sp-250',
        word: 'quotient',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'quo-tient',
        ruleTag: 'qu + ti says /sh/',
        trickyPart: 'tient',
        definition: 'The final answer you obtain when you divide one number by another.',
        contextSentence:
          'When you divide fifty-six marbles equally among seven friends, the ___ is eight.',
        memoryTip:
          'Start with QUO- and finish with -TIENT (where TI says /sh/, just like "patient"): quo-TIENT!',
      },
    ],
  },

  // ═══════════ SET 11: ARTS & LITERATURE ═══════════
  {
    id: 'en-spell-p13b-g4-11',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Arts & Literature',
    subtitle: 'Spell storytelling, gallery, and creative studio words',
    badge: 'Studio Star',
    emblemCollectibleId: 'critter-red-panda',
    items: [
      {
        id: 'sp-251',
        word: 'journal',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'jour-nal',
        ruleTag: 'French our says /er/',
        trickyPart: 'our',
        definition: 'A notebook where you regularly record daily thoughts, sketches, or observations.',
        contextSentence:
          'Every evening at summer camp, Chloe wrote about the stars and loons in her nature ___.',
        memoryTip:
          'French "jour" means "day"—keep O-U-R inside j-OUR-nal just like "journey"!',
      },
      {
        id: 'sp-252',
        word: 'mystery',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'mys-ter-y',
        ruleTag: 'Greek y + -ery',
        trickyPart: 'mys',
        definition: 'A puzzling secret that cannot easily be explained, or a detective story about solving clues.',
        contextSentence:
          'Who left the tiny brass compass on the park bench remained a total ___ to everyone.',
        memoryTip:
          'Greek words love Y! Use TWO Y\'s and zero I\'s in m-Y-ster-Y!',
      },
      {
        id: 'sp-253',
        word: 'dialogue',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'di-a-logue',
        ruleTag: 'Greek -logue (silent ue)',
        trickyPart: 'logue',
        definition: 'Spoken conversation between two or more characters in a book, script, or play.',
        contextSentence:
          'Remember to place quotation marks around every line of ___ when your characters speak.',
        memoryTip:
          'Greek "dia-" (across) + "-logue" (talk) = di-a-LOGUE—keep the silent U-E after G!',
      },
      {
        id: 'sp-254',
        word: 'portrait',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'por-trait',
        ruleTag: 'French -trait (ai)',
        trickyPart: 'trait',
        definition: 'A painting, sketch, or photograph created to capture a person\'s face and personality.',
        contextSentence:
          'In art studio, Maya painted a cheerful watercolor ___ of her smiling grandmother.',
        memoryTip:
          'Spot the word "TRAIT" inside por-TRAIT—a great picture captures a person\'s special traits!',
      },
      {
        id: 'sp-255',
        word: 'sculpture',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'sculp-ture',
        ruleTag: '-ture says /cher/',
        trickyPart: 'ture',
        definition: 'A three-dimensional artwork formed by carving stone or wood, molding clay, or casting metal.',
        contextSentence:
          'Visitors gathered in the courtyard to admire a gleaming bronze ___ of a leaping dolphin.',
        memoryTip:
          'Say "SCULP" (keep the L and P!) + "-TURE" (like "picture" and "nature"): sculp-TURE!',
      },
    ],
  },

  // ═══════════ SET 12: FRENCH & ITALIAN TASTES ═══════════
  {
    id: 'en-spell-p13b-g4-12',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'French & Italian Tastes',
    subtitle: 'Decode café, festival, and stage loanwords from Europe',
    badge: 'Euro Loanwords',
    emblemCollectibleId: 'sweet-golden-croissant',
    items: [
      {
        id: 'sp-256',
        word: 'croissant',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'crois-sant',
        ruleTag: 'French oi + double s',
        trickyPart: 'oiss',
        definition: 'A flaky, buttery crescent-shaped pastry baked to a crisp golden brown.',
        contextSentence:
          'At the corner bakery, Mom ordered a warm almond ___ and a cup of hot cocoa.',
        memoryTip:
          'French word for "crescent"! Watch O-I and TWO S\'s before -ant: cr-OISS-ant!',
      },
      {
        id: 'sp-257',
        word: 'spaghetti',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'spa-ghet-ti',
        ruleTag: 'Italian gh + double t',
        trickyPart: 'ghetti',
        definition: 'Long, thin solid strands of pasta usually boiled and served with savory sauce.',
        contextSentence:
          'Noah twirled a giant forkful of ___ coated in homemade marinara and fresh basil.',
        memoryTip:
          'In Italian, H keeps G hard before E—remember spa-GH-e-TT-i with GH and twin T\'s!',
      },
      {
        id: 'sp-258',
        word: 'confetti',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'con-fet-ti',
        ruleTag: 'Italian double t + -i',
        trickyPart: 'tti',
        definition: 'Tiny colorful paper bits tossed into the air to celebrate parades, parties, or victories.',
        contextSentence:
          'When our school team won the championship, glittering rainbow ___ rained down from the rafters.',
        memoryTip:
          'Italian plural ending -TTI just like "spaghetti": con-fe-TTI has TWO T\'s and ends in I!',
      },
      {
        id: 'sp-259',
        word: 'bouquet',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'bou-quet',
        ruleTag: 'French qu + silent t',
        trickyPart: 'quet',
        definition: 'A freshly gathered bunch of cut flowers arranged neatly together as a gift.',
        contextSentence:
          'We surprised our music teacher with a bright ___ of sunflowers and purple tulips.',
        memoryTip:
          'French triple clue: b-OU-QU-ET—OU says /oo/, QU says /k/, and -ET says /ay/ with a silent T!',
      },
      {
        id: 'sp-260',
        word: 'ballet',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'bal-let',
        ruleTag: 'Double l + silent t',
        trickyPart: 'llet',
        definition: 'A graceful classical dance style known for leaps, twirls, and storytelling on stage.',
        contextSentence:
          'After watching The Nutcracker on stage, Elena decided to sign up for ___ this fall.',
        memoryTip:
          'Two tall L\'s like a dancer\'s legs, plus French -ET saying /ay/ with a silent T: ba-LL-ET!',
      },
    ],
  },

  // ═══════════ SET 13: WORLD ORIGINS SAMPLER ═══════════
  {
    id: 'en-spell-p13b-g4-13',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'World Origins Sampler',
    subtitle: 'Travel across Spanish, Japanese, Hindi, and Arabic word clues',
    badge: 'World Tour',
    emblemCollectibleId: 'space-comet-whale',
    items: [
      {
        id: 'sp-261',
        word: 'mosquito',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'mos-qui-to',
        ruleTag: 'Spanish qu says /k/',
        trickyPart: 'qui',
        definition: 'A tiny slender flying insect with long legs that leaves itchy bites during warm evenings.',
        contextSentence:
          'Before our twilight campfire began, we put on bug spray so not a single ___ would buzz near us.',
        memoryTip:
          'Spanish "little fly"! Use Q-U-I for the /kee/ sound in the middle: mos-QUI-to!',
      },
      {
        id: 'sp-262',
        word: 'tortilla',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'tor-ti-lla',
        ruleTag: 'Spanish ll says /y/',
        trickyPart: 'lla',
        definition: 'A thin, round flatbread made from cornmeal or wheat flour used for tacos and wraps.',
        contextSentence:
          'Chef Mateo warmed a soft corn ___ on the griddle before adding grilled veggies and salsa.',
        memoryTip:
          'In Spanish words, double L makes the /y/ sound—tor-ti-LLA literally means "little cake"!',
      },
      {
        id: 'sp-263',
        word: 'origami',
        partOfSpeech: 'noun',
        languageOfOrigin: 'japanese',
        syllables: 'o-ri-ga-mi',
        ruleTag: 'Japanese open syllables',
        trickyPart: 'gami',
        definition: 'The traditional Japanese paper-folding craft that transforms flat squares into animals and shapes.',
        contextSentence:
          'Using crisp squares of silver paper, Kenji practiced ___ until he could fold a crane from memory.',
        memoryTip:
          'Japanese "ori" (fold) + "kami/gami" (paper)—four crisp beats: o-ri-ga-mi, ending in I!',
      },
      {
        id: 'sp-264',
        word: 'shampoo',
        partOfSpeech: 'noun',
        languageOfOrigin: 'sanskrit',
        syllables: 'sham-poo',
        ruleTag: 'Hindi/Sanskrit -oo',
        trickyPart: 'poo',
        definition: 'A gentle soapy liquid specially made for washing hair and scalp clean.',
        contextSentence:
          'After swimming in the salty ocean all afternoon, I packed lavender ___ for my shower.',
        memoryTip:
          'Borrowed from the Hindi word "campo" (to massage)—spell it in two clean halves: sham-POO!',
      },
      {
        id: 'sp-265',
        word: 'algebra',
        partOfSpeech: 'noun',
        languageOfOrigin: 'arabic',
        syllables: 'al-ge-bra',
        ruleTag: 'Arabic al- + soft g',
        trickyPart: 'ge',
        definition: 'A branch of mathematics that uses letters like x and y to represent unknown numbers in equations.',
        contextSentence:
          'Solving a mystery puzzle like "x + 7 = 15" gave our class a fun sneak peek at ___.',
        memoryTip:
          'Classic Arabic "al-" starter + soft G before E + "-bra": AL-GE-bra (from Arabic "al-jabr")!',
      },
    ],
  },

  // ═══════════ SET 14: GRADE 4 BEE FINALS ═══════════
  {
    id: 'en-spell-p13b-g4-14',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Grade 4 Bee Finals',
    subtitle: 'Conquer five legendary G4 school-bee tiebreaker words',
    badge: 'G4 Bee Boss',
    emblemCollectibleId: 'critter-sun-phoenix',
    items: [
      {
        id: 'sp-266',
        word: 'schedule',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'sched-ule',
        ruleTag: 'sch says /sk/ + -ule',
        trickyPart: 'sch',
        definition: 'A planned timetable showing when classes, activities, trains, or events take place.',
        contextSentence:
          'I taped our weekly soccer practice and piano lesson ___ onto the refrigerator door.',
        memoryTip:
          'Start with SCH saying /sk/ just like "school"—then add -ed- and -ule: SCH-ed-ule!',
      },
      {
        id: 'sp-267',
        word: 'stomach',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'stom-ach',
        ruleTag: 'Greek final ch = /k/',
        trickyPart: 'ach',
        definition: 'The muscular pouch in your belly that churns and begins breaking down the food you eat.',
        contextSentence:
          'Right before the lunch bell, my empty ___ let out a funny rumble during quiet reading.',
        memoryTip:
          'Never end it in -ck! Greek CH says /k/ at the end of stom-ACH—just like "ache" without the E!',
      },
      {
        id: 'sp-268',
        word: 'tongue',
        partOfSpeech: 'noun',
        languageOfOrigin: 'old-english',
        syllables: 'tongue',
        ruleTag: 'o says /u/ + silent -ue',
        trickyPart: 'gue',
        definition: 'The flexible muscular organ inside your mouth that helps you taste food and form spoken words.',
        contextSentence:
          'The sour lemon candy made my ___ tingle for ten whole seconds.',
        memoryTip:
          'Starts with T-O-N (not "tun") and finishes with silent U-E after G: ton-GUE!',
      },
      {
        id: 'sp-269',
        word: 'biscuit',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'bis-cuit',
        ruleTag: 'French silent u in -cuit',
        trickyPart: 'cuit',
        definition: 'A warm, flaky little bread roll baked with baking powder, or a crisp cookie in British English.',
        contextSentence:
          'Grandpa split open a flaky buttermilk ___ and drizzled golden wildflower honey on top.',
        memoryTip:
          'French for "twice-cooked" (bis + cuit)—keep that sneaky silent U tucked between C and I: bis-CUI-t!',
      },
      {
        id: 'sp-270',
        word: 'guardian',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'guard-i-an',
        ruleTag: 'French gu- + -ian',
        trickyPart: 'gua',
        definition: 'A trusted protector or legally responsible caregiver who watches over someone or something precious.',
        contextSentence:
          'Please ask a parent or ___ to sign the aquarium field trip permission slip by Friday.',
        memoryTip:
          'Remember U comes right after G in GU-ard (never "gaurd"!)—then add -ian: GU-ard-IAN!',
      },
    ],
  },
];
