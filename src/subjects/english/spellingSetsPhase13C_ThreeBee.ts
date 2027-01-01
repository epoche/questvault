import type { SpellingSet } from './spellingTypes';

/**
 * Phase 13C Three Bee Scripps Championship Expansion
 * 20 curated Three-Bee (Tier 4) sets · 100 words (sp-351 .. sp-450)
 * Covers Greek silent p/ch/y, French -ette/-eau/-ique & championship classics,
 * Latin finals vocabulary, Italian music & cuisine, Spanish, German, Japanese,
 * Arabic, Sanskrit & Hindi loanwords, and iconic National Finals legends.
 */
export const SPELLING_SETS_PHASE13C_THREE_BEE: SpellingSet[] = [
  // ═══════════ SET 1: GREEK SILENT P & PN ═══════════
  {
    id: 'en-spell-p13c-3b-01',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Greek Silent P & PN',
    subtitle: 'Master silent P openings in Greek pn-, ps-, and pt- words',
    badge: 'Greek Silent P',
    emblemCollectibleId: 'dino-chroma-bronto',
    items: [
      {
        id: 'sp-351',
        word: 'pneumonia',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'pneu-mo-nia',
        ruleTag: 'Silent p in pn- + eu',
        trickyPart: 'pneu',
        definition:
          'A serious lung infection that causes fever, coughing, and trouble breathing.',
        contextSentence:
          'The doctor listened to Liam\'s lungs carefully to make sure his stubborn cough had not turned into ___.',
        memoryTip:
          'Greek PNEU means "breath" or "lung"—keep the silent P before N and use EU for the /oo/ sound: PNEU-mo-nia!',
      },
      {
        id: 'sp-352',
        word: 'psychology',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'psy-chol-o-gy',
        ruleTag: 'Silent p in ps- + ch = /k/',
        trickyPart: 'psych',
        definition:
          'The scientific study of how the human mind thinks, feels, and shapes behavior.',
        contextSentence:
          'My older sister is studying ___ in college to learn how memory and daily habits work.',
        memoryTip:
          'Two Greek clues in one word: silent P starts PS-y (Greek "psyche," mind), and CH says hard /k/ in psy-CH-ology!',
      },
      {
        id: 'sp-353',
        word: 'pseudonym',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'pseu-do-nym',
        ruleTag: 'Silent p in ps- + Greek y',
        trickyPart: 'pseu',
        definition:
          'A made-up pen name that an author or artist uses instead of their real name.',
        contextSentence:
          'Samuel Clemens wrote his famous river adventures under the ___ Mark Twain.',
        memoryTip:
          'Greek PSEUDO ("false") + NYM ("name")—keep the silent P, EU for /oo/, and Greek Y in -nym!',
      },
      {
        id: 'sp-354',
        word: 'pterodactyl',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'pter-o-dac-tyl',
        ruleTag: 'Silent p in pt- + Greek y',
        trickyPart: 'pter',
        definition:
          'An extinct prehistoric flying reptile with leathery wings stretched from a long finger bone.',
        contextSentence:
          'At the natural history museum, a life-size model ___ hung high above the fossil hall.',
        memoryTip:
          'Greek PTERO ("wing") + DACTYL ("finger")—keep the silent P in PT- and finish with Greek Y in -tyl!',
      },
      {
        id: 'sp-355',
        word: 'pneumatic',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'greek',
        syllables: 'pneu-mat-ic',
        ruleTag: 'Silent p in pn- + -ic',
        trickyPart: 'pneu',
        definition:
          'Operated by, filled with, or driven by compressed air or pressurized gas.',
        contextSentence:
          'At the bank drive-through, a ___ tube whooshed our receipt canister smoothly back to the car.',
        memoryTip:
          'Spot the Greek root PNEU ("air" or "wind") right at the start: silent P + N-E-U + mat-ic!',
      },
    ],
  },

  // ═══════════ SET 2: GREEK CH = /k/ & Y ═══════════
  {
    id: 'en-spell-p13c-3b-02',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Greek CH = /k/ & Y',
    subtitle: 'Decode championship Greek roots packed with hard CH and middle Y',
    badge: 'Greek CH / Y',
    emblemCollectibleId: 'critter-moon-owl',
    items: [
      {
        id: 'sp-356',
        word: 'chrysanthemum',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'chry-san-the-mum',
        ruleTag: 'Greek ch = /k/ + y',
        trickyPart: 'chry',
        definition:
          'A bright autumn garden flower with dense, layered petals blooming in gold, red, or purple.',
        contextSentence:
          'Grandma placed a potted golden ___ beside the front porch steps to welcome October.',
        memoryTip:
          'Greek CHRYS ("gold") + ANTHEMON ("flower")—start with CH-R-Y, put "san-the" in the middle, and end with "mum"!',
      },
      {
        id: 'sp-357',
        word: 'chlorophyll',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'chlo-ro-phyll',
        ruleTag: 'Greek ch, ph, y + double l',
        trickyPart: 'phyll',
        definition:
          'The green pigment inside plant leaves that absorbs sunlight to help make food.',
        contextSentence:
          'In autumn, trees stop producing fresh ___, allowing hidden orange and yellow leaf colors to shine.',
        memoryTip:
          'Four Greek clues in one word: CHLO-ro ("green") + PHYLL ("leaf") with PH, Y, and TWO L\'s!',
      },
      {
        id: 'sp-358',
        word: 'choreography',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'cho-re-og-ra-phy',
        ruleTag: 'Greek ch = /k/ + ph = /f/',
        trickyPart: 'chore',
        definition:
          'The art of designing and arranging dance steps and stage movements for a performance.',
        contextSentence:
          'Our dance troupe practiced the upbeat ___ for weeks until every spin happened in perfect sync.',
        memoryTip:
          'Greek CHOREIA ("dance") + GRAPHY ("writing")—start with CH-O-R-E-O, then finish with -graphy using Greek PH!',
      },
      {
        id: 'sp-359',
        word: 'chronology',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'chro-nol-o-gy',
        ruleTag: 'Greek ch = /k/ + -ology',
        trickyPart: 'chro',
        definition:
          'The arrangement of events or dates in the exact order in which they happened over time.',
        contextSentence:
          'For our history exhibit, we drew a clear ___ showing each major space mission from earliest to latest.',
        memoryTip:
          'Greek CHRONO means "time"—start with CH saying hard /k/ (CHRO-n) and add -ology just like biology!',
      },
      {
        id: 'sp-360',
        word: 'chameleon',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'cha-me-leon',
        ruleTag: 'Greek ch = /k/ + -eon',
        trickyPart: 'cha',
        definition:
          'A slow-moving lizard with swiveling eyes and a gripping tail that can shift its skin color.',
        contextSentence:
          'The rainforest ___ blended right into the leafy branch as its skin shifted to bright emerald.',
        memoryTip:
          'Greek for "ground lion"! Start with CHA- (CH saying hard /k/), add ME, and finish with L-E-O-N (like lion): CHA-ME-LEON!',
      },
    ],
  },

  // ═══════════ SET 3: GREEK GRAND WORDS ═══════════
  {
    id: 'en-spell-p13c-3b-03',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Greek Grand Words',
    subtitle: 'Conquer sprawling multi-syllable classics from Greek myth and science',
    badge: 'Grand Greek',
    emblemCollectibleId: 'critter-chroma-dragon',
    items: [
      {
        id: 'sp-361',
        word: 'metamorphosis',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'met-a-mor-pho-sis',
        ruleTag: 'Greek meta- + morph + ph',
        trickyPart: 'ph',
        definition:
          'A dramatic physical transformation in form or structure, such as a caterpillar becoming a butterfly.',
        contextSentence:
          'Our class watched the entire ___ unfold as the chrysalis split open to reveal a monarch butterfly.',
        memoryTip:
          'Snap Greek building blocks together: META ("change") + MORPH ("shape," with Greek PH) + -osis!',
      },
      {
        id: 'sp-362',
        word: 'onomatopoeia',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'on-o-mat-o-poe-ia',
        ruleTag: 'Greek vowel cluster -oeia',
        trickyPart: 'poeia',
        definition:
          'The naming of a thing or action using a word that imitates its real-life sound, like "buzz" or "splash."',
        contextSentence:
          'Comic book artists love using ___ such as "boom" and "whoosh" to make action panels pop off the page.',
        memoryTip:
          'Break this spelling champion into beats: ONO-MATO-POE-IA—lock in the famous four-vowel finale O-E-I-A!',
      },
      {
        id: 'sp-363',
        word: 'archaeology',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'ar-chae-ol-o-gy',
        ruleTag: 'Greek ch = /k/ + ae',
        trickyPart: 'chae',
        definition:
          'The scientific study of past human cultures by digging up and examining ancient tools, pottery, and ruins.',
        contextSentence:
          'At summer museum camp, our guide explained how ___ uncovers ancient pottery and buried everyday tools.',
        memoryTip:
          'Greek ARCHAIOS means "ancient"—keep CH saying hard /k/ and the vowel pair AE right before -ology: ar-CHAE-ology!',
      },
      {
        id: 'sp-364',
        word: 'catastrophe',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'ca-tas-tro-phe',
        ruleTag: 'Greek ph + pronounced -e',
        trickyPart: 'phe',
        definition:
          'A sudden, terrible disaster or major mishap that causes widespread damage or ruin.',
        contextSentence:
          'Dropping the three-tier birthday cake right before guests arrived felt like a kitchen ___, until Mom turned it into sundaes.',
        memoryTip:
          'Tap all four Greek beats: ca-TAS-tro-PHE—use PH for /f/, and remember the final E is spoken aloud as /ee/!',
      },
      {
        id: 'sp-365',
        word: 'labyrinth',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'lab-y-rinth',
        ruleTag: 'Greek middle y',
        trickyPart: 'byr',
        definition:
          'A complicated, twisting maze of winding paths and hallways where it is very easy to get lost.',
        contextSentence:
          'In Greek mythology, the master inventor Daedalus designed a sprawling stone ___ on the island of Crete.',
        memoryTip:
          'Put Greek Y right after LAB, then finish with RINTH: lab-Y-rinth (watch out—it is Y first, then I)!',
      },
    ],
  },

  // ═══════════ SET 4: GREEK SCIENCE & SOUND ═══════════
  {
    id: 'en-spell-p13c-3b-04',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Greek Science & Sound',
    subtitle: 'Tackle sharp academic words from botany, math, and acoustics',
    badge: 'Greek Science',
    emblemCollectibleId: 'space-nebula-axolotl',
    items: [
      {
        id: 'sp-366',
        word: 'eucalyptus',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'eu-ca-lyp-tus',
        ruleTag: 'Greek eu- + middle y',
        trickyPart: 'euca',
        definition:
          'A tall, fragrant evergreen tree native to Australia whose oily leaves are the main food of koalas.',
        contextSentence:
          'The sleepy koala perched high in the branches of a towering ___ to nibble on silver-green leaves.',
        memoryTip:
          'Greek EU ("well") + CALYPT ("covered")—start with EU saying /yoo/, put Greek Y in -lyp-, and end with -tus!',
      },
      {
        id: 'sp-367',
        word: 'asymptote',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'as-ymp-tote',
        ruleTag: 'Greek y + -mpt-',
        trickyPart: 'symp',
        definition:
          'A straight boundary line on a math graph that a curve gets closer and closer to without ever touching.',
        contextSentence:
          'As the graphed curve stretched rightward, it hugged the dashed ___ closer and closer without crossing it.',
        memoryTip:
          'Greek A ("not") + SYM ("together") + PTOTE ("falling")—keep both Greek Y and P inside a-SYMP-tote!',
      },
      {
        id: 'sp-368',
        word: 'ephemeral',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'greek',
        syllables: 'e-phem-er-al',
        ruleTag: 'Greek ph = /f/ + -al',
        trickyPart: 'ph',
        definition:
          'Lasting for only a very brief moment or a single day before fading away.',
        contextSentence:
          'Morning frost on the meadow grass is ___, vanishing as soon as the warm sun climbs high.',
        memoryTip:
          'From Greek for "lasting a day"—use Greek PH for /f/ and sound out all four clean beats: e-PHEM-er-al!',
      },
      {
        id: 'sp-369',
        word: 'cacophony',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'ca-coph-o-ny',
        ruleTag: 'Greek ph = /f/ + c = /k/',
        trickyPart: 'coph',
        definition:
          'A harsh, jarring clash of loud, unpleasant noises happening all at once.',
        contextSentence:
          'Right before the concert began, thirty instruments tuning at once created a silly ___ in the hall.',
        memoryTip:
          'Greek CACO ("bad") + PHONY ("sound")—start with CA-CO using two hard C\'s, then Greek PH for /f/: CA-CO-PH-ony!',
      },
      {
        id: 'sp-370',
        word: 'dichotomy',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'di-chot-o-my',
        ruleTag: 'Greek ch = /k/ + -tomy',
        trickyPart: 'chot',
        definition:
          'A sharp division or contrast between two completely opposite sides or ideas.',
        contextSentence:
          'The essay highlights the ___ between the noisy, neon-lit city avenues and the hushed mountain trail.',
        memoryTip:
          'Greek DICHA ("in two") + TOMY ("cutting")—CH says hard /k/ in di-CHOT-omy, just like echo!',
      },
    ],
  },

  // ═══════════ SET 5: FRENCH -ETTE ELEGANCE ═══════════
  {
    id: 'en-spell-p13c-3b-05',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'French -ette Elegance',
    subtitle: 'Spot stylish French endings with twin T\'s and hidden letter teams',
    badge: 'French -ette',
    emblemCollectibleId: 'sweet-macaron-unicorn',
    items: [
      {
        id: 'sp-371',
        word: 'silhouette',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'sil-hou-ette',
        ruleTag: 'Silent h + French -ette',
        trickyPart: 'hou',
        definition:
          'A dark solid outline or shadow shape of a person or object seen against a bright background.',
        contextSentence:
          'Against the glowing orange sunset, the lone pine tree cast a dramatic dark ___ along the ridge.',
        memoryTip:
          'Watch the sneaky silent H and O-U in the middle: SIL-HOU-ETTE, finishing with stylish French -ette!',
      },
      {
        id: 'sp-372',
        word: 'etiquette',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'et-i-quette',
        ruleTag: 'French qu = /k/ + -ette',
        trickyPart: 'quette',
        definition:
          'The polite code of good manners and respectful behavior expected in social or formal situations.',
        contextSentence:
          'Good concert ___ means silencing your phone and waiting until the final note fades before clapping.',
        memoryTip:
          'French QU says hard /k/ right before -ETTE: snap all three clean pieces together as ET-I-QUETTE!',
      },
      {
        id: 'sp-373',
        word: 'marionette',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'mar-i-o-nette',
        ruleTag: 'French -ette + double t',
        trickyPart: 'nette',
        definition:
          'A jointed puppet operated from above by strings or wires attached to a wooden crossbar.',
        contextSentence:
          'The puppeteer tilted her wooden crossbars so the dancing ___ seemed to skip right across the stage.',
        memoryTip:
          'Spot the name "Mario" tucked inside! Spell MARIO + NETTE with ONE N and TWO T\'s at the end!',
      },
      {
        id: 'sp-374',
        word: 'vignette',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'vi-gnette',
        ruleTag: 'French gn = /ny/ + -ette',
        trickyPart: 'gn',
        definition:
          'A short, vivid written scene or delicate illustration with edges that fade softly into the page.',
        contextSentence:
          'The novel opened with a heartwarming ___ describing two cousins sharing warm cocoa during a snowstorm.',
        memoryTip:
          'In French, GN makes a smooth /ny/ sound—spell VI-GN-ETTE with G before N and French twin-T -ette!',
      },
      {
        id: 'sp-375',
        word: 'baguette',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'ba-guette',
        ruleTag: 'French gu = /g/ + -ette',
        trickyPart: 'guette',
        definition:
          'A long, narrow French loaf of bread with a crisp golden crust and a soft, airy inside.',
        contextSentence:
          'We stopped by the corner bakery to pick up a warm, crusty ___ for our afternoon picnic.',
        memoryTip:
          'French adds a quiet U after G to keep G hard before E—spell BA-GU-ETTE with twin T\'s!',
      },
    ],
  },

  // ═══════════ SET 6: FRENCH -EAU FLAIR ═══════════
  {
    id: 'en-spell-p13c-3b-06',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'French -eau Flair',
    subtitle: 'Let the three-vowel French team -eau sing a smooth long /oh/',
    badge: 'French -eau',
    emblemCollectibleId: 'sweet-golden-croissant',
    items: [
      {
        id: 'sp-376',
        word: 'chateau',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'cha-teau',
        ruleTag: 'French ch = /sh/ + -eau',
        trickyPart: 'eau',
        definition:
          'A grand French country mansion, stately manor, or castle surrounded by gardens or vineyards.',
        contextSentence:
          'During our trip through the Loire Valley, we toured a centuries-old stone ___ with pointed turrets.',
        memoryTip:
          'Two French signatures in one word: CH says soft /sh/, and E-A-U says long /oh/ in CHA-TEAU!',
      },
      {
        id: 'sp-377',
        word: 'tableau',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'tab-leau',
        ruleTag: 'French -eau says /oh/',
        trickyPart: 'eau',
        definition:
          'A dramatic still scene arranged on stage by motionless actors, like a living painting.',
        contextSentence:
          'At the end of Act One, the cast froze in a breathtaking ___ beneath a single golden spotlight.',
        memoryTip:
          'Picture a still scene laid out on a TAB-le, then add French -EAU for the /oh/ sound: TAB-LEAU!',
      },
      {
        id: 'sp-378',
        word: 'chapeau',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'cha-peau',
        ruleTag: 'French ch = /sh/ + -eau',
        trickyPart: 'eau',
        definition:
          'A stylish or dressy hat, especially one worn for a special celebration or theatrical costume.',
        contextSentence:
          'Grandmother wore a feathered velvet ___ to the spring garden concert.',
        memoryTip:
          'French for "hat"! Start with soft French CH (/sh/), put P in the middle, and top it off with -EAU!',
      },
      {
        id: 'sp-379',
        word: 'flambeau',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'flam-beau',
        ruleTag: 'French -eau says /oh/',
        trickyPart: 'eau',
        definition:
          'A tall blazing torch or ornate candlestick carried in parades and evening processions.',
        contextSentence:
          'Performers marched along the twilight parade route holding each glowing ___ high overhead.',
        memoryTip:
          'Hear "flame" right at the start! Spell FLAM + B + French -EAU for the bright /oh/ ending: FLAM-BEAU!',
      },
      {
        id: 'sp-380',
        word: 'bureau',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'bu-reau',
        ruleTag: 'French -eau says /oh/',
        trickyPart: 'eau',
        definition:
          'A wooden chest of drawers for clothes, or a specialized government office or news agency.',
        contextSentence:
          'Tessa folded her winter sweaters neatly and tucked them into the top drawer of her wooden ___.',
        memoryTip:
          'Only two smooth beats: BU + REAU—let French E-A-U handle the /oh/ ending every time!',
      },
    ],
  },

  // ═══════════ SET 7: FRENCH -IQUE MASTERY ═══════════
  {
    id: 'en-spell-p13c-3b-07',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'French -ique Mastery',
    subtitle: 'Spell crisp /eek/ endings with the signature French -ique pattern',
    badge: 'French -ique',
    emblemCollectibleId: 'critter-crystal-fox',
    items: [
      {
        id: 'sp-381',
        word: 'boutique',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'bou-tique',
        ruleTag: 'French ou + -ique',
        trickyPart: 'tique',
        definition:
          'A small, stylish specialty shop that sells curated clothing, jewelry, or handmade gifts.',
        contextSentence:
          'We browsed a cozy neighborhood ___ filled with hand-painted scarves and enamel pins.',
        memoryTip:
          'French OU says /oo/ in BOU-, and French -IQUE says /eek/—never spell it with "-eek"!',
      },
      {
        id: 'sp-382',
        word: 'critique',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'cri-tique',
        ruleTag: 'French -ique says /eek/',
        trickyPart: 'tique',
        definition:
          'A thoughtful, detailed review that evaluates both the strengths and weak spots of a creative work.',
        contextSentence:
          'Our art teacher gave each student a helpful ___ on how to brighten the shadows in our watercolors.',
        memoryTip:
          'Spell CRI- and snap on French -IQUE for the crisp /eek/ ending: CRI-TIQUE!',
      },
      {
        id: 'sp-383',
        word: 'mystique',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'mys-tique',
        ruleTag: 'Middle y + French -ique',
        trickyPart: 'myst',
        definition:
          'An intriguing air of magic, secrecy, or special fascination surrounding a person or place.',
        contextSentence:
          'The hidden hilltop observatory still carries an unforgettable ___ for curious young stargazers.',
        memoryTip:
          'Use Y right after M (just like "mystery") and finish with French -IQUE for /eek/: MYS-TIQUE!',
      },
      {
        id: 'sp-384',
        word: 'technique',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'tech-nique',
        ruleTag: 'ch = /k/ + French -ique',
        trickyPart: 'chn',
        definition:
          'A practiced method or skillful way of carrying out a task in sports, music, art, or science.',
        contextSentence:
          'Coach taught us a smoother breathing ___ to keep our swimming laps steady and fast.',
        memoryTip:
          'Pair hard CH (/k/) in TECH- with French -IQUE (/eek/) at the finish: TECH-NIQUE!',
      },
      {
        id: 'sp-385',
        word: 'antique',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'french',
        syllables: 'an-tique',
        ruleTag: 'French -ique says /eek/',
        trickyPart: 'tique',
        definition:
          'Belonging to a much earlier era and prized for its old age, rarity, or fine craftsmanship.',
        contextSentence:
          'Grandpa carefully polished an ___ brass pocket watch that had ticked in our family for generations.',
        memoryTip:
          'Link ANT- (from Latin "ante," meaning "before," cousin of "ancient") with French -IQUE (/eek/): AN-TIQUE!',
      },
    ],
  },

  // ═══════════ SET 8: FRENCH CHAMPIONSHIP CLASSICS ═══════════
  {
    id: 'en-spell-p13c-3b-08',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'French Championship Classics',
    subtitle: 'Defeat silent endings, soft -age, and double-letter French -eur traps',
    badge: 'French Finals',
    emblemCollectibleId: 'critter-otter-mage',
    items: [
      {
        id: 'sp-386',
        word: 'rendezvous',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'ren-dez-vous',
        ruleTag: 'Silent z & s in French',
        trickyPart: 'zvous',
        definition:
          'A prearranged meeting between two or more people at an agreed time and place.',
        contextSentence:
          'Our scout troop planned a noon ___ near the stone fountain after exploring the botanical garden.',
        memoryTip:
          'French for "present yourselves!" Spell REN-DEZ-VOUS and remember BOTH the Z and final S stay completely silent!',
      },
      {
        id: 'sp-387',
        word: 'camouflage',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'cam-ou-flage',
        ruleTag: 'French -ou- + -age = /ahzh/',
        trickyPart: 'ou',
        definition:
          'Colors, patterns, or coverings that help an animal or object blend invisibly into its surroundings.',
        contextSentence:
          'The arctic fox\'s snowy winter coat provides natural ___ against the bright white tundra.',
        memoryTip:
          'Watch the sneaky O-U right in the middle! Spell CAM-OU-FLAGE, ending with French -AGE saying soft /ahzh/!',
      },
      {
        id: 'sp-388',
        word: 'sabotage',
        partOfSpeech: 'verb',
        languageOfOrigin: 'french',
        syllables: 'sab-o-tage',
        ruleTag: 'French -age says /ahzh/',
        trickyPart: 'tage',
        definition:
          'To deliberately damage, disrupt, or undermine a plan, project, or machine on purpose.',
        contextSentence:
          'The sneaky storybook villain tried to ___ the town’s solar clock right before the festival.',
        memoryTip:
          'From French "sabot" (wooden shoe)! Spell SAB-O-TAGE with French -AGE saying soft /ahzh/!',
      },
      {
        id: 'sp-389',
        word: 'entrepreneur',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'en-tre-pre-neur',
        ruleTag: 'French -tre- + -eur',
        trickyPart: 'eneur',
        definition:
          'A creative business builder who launches and manages a new company to bring fresh ideas to life.',
        contextSentence:
          'Starting with a single neighborhood lemonade stand, the young ___ grew her recipe into a bottled juice brand.',
        memoryTip:
          'Break this French finals classic into four crisp beats: EN-TRE-PRE-NEUR (watch -TRE- and the French -EUR finish)!',
      },
      {
        id: 'sp-390',
        word: 'connoisseur',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'con-nois-seur',
        ruleTag: 'Double n, oi, double s, -eur',
        trickyPart: 'noiss',
        definition:
          'An expert judge with refined taste and deep knowledge in fine food, music, or art.',
        contextSentence:
          'My uncle is a true chocolate ___ who can identify where cocoa beans grew from just one bite.',
        memoryTip:
          'Double-double French alert! CON-NOIS-SEUR packs TWO N\'s, O-I in the middle, TWO S\'s, and French -EUR!',
      },
    ],
  },

  // ═══════════ SET 9: LATIN FINALS I ═══════════
  {
    id: 'en-spell-p13c-3b-09',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Latin Finals I',
    subtitle: 'Crack Latin prefixes, silent letters, and championship -tious endings',
    badge: 'Latin Finals I',
    emblemCollectibleId: 'space-nova-phoenix',
    items: [
      {
        id: 'sp-391',
        word: 'acquiesce',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'ac-qui-esce',
        ruleTag: 'Latin ac- + qu + -esce',
        trickyPart: 'esce',
        definition:
          'To accept, agree, or give in calmly without arguing, even if you feel slightly hesitant.',
        contextSentence:
          'After seeing how carefully we budgeted for pet supplies, Mom decided to ___ and let us adopt a hamster.',
        memoryTip:
          'Latin AD + QUIET ("rest quietly"): spell AC-QUI-ESCE and keep the silent C tucked inside -ESCE!',
      },
      {
        id: 'sp-392',
        word: 'conscientious',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'con-sci-en-tious',
        ruleTag: 'Silent c in sci + -tious',
        trickyPart: 'scien',
        definition:
          'Careful, thorough, and guided by a strong desire to do one\'s work honestly and well.',
        contextSentence:
          'The ___ lab partner double-checked every measurement before writing the final numbers on the poster.',
        memoryTip:
          'Spot "scien" (like science) hiding right inside! Spell CON + SCIEN + TIOUS with T-I-O-U-S at the end!',
      },
      {
        id: 'sp-393',
        word: 'procrastinate',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'pro-cras-ti-nate',
        ruleTag: 'Latin pro- + cras (tomorrow)',
        trickyPart: 'cras',
        definition:
          'To put off or delay doing an important task until later, often by finding distractions.',
        contextSentence:
          'Instead of choosing to ___ until Sunday night, Leo completed his book report on Friday afternoon.',
        memoryTip:
          'Latin PRO ("forward") + CRAS ("tomorrow")—spell PRO-CRAS-TI-NATE to remember "putting off till tomorrow"!',
      },
      {
        id: 'sp-394',
        word: 'exhilarate',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'ex-hil-a-rate',
        ruleTag: 'Silent h + -a-rate',
        trickyPart: 'xhil',
        definition:
          'To fill someone with lively excitement, joy, and a thrilling rush of energy.',
        contextSentence:
          'Zooming down the steep roller-coaster drop is sure to ___ every brave rider in the front car.',
        memoryTip:
          'Watch TWO traps: keep silent H after X (from Latin "hilaris," cheerful), and use A (not E) in -A-rate!',
      },
      {
        id: 'sp-395',
        word: 'surreptitious',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'sur-rep-ti-tious',
        ruleTag: 'Double r + -tious',
        trickyPart: 'rrep',
        definition:
          'Done secretly, stealthily, or slyly so that nobody notices what is happening.',
        contextSentence:
          'Maya took a ___ peek inside the hall closet to see if her parents had hidden a surprise skateboard.',
        memoryTip:
          'Latin SUB + R fuses into twin R\'s! Break it cleanly: SUR-REP-TI-TIOUS (TWO R\'s, ONE P, and -TIOUS)!',
      },
    ],
  },

  // ═══════════ SET 10: LATIN FINALS II ═══════════
  {
    id: 'en-spell-p13c-3b-10',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Latin Finals II',
    subtitle: 'Unlock expressive Latin adjectives and dramatic QU roots',
    badge: 'Latin Finals II',
    emblemCollectibleId: 'space-saturn-cat',
    items: [
      {
        id: 'sp-396',
        word: 'ubiquitous',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'u-biq-ui-tous',
        ruleTag: 'Latin qu + -tous',
        trickyPart: 'qui',
        definition:
          'Seeming to appear everywhere at once; found in nearly every place you look.',
        contextSentence:
          'Reusable water bottles have become so ___ at school that nearly every backpack has a side pocket for one.',
        memoryTip:
          'Latin UBIQUE means "everywhere"—keep Q-U-I right in the middle and finish with -TOUS: u-BIQ-ui-tous!',
      },
      {
        id: 'sp-397',
        word: 'magnanimous',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'mag-nan-i-mous',
        ruleTag: 'Latin magn- + anim- + -ous',
        trickyPart: 'nani',
        definition:
          'Generous, noble, and quick to forgive others, especially toward a rival after winning.',
        contextSentence:
          'In a ___ display of sportsmanship, the winning chess player praised her opponent\'s clever opening strategy.',
        memoryTip:
          'Latin MAGN ("great") + ANIM ("spirit") + OUS—spell MAG-NAN-I-MOUS for someone with a "great spirit"!',
      },
      {
        id: 'sp-398',
        word: 'perspicacious',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'per-spi-ca-cious',
        ruleTag: 'Latin spic- + -cious',
        trickyPart: 'cious',
        definition:
          'Remarkably quick to notice hidden details and understand tricky ideas clearly.',
        contextSentence:
          'The ___ young detective noticed the tiny paint smudge that everyone else had walked right past.',
        memoryTip:
          'Latin PER ("through") + SPIC ("look")—a sharp mind sees right through clues: PER-SPI-CA-CIOUS (with C-I-O-U-S)!',
      },
      {
        id: 'sp-399',
        word: 'soliloquy',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'so-lil-o-quy',
        ruleTag: 'Latin sol- + loqui + -quy',
        trickyPart: 'quy',
        definition:
          'A dramatic speech in a play where a lone character speaks private thoughts aloud to the audience.',
        contextSentence:
          'The spotlight narrowed onto the lead actor as she delivered a heartfelt ___ about choosing courage.',
        memoryTip:
          'Latin SOL ("alone") + LOQUI ("speak")—break it into SO-LIL-O-QUY, ending in Q-U-Y (never "-kwee")!',
      },
      {
        id: 'sp-400',
        word: 'equinox',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'e-qui-nox',
        ruleTag: 'Latin equi- + nox (night)',
        trickyPart: 'qui',
        definition:
          'Either of the two days each year in spring and autumn when daytime and nighttime are nearly equal in length.',
        contextSentence:
          'Our astronomy club stayed out past dusk on the autumn ___ to watch the seasonal constellations shift.',
        memoryTip:
          'Latin EQUI ("equal") + NOX ("night")—spell E-QUI-NOX with Q-U-I in the middle and X at the end!',
      },
    ],
  },

  // ═══════════ SET 11: LATIN FINALS III ═══════════
  {
    id: 'en-spell-p13c-3b-11',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Latin Finals III',
    subtitle: 'Beat notorious bee traps including the lone -sede verb and I-before-E flips',
    badge: 'Latin Finals III',
    emblemCollectibleId: 'critter-sun-phoenix',
    items: [
      {
        id: 'sp-401',
        word: 'sacrilegious',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'sac-ri-le-gious',
        ruleTag: 'I before E trap (-ri-le-)',
        trickyPart: 'rileg',
        definition:
          'Showing deep disrespect toward something regarded as holy, revered, or deeply treasured.',
        contextSentence:
          'The librarian joked that folding down the page corners of a rare first-edition book was practically ___.',
        memoryTip:
          'Famous Spelling Bee trap! It is NOT spelled like "religious"—put I first, then E: SAC-RI-LE-GIOUS!',
      },
      {
        id: 'sp-402',
        word: 'supersede',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'su-per-sede',
        ruleTag: 'Only -sede verb in English',
        trickyPart: 'sede',
        definition:
          'To replace or take the place of an older rule, tool, or system with a newer one.',
        contextSentence:
          'New digital maps will eventually ___ the torn paper road atlas tucked inside our glove compartment.',
        memoryTip:
          'The ONLY common English word ending in -SEDE! From Latin "super" (above) + "sedere" (to sit): SUPER + SEDE with S, not C!',
      },
      {
        id: 'sp-403',
        word: 'corroborate',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'cor-rob-o-rate',
        ruleTag: 'Double r + single b',
        trickyPart: 'rr',
        definition:
          'To confirm or back up a claim, story, or theory with fresh proof or supporting evidence.',
        contextSentence:
          'Two eyewitnesses stepped forward to ___ the hiker\'s report of spotting a rare snowy owl.',
        memoryTip:
          'Latin COR + ROBOR ("strengthen"): double the R, keep ONE B, and put O before -rate: CO-RR-O-B-O-RATE!',
      },
      {
        id: 'sp-404',
        word: 'ameliorate',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'a-me-lio-rate',
        ruleTag: 'Latin melior (better) + -ate',
        trickyPart: 'lio',
        definition:
          'To make a difficult, uncomfortable, or flawed situation noticeably better and easier to bear.',
        contextSentence:
          'Planting shade trees around the sunny blacktop playground will ___ the scorching afternoon heat.',
        memoryTip:
          'Spot Latin MELIOR ("better") right in the middle! Snap A + MELIO + RATE together: a-ME-LIO-rate!',
      },
      {
        id: 'sp-405',
        word: 'indefatigable',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'in-de-fat-i-ga-ble',
        ruleTag: 'Latin in- + de- + fatigare + -able',
        trickyPart: 'fatig',
        definition:
          'Full of tireless energy and determination; refusing to give up or wear out.',
        contextSentence:
          'Our ___ robotics captain stayed upbeat even after rebuilding the gear arm three times in one afternoon.',
        memoryTip:
          'Latin for "cannot be fatigued"! Spell IN-DE-FAT-I-GA-BLE—note there is NO "u" after G, and finish with -ABLE!',
      },
    ],
  },

  // ═══════════ SET 12: ITALIAN MUSIC HALL ═══════════
  {
    id: 'en-spell-p13c-3b-12',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Italian Music Hall',
    subtitle: 'Hear Italian double consonants, soft C/SC, and singing -o endings',
    badge: 'Italian Music',
    emblemCollectibleId: 'sweet-chroma-parfait',
    items: [
      {
        id: 'sp-406',
        word: 'crescendo',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'cre-scen-do',
        ruleTag: 'Italian sc = /sh/ before e',
        trickyPart: 'sc',
        definition:
          'A gradual steady rise in musical volume from soft to loud, or a dramatic build-up to a peak.',
        contextSentence:
          'The orchestra\'s strings swelled in a thrilling ___ that made the whole auditorium vibrate.',
        memoryTip:
          'In Italian music words, SC before E makes a /sh/ sound—spell CRE-SC-ENDO like a crescent moon growing!',
      },
      {
        id: 'sp-407',
        word: 'staccato',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'italian',
        syllables: 'stac-ca-to',
        ruleTag: 'Italian double c + single -to',
        trickyPart: 'cc',
        definition:
          'Played with short, crisp, sharply separated musical notes instead of smoothly connected tones.',
        contextSentence:
          'The pianist tapped out a playful ___ rhythm that sounded just like raindrops bouncing on a tin roof.',
        memoryTip:
          'Double C in the middle, only a single T at the end! Spell STAC-CA-TO (never "-tto")!',
      },
      {
        id: 'sp-408',
        word: 'concerto',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'con-cer-to',
        ruleTag: 'Italian c = /ch/ before e',
        trickyPart: 'cer',
        definition:
          'A grand musical composition written for one solo instrument accompanied by a full orchestra.',
        contextSentence:
          'At the youth symphony recital, a twelve-year-old violinist performed a joyful Mozart ___.',
        memoryTip:
          'In Italian, C before E sounds like /ch/—just start with "concert" and add a musical Italian -O!',
      },
      {
        id: 'sp-409',
        word: 'arpeggio',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'ar-peg-gio',
        ruleTag: 'Italian double g + -io',
        trickyPart: 'ggio',
        definition:
          'The notes of a musical chord played rapidly one after another in order, like strumming a harp.',
        contextSentence:
          'My piano teacher asked me to warm up with a sparkling C-major ___ up and down the keyboard.',
        memoryTip:
          'Italian for "like a harp"! Spell AR-PE-GG-IO with twin G\'s saying soft /j/ and an Italian -IO finish!',
      },
      {
        id: 'sp-410',
        word: 'impresario',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'im-pre-sa-rio',
        ruleTag: 'Single s + Italian -ario',
        trickyPart: 'sario',
        definition:
          'A creative organizer or director who plans, funds, and presents live shows, operas, or tours.',
        contextSentence:
          'The energetic theater ___ coordinated costumes, lighting, and ticket sales for the city\'s summer festival.',
        memoryTip:
          'Watch out—only ONE S, never two! Spell IM-PRE-SA-RIO with a bright Italian -ARIO ending!',
      },
    ],
  },

  // ═══════════ SET 13: ITALIAN KITCHEN & COAST ═══════════
  {
    id: 'en-spell-p13c-3b-13',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Italian Kitchen & Coast',
    subtitle: 'Spot Italian twin consonants, hard CCH, and crisp vowel endings',
    badge: 'Italian Classics',
    emblemCollectibleId: 'sweet-mint-gelato',
    items: [
      {
        id: 'sp-411',
        word: 'cappuccino',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'cap-puc-ci-no',
        ruleTag: 'Double p + double c',
        trickyPart: 'ppucc',
        definition:
          'An Italian espresso drink topped with steamed milk and a thick crown of velvety foam.',
        contextSentence:
          'At the sidewalk café, Mom sipped a foamy ___ dusted with a swirl of dark cocoa powder.',
        memoryTip:
          'Double-double Italian café classic! Remember double P and double C in ca-PP-u-CC-ino (where CC before I says /ch/)!',
      },
      {
        id: 'sp-412',
        word: 'risotto',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'ri-sot-to',
        ruleTag: 'Single s + double t',
        trickyPart: 'sott',
        definition:
          'A creamy northern Italian rice dish cooked slowly in warm broth with herbs, vegetables, or cheese.',
        contextSentence:
          'Dad stirred the steaming pan of mushroom ___ until every grain turned tender and creamy.',
        memoryTip:
          'From Italian "riso" (rice)! Use ONE S and TWO T\'s in ri-S-o-TT-o, finishing with an Italian -O!',
      },
      {
        id: 'sp-413',
        word: 'zucchini',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'zuc-chi-ni',
        ruleTag: 'Italian cch = /k/ before i',
        trickyPart: 'cch',
        definition:
          'A smooth, dark-green summer squash with mild flavor often sliced for stir-fries or baked into muffins.',
        contextSentence:
          'Our backyard garden grew a giant ___ so big we grated half of it into cinnamon bread.',
        memoryTip:
          'In Italian, C-C-H before I makes a hard /k/ sound—spell ZU-CCH-INI with TWO C\'s, an H, and ONE N!',
      },
      {
        id: 'sp-414',
        word: 'paparazzi',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'pa-pa-raz-zi',
        ruleTag: 'Italian double z = /ts/',
        trickyPart: 'zz',
        definition:
          'Freelance photographers who closely follow famous actors, athletes, and singers hoping for candid snapshots.',
        contextSentence:
          'A crowd of ___ lined the red carpet outside the awards hall with camera lenses clicking nonstop.',
        memoryTip:
          'Italian plural ending in -I! Spell PA-PA + RA-ZZ-I—easy "papa" at the front and twin Z\'s saying /ts/ at the end!',
      },
      {
        id: 'sp-415',
        word: 'archipelago',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'ar-chi-pel-a-go',
        ruleTag: 'Hard ch = /k/ + -pelago',
        trickyPart: 'chi',
        definition:
          'A large group or sweeping chain of islands clustered together across a sea or ocean.',
        contextSentence:
          'Hawaii is a volcanic ___ stretching across hundreds of miles of bright blue Pacific water.',
        memoryTip:
          'CH says hard /k/ right before I! Tap all five crisp beats: AR-CHI-PEL-A-GO, ending with a clear -O!',
      },
    ],
  },

  // ═══════════ SET 14: SPANISH TREASURES ═══════════
  {
    id: 'en-spell-p13c-3b-14',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Spanish Treasures',
    subtitle: 'Spell sun-drenched Spanish words with pure vowels and twin L\'s',
    badge: 'Spanish Origin',
    emblemCollectibleId: 'critter-acorn-hedgehog',
    items: [
      {
        id: 'sp-416',
        word: 'quesadilla',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'que-sa-dil-la',
        ruleTag: 'Spanish qu = /k/ + ll = /y/',
        trickyPart: 'ques',
        definition:
          'A warm folded tortilla filled with melted cheese and toasted in a skillet until crisp and golden.',
        contextSentence:
          'After soccer practice, Mateo made a sizzling black-bean and cheddar ___ for an afternoon snack.',
        memoryTip:
          'From Spanish "queso" (cheese)! QU says /k/ in QUE-sa, and Spanish double L says /y/ in -DI-LL-A!',
      },
      {
        id: 'sp-417',
        word: 'armadillo',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'ar-ma-dil-lo',
        ruleTag: 'Spanish double l + -o',
        trickyPart: 'll',
        definition:
          'A burrowing mammal covered in flexible bony shell plates that can curl up to stay safe.',
        contextSentence:
          'On our Texas nature trail, a shy ___ trotted past the mesquite bushes sniffing for beetles.',
        memoryTip:
          'Spanish for "little armored one"! Start with ARMA ("armor"), add DIL, and keep TWO L\'s in -DI-LL-O (pronounced with a clear /l/ in English)!',
      },
      {
        id: 'sp-418',
        word: 'chihuahua',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'chi-hua-hua',
        ruleTag: 'Spanish silent h + double hua',
        trickyPart: 'hua',
        definition:
          'The tiniest recognized dog breed, originally named after a northern Mexican state, known for large alert ears.',
        contextSentence:
          'Wearing a cozy knit sweater, the lively little ___ trotted proudly beside its owner in the park.',
        memoryTip:
          'Named after Chihuahua, Mexico! Start with CHI, then repeat H-U-A twice with silent H\'s: CHI-HUA-HUA!',
      },
      {
        id: 'sp-419',
        word: 'sombrero',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'som-bre-ro',
        ruleTag: 'Spanish sombra (shade) + -ero',
        trickyPart: 'brer',
        definition:
          'A tall, wide-brimmed hat woven from straw or felt to shield the face and shoulders from bright sun.',
        contextSentence:
          'The mariachi trumpeter wore a brightly embroidered ___ with silver stitching along the wide brim.',
        memoryTip:
          'Comes from Spanish "sombra" (shade)—keep M before B and clear vowels all the way: SOM-BRE-RO!',
      },
      {
        id: 'sp-420',
        word: 'chinchilla',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'chin-chil-la',
        ruleTag: 'Double ch + double l',
        trickyPart: 'll',
        definition:
          'A small, leaping South American rodent prized for its extraordinarily soft, velvety gray fur.',
        contextSentence:
          'At the pet expo, the fluffy ___ took a joyful roll inside its tray of fine volcanic dust.',
        memoryTip:
          'Start with CHIN, swap N for L in CHIL, and add -LA! Spell CHIN + CHIL + LA—remember ONE N and TWO L\'s right before the final A!',
      },
    ],
  },

  // ═══════════ SET 15: GERMAN COMPOUNDS & EI ═══════════
  {
    id: 'en-spell-p13c-3b-15',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'German Compounds & EI',
    subtitle: 'Join crisp German noun blocks and spot E-I saying long /i/',
    badge: 'German EI',
    emblemCollectibleId: 'space-astro-corgi',
    items: [
      {
        id: 'sp-421',
        word: 'kindergarten',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'kin-der-gar-ten',
        ruleTag: 'German compound + -ten',
        trickyPart: 'garten',
        definition:
          'The school year for five-year-old beginners that introduces reading, numbers, art, and play before first grade.',
        contextSentence:
          'I still remember finger-painting a giant purple dinosaur during my very first week of ___.',
        memoryTip:
          'German for "children\'s garden"—watch the classic trap: it ends in -GARTEN with a T, NOT "garden" with a D!',
      },
      {
        id: 'sp-422',
        word: 'wanderlust',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'wan-der-lust',
        ruleTag: 'German compound noun',
        trickyPart: 'wander',
        definition:
          'A strong, irresistible urge to travel, explore distant lands, and discover new places.',
        contextSentence:
          'Reading adventure atlases before bedtime filled Sofia with ___ to visit snowy peaks and coral islands.',
        memoryTip:
          'Glue two clean German words together with no extra letters: WANDER ("roam") + LUST ("eagerness")!',
      },
      {
        id: 'sp-423',
        word: 'zeitgeist',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'zeit-geist',
        ruleTag: 'German z = /ts/ + double ei',
        trickyPart: 'ei',
        definition:
          'The defining mood, spirit, beliefs, and cultural trends shared by people during a particular era.',
        contextSentence:
          'Retro neon sneakers and pixel-art games captured the playful ___ of the 1980s.',
        memoryTip:
          'German ZEIT ("time") + GEIST ("spirit")—BOTH halves use E-I to make the long /i/ sound: Z-EI-T-G-EI-ST!',
      },
      {
        id: 'sp-424',
        word: 'poltergeist',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'pol-ter-geist',
        ruleTag: 'German ei = long /i/',
        trickyPart: 'geist',
        definition:
          'A mischievous, noisy ghost in folklore believed to rattle doors, knock on walls, and toss objects around.',
        contextSentence:
          'When the cupboard door swung open by itself, we laughed and blamed a silly ___ before spotting our cat.',
        memoryTip:
          'German POLTERN ("to rumble") + GEIST ("spirit")—remember German E-I says long /i/ in -G-EI-ST!',
      },
      {
        id: 'sp-425',
        word: 'edelweiss',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'e-del-weiss',
        ruleTag: 'German w = /v/ + ei + ss',
        trickyPart: 'weiss',
        definition:
          'A velvety white star-shaped wildflower that blooms high on rocky ledges in the snowy Alps.',
        contextSentence:
          'Mountaineers spotted a tiny cluster of fuzzy white ___ blooming beside the steep alpine trail.',
        memoryTip:
          'German EDEL ("noble") + WEISS ("white")—remember German E-I says long /i/ and finish with TWO S\'s: E-DEL-W-EI-SS!',
      },
    ],
  },

  // ═══════════ SET 16: JAPANESE CLEAN VOWELS ═══════════
  {
    id: 'en-spell-p13c-3b-16',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Japanese Clean Vowels',
    subtitle: 'Sound out open Japanese syllables using pure vowels and crisp K\'s',
    badge: 'Japanese Origin',
    emblemCollectibleId: 'sweet-matcha-mochi',
    items: [
      {
        id: 'sp-426',
        word: 'tsunami',
        partOfSpeech: 'noun',
        languageOfOrigin: 'japanese',
        syllables: 'tsu-na-mi',
        ruleTag: 'Japanese ts- + pure vowels',
        trickyPart: 'ts',
        definition:
          'A series of towering ocean waves triggered by an underwater earthquake or volcanic eruption.',
        contextSentence:
          'Coastal sirens sound immediately whenever an underwater quake might trigger a towering ___.',
        memoryTip:
          'Japanese TSU ("harbor") + NAMI ("wave")—never forget the opening T in TS-U-NA-MI!',
      },
      {
        id: 'sp-427',
        word: 'ikebana',
        partOfSpeech: 'noun',
        languageOfOrigin: 'japanese',
        syllables: 'i-ke-ba-na',
        ruleTag: 'Japanese pure vowels + k',
        trickyPart: 'eba',
        definition:
          'The traditional Japanese art of arranging fresh stems, blossoms, and branches with graceful balance and simplicity.',
        contextSentence:
          'At the cultural center, Grandma admired a serene ___ display made of pine twigs and white lilies.',
        memoryTip:
          'Japanese IKE ("living") + BANA ("flowers")—four pure, crisp vowel beats with K, never C: I-KE-BA-NA!',
      },
      {
        id: 'sp-428',
        word: 'teriyaki',
        partOfSpeech: 'noun',
        languageOfOrigin: 'japanese',
        syllables: 'ter-i-ya-ki',
        ruleTag: 'Japanese pure vowels + k',
        trickyPart: 'iya',
        definition:
          'A savory Japanese dish of grilled food glazed in a glossy, sweet-and-salty soy sauce blend.',
        contextSentence:
          'Tonight we served steaming jasmine rice with roasted broccoli and sizzling chicken ___ for family dinner.',
        memoryTip:
          'Japanese TERI ("glossy shine") + YAKI ("grilled")—snap four crisp beats: TER-I-YA-KI with K, not C!',
      },
      {
        id: 'sp-429',
        word: 'karaoke',
        partOfSpeech: 'noun',
        languageOfOrigin: 'japanese',
        syllables: 'kar-a-o-ke',
        ruleTag: 'Japanese pure vowels + k',
        trickyPart: 'aoke',
        definition:
          'A fun musical activity where singers perform along to recorded backing tracks while reading lyrics on a screen.',
        contextSentence:
          'At Mia\'s birthday sleepover, everyone took turns singing pop songs during living-room ___.',
        memoryTip:
          'Japanese for "empty orchestra"! Use TWO K\'s (never C) and sound out every vowel cleanly: KAR-A-O-KE!',
      },
      {
        id: 'sp-430',
        word: 'bonsai',
        partOfSpeech: 'noun',
        languageOfOrigin: 'japanese',
        syllables: 'bon-sai',
        ruleTag: 'Japanese ai = long /i/',
        trickyPart: 'sai',
        definition:
          'A miniature living tree carefully pruned and shaped over years to grow gracefully inside a shallow pot.',
        contextSentence:
          'At the botanical conservatory, a tiny pine ___ stood only twelve inches tall yet was over sixty years old.',
        memoryTip:
          'Japanese BON ("tray") + SAI ("plant")—finish with A-I for the long /i/ sound: BON-SAI!',
      },
    ],
  },

  // ═══════════ SET 17: ARABIC STARS & SPICES ═══════════
  {
    id: 'en-spell-p13c-3b-17',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Arabic Stars & Spices',
    subtitle: 'Decode Arabic al- prefixes, astronomy terms, and golden trade words',
    badge: 'Arabic Origin',
    emblemCollectibleId: 'space-comet-whale',
    items: [
      {
        id: 'sp-431',
        word: 'algorithm',
        partOfSpeech: 'noun',
        languageOfOrigin: 'arabic',
        syllables: 'al-go-ri-thm',
        ruleTag: 'Arabic al- + -rithm',
        trickyPart: 'rithm',
        definition:
          'A clear, step-by-step set of rules or instructions a person or computer follows to solve a problem.',
        contextSentence:
          'In coding club, we wrote a simple sorting ___ to arrange twenty puzzle cards from smallest to largest.',
        memoryTip:
          'Starts with Arabic AL- (honoring scholar al-Khwarizmi), and ends in -RITHM with an I—NOT "y" like rhythm!',
      },
      {
        id: 'sp-432',
        word: 'saffron',
        partOfSpeech: 'noun',
        languageOfOrigin: 'arabic',
        syllables: 'saf-fron',
        ruleTag: 'Arabic spice + double f',
        trickyPart: 'ff',
        definition:
          'A fragrant, prized golden-red spice harvested from the delicate threads of purple crocus blossoms.',
        contextSentence:
          'Just a tiny pinch of ___ turned the entire pot of festive rice a glowing golden yellow.',
        memoryTip:
          'From Arabic "za\'faran"! Remember TWO F\'s right in the middle and -ON at the end: SA-FF-RON!',
      },
      {
        id: 'sp-433',
        word: 'zenith',
        partOfSpeech: 'noun',
        languageOfOrigin: 'arabic',
        syllables: 'ze-nith',
        ruleTag: 'Arabic astronomy + z',
        trickyPart: 'th',
        definition:
          'The highest point in the sky directly overhead, or the peak moment of success and achievement.',
        contextSentence:
          'At high noon in summer, the bright sun climbed near its ___ above the desert dunes.',
        memoryTip:
          'Reach for Z at the very top of the sky! Two crisp beats: ZE-NITH (with one N and -TH at the finish)!',
      },
      {
        id: 'sp-434',
        word: 'azimuth',
        partOfSpeech: 'noun',
        languageOfOrigin: 'arabic',
        syllables: 'az-i-muth',
        ruleTag: 'Arabic compass + -muth',
        trickyPart: 'zi',
        definition:
          'The horizontal compass angle measured clockwise from north to pinpoint a star or landmark on the horizon.',
        contextSentence:
          'To aim the telescope at Jupiter, we measured the bright planet\'s exact ___ from true north.',
        memoryTip:
          'From Arabic for "the directions"! Spell AZ-I-MUTH with Z, middle I, and -MUTH (U, not O)!',
      },
      {
        id: 'sp-435',
        word: 'alchemy',
        partOfSpeech: 'noun',
        languageOfOrigin: 'arabic',
        syllables: 'al-che-my',
        ruleTag: 'Arabic al- + ch = /k/',
        trickyPart: 'che',
        definition:
          'An ancient forerunner of modern science whose dreamers tried to turn ordinary metals into shining gold.',
        contextSentence:
          'In our fantasy book, the wizard studied ___ hoping to transform rusty iron keys into pure gold.',
        memoryTip:
          'Spot Arabic AL- ("the") + CHEM (like chemistry, with CH saying /k/) + Y: AL-CHE-MY!',
      },
    ],
  },

  // ═══════════ SET 18: SANSKRIT & HINDI GEMS ═══════════
  {
    id: 'en-spell-p13c-3b-18',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Sanskrit & Hindi Gems',
    subtitle: 'Explore South Asian loanwords packed with vivid nature and story imagery',
    badge: 'Sanskrit & Hindi',
    emblemCollectibleId: 'critter-red-panda',
    items: [
      {
        id: 'sp-436',
        word: 'juggernaut',
        partOfSpeech: 'noun',
        languageOfOrigin: 'sanskrit',
        syllables: 'jug-ger-naut',
        ruleTag: 'Sanskrit origin + double g + -naut',
        trickyPart: 'gg',
        definition:
          'A huge, unstoppable force or powerhouse team that surges forward overcoming every obstacle in its path.',
        contextSentence:
          'After winning twelve straight robotics matches, our defending school team looked like an unstoppable ___.',
        memoryTip:
          'From Sanskrit "Jagannatha"! Keep TWO G\'s in JUG-GER and finish with -NAUT (just like astronaut): JUG-GER-NAUT!',
      },
      {
        id: 'sp-437',
        word: 'veranda',
        partOfSpeech: 'noun',
        languageOfOrigin: 'sanskrit',
        syllables: 've-ran-da',
        ruleTag: 'South Asian loanword + single r',
        trickyPart: 'ran',
        definition:
          'A breezy, roofed open porch stretching along the outside of a house, often framed by railings or pillars.',
        contextSentence:
          'Every summer evening, Grandpa sipped iced oolong tea on the shady wooden ___ overlooking the garden.',
        memoryTip:
          'Originally from Portuguese "varanda," borrowed into Hindi and Bengali before reaching English! Just ONE R and crisp vowels: VE-RAN-DA!',
      },
      {
        id: 'sp-438',
        word: 'maharaja',
        partOfSpeech: 'noun',
        languageOfOrigin: 'sanskrit',
        syllables: 'ma-ha-ra-ja',
        ruleTag: 'Sanskrit maha- (great) + raja (king)',
        trickyPart: 'hara',
        definition:
          'A historic title meaning "great king," once held by royal rulers of grand palaces in ancient India.',
        contextSentence:
          'In the museum gallery, we saw a jeweled ceremonial elephant saddle that once belonged to a ___.',
        memoryTip:
          'Sanskrit MAHA ("great") + RAJA ("ruler")—every single vowel is an A across four rhythmic beats: MA-HA-RA-JA!',
      },
      {
        id: 'sp-439',
        word: 'nirvana',
        partOfSpeech: 'noun',
        languageOfOrigin: 'sanskrit',
        syllables: 'nir-va-na',
        ruleTag: 'Sanskrit -ir- + -vana',
        trickyPart: 'nir',
        definition:
          'A state of complete peace, calm joy, and freedom from every worry or stress.',
        contextSentence:
          'Curling up in a sunny window seat with a brand-new mystery novel felt like pure reading ___.',
        memoryTip:
          'From Sanskrit "nirvana" (literally "blowing out" worry and craving to reach peace)! Remember I (not E) in NIR-, followed by clean vowels VA-NA: NIR-VA-NA!',
      },
      {
        id: 'sp-440',
        word: 'bungalow',
        partOfSpeech: 'noun',
        languageOfOrigin: 'sanskrit',
        syllables: 'bun-ga-low',
        ruleTag: 'Hindi/Sanskrit + -ow',
        trickyPart: 'low',
        definition:
          'A cozy, compact single-story house, often featuring a wide front porch and gently sloping roof.',
        contextSentence:
          'During our coastal vacation, our family rented a sunny yellow ___ just two blocks from the beach.',
        memoryTip:
          'A low, cozy cottage! Spell BUN + GA + LOW—literally ending in "low" like its single-story roof!',
      },
    ],
  },

  // ═══════════ SET 19: NATIONAL FINALS LEGENDS I ═══════════
  {
    id: 'en-spell-p13c-3b-19',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'National Finals Legends I',
    subtitle: 'Master five iconic bee stumpers named for kings, explorers, and botanists',
    badge: 'Finals Legends I',
    emblemCollectibleId: 'magic-chroma-unicorn',
    items: [
      {
        id: 'sp-441',
        word: 'pharaoh',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'phar-aoh',
        ruleTag: 'ph = /f/ + rare -aoh',
        trickyPart: 'aoh',
        definition:
          'A royal ruler and monarch of ancient Egypt who wore a ceremonial crown and governed the Nile kingdom.',
        contextSentence:
          'Inside the museum\'s Egyptian gallery, we admired a golden mask made for a young ___ thousands of years ago.',
        memoryTip:
          'Originally ancient Egyptian, spelled via Greek with PH for /f/—put A BEFORE O, and finish with silent H: PHAR-AOH!',
      },
      {
        id: 'sp-442',
        word: 'fuchsia',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'fuch-sia',
        ruleTag: 'Named for Fuchs + -ia',
        trickyPart: 'chs',
        definition:
          'A vivid purplish-pink color, or a decorative garden plant known for its bright bell-shaped blossoms.',
        contextSentence:
          'For the sunset poster, Emma blended magenta and violet until her palette glowed with bright ___.',
        memoryTip:
          'Named after German botanist Leonhart FUCHS! Spell his exact last name F-U-C-H-S, then add -IA: FUCHS-IA!',
      },
      {
        id: 'sp-443',
        word: 'dachshund',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'dachs-hund',
        ruleTag: 'German Dachs + Hund',
        trickyPart: 'chs',
        definition:
          'A small, playful dog breed with a long body, floppy ears, and very short legs.',
        contextSentence:
          'Our neighbor\'s tiny brown ___ wagged its tail furiously while wearing a striped knit sweater.',
        memoryTip:
          'German DACHS ("badger") + HUND ("dog")—never drop the C-H-S in the middle or H-U-N-D at the end!',
      },
      {
        id: 'sp-444',
        word: 'schadenfreude',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'scha-den-freu-de',
        ruleTag: 'German sch- + eu = /oi/',
        trickyPart: 'freude',
        definition:
          'A mischievous feeling of secret amusement or satisfaction when someone else suffers a minor mishap.',
        contextSentence:
          'Liam felt a tiny twinge of ___ when the bragging villain in the comic book slipped on his own banana peel.',
        memoryTip:
          'German SCHADEN ("harm") + FREUDE ("joy")—remember SCH says /sh/, E-U says /oi/, and the final E is spoken!',
      },
      {
        id: 'sp-445',
        word: 'bougainvillea',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'bou-gain-vil-lea',
        ruleTag: 'French name + -ea',
        trickyPart: 'gainvill',
        definition:
          'A sun-loving climbing tropical vine covered in bursts of papery magenta, orange, or purple petals.',
        contextSentence:
          'Cascades of bright pink ___ spilled over the stucco garden wall in the warm summer breeze.',
        memoryTip:
          'Named for French navigator Bougainville! Spell BOU-GAIN-VILLE, then add a final A (syllables: bou-gain-vil-lea)!',
      },
    ],
  },

  // ═══════════ SET 20: NATIONAL FINALS LEGENDS II ═══════════
  {
    id: 'en-spell-p13c-3b-20',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'National Finals Legends II',
    subtitle: 'Step onto the championship microphone with five unforgettable grand-finale words',
    badge: 'Finals Legends II',
    emblemCollectibleId: 'space-chroma-narwhal',
    items: [
      {
        id: 'sp-446',
        word: 'sarsaparilla',
        partOfSpeech: 'noun',
        languageOfOrigin: 'spanish',
        syllables: 'sar-sa-pa-ril-la',
        ruleTag: 'Hidden first r + double l',
        trickyPart: 'sars',
        definition:
          'A sweet, old-fashioned root-beer-style soda flavored with the dried roots of tropical vines.',
        contextSentence:
          'At the historic frontier town fair, we shared a frosty glass of foaming ___ on a hot afternoon.',
        memoryTip:
          'Don\'t skip the sneaky first R! Spell SAR-SA-PA-RIL-LA—three A\'s in a row (SAR-SA-PA) and twin L\'s before the final A!',
      },
      {
        id: 'sp-447',
        word: 'chiaroscuro',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'chi-a-ro-scu-ro',
        ruleTag: 'Italian ch = /k/ before i + scuro',
        trickyPart: 'chiar',
        definition:
          'An artistic painting technique using bold contrasts between bright light and deep shadow to create 3D drama.',
        contextSentence:
          'The museum guide pointed out how Rembrandt used dramatic ___ to make the glowing candle seem almost real.',
        memoryTip:
          'Italian CHIARO ("bright," with CH saying /k/) + SCURO ("dark")—glue both halves together: CHIARO-SCURO!',
      },
      {
        id: 'sp-448',
        word: 'doppelganger',
        partOfSpeech: 'noun',
        languageOfOrigin: 'german',
        syllables: 'dop-pel-gang-er',
        ruleTag: 'German double p + -el',
        trickyPart: 'ppel',
        definition:
          'A remarkably lifelike double or look-alike of a living person, even when the two are completely unrelated.',
        contextSentence:
          'Everyone laughed when Sofia met her exact ___ at summer camp—they even wore the same teal backpack!',
        memoryTip:
          'German DOPPEL ("double," with TWO P\'s and -EL, not -LE!) + GANGER ("walker"): DOP-PEL-GANG-ER!',
      },
      {
        id: 'sp-449',
        word: 'verisimilitude',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ver-i-si-mil-i-tude',
        ruleTag: 'Latin veri- + simil- + -tude',
        trickyPart: 'simili',
        definition:
          'The lifelike quality of appearing completely true, believable, and authentic in a story or film.',
        contextSentence:
          'Authentic period costumes and creaky wooden floors gave the historical movie remarkable ___.',
        memoryTip:
          'Latin VERI ("true") + SIMIL ("alike") + ITUDE—watch all FOUR I\'s marching smoothly: VER-I-S-I-M-I-L-I-TUDE!',
      },
      {
        id: 'sp-450',
        word: 'sesquipedalian',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'ses-qui-pe-da-lian',
        ruleTag: 'Latin sesqui- + ped- + -alian',
        trickyPart: 'sesqui',
        definition:
          'Having an impressively huge number of syllables, or fond of using extra-long championship words.',
        contextSentence:
          'Winning the national bee finals meant spelling a ___ fourteen-letter word without missing a single beat.',
        memoryTip:
          'From Latin for "a foot and a half long"! Break the grand finale into SES + QUI + PED + ALIAN: SES-QUI-PE-DA-LIAN!',
      },
    ],
  },
];
