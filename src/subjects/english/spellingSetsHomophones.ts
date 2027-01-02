import type { SpellingSet } from './spellingTypes';

/**
 * Wave 4 — High-Frequency Scripps Spelling Bee Homophone Twins (2 sets × 5 words = 10 words).
 * Expands the built-in Spelling Bee catalog from 90 sets / 450 words → 92 sets / 460 words.
 * Each word pairs an accurate definition and memory trick contrasting its homophone twin.
 */
export const SPELLING_SETS_HOMOPHONES: SpellingSet[] = [
  {
    id: 'en-spell-w4-homo-1',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Homophone Twins 1',
    subtitle: 'Beat classic Bee traps: stationary/stationery, principle & capitol/capital',
    badge: 'Homophone Trap',
    emblemCollectibleId: 'thanksgiving-cider-owl',
    items: [
      {
        id: 'sp-451',
        word: 'stationary',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'sta-tion-ar-y',
        ruleTag: 'Homophone (-ary = standing still)',
        trickyPart: 'ary',
        definition: 'Standing completely still in one spot and not moving or changing position.',
        contextSentence:
          'Before boarding, wait until the commuter train comes to a ___ stop beside the yellow safety line.',
        memoryTip:
          'Contrast with "stationery": st-A-tion-A-ry has an A for "At rest" (parked and not moving)!',
      },
      {
        id: 'sp-452',
        word: 'stationery',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'sta-tion-er-y',
        ruleTag: 'Homophone (-ery = paper & envelopes)',
        trickyPart: 'ery',
        definition: 'Special writing paper, thank-you cards, and matching envelopes used for letters.',
        contextSentence:
          'Grandma wrote her birthday letter on floral ___ tucked inside a pastel lavender envelope.',
        memoryTip:
          'Contrast with "stationary": station-E-ry has an E for "Envelope" and "lettEr" paper!',
      },
      {
        id: 'sp-453',
        word: 'principle',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'prin-ci-ple',
        ruleTag: 'Homophone (-ple = rule)',
        trickyPart: 'ple',
        definition: 'A foundational rule, moral belief, or scientific law that guides choices and explains how things work.',
        contextSentence:
          'Fair play is the guiding ___ of our school robotics league, even during the final championship.',
        memoryTip:
          'Contrast with "principal" (school leader = your "pal"): a princi-PLE is a ru-LE (both end in -LE)!',
      },
      {
        id: 'sp-454',
        word: 'capitol',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'cap-i-tol',
        ruleTag: 'Homophone (-tol = domed building)',
        trickyPart: 'tol',
        definition: 'The grand government building, often topped with a round dome, where lawmakers gather to debate laws.',
        contextSentence:
          'On our fifth-grade field trip, we toured the marble rotunda inside the state ___.',
        memoryTip:
          'Contrast with "capital": capit-O-l has an O shaped just like the round d-O-me on the building!',
      },
      {
        id: 'sp-455',
        word: 'capital',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'cap-i-tal',
        ruleTag: 'Homophone (-tal = city / letter)',
        trickyPart: 'tal',
        definition: 'The official city where a nation or state government is based, or an uppercase letter at the start of a name.',
        contextSentence:
          'Taipei is the lively ___ of Taiwan, famous for night markets, museums, and mountain trails.',
        memoryTip:
          'Contrast with "capitol" (the domed building): capit-A-l with an A names a city, wealth, or uppercase letter!',
      },
    ],
  },
  {
    id: 'en-spell-w4-homo-2',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Homophone Twins 2',
    subtitle: 'Master complement/compliment, counsel/council & discreet',
    badge: 'Homophone Trap',
    emblemCollectibleId: 'puppypark-golden-fetch',
    items: [
      {
        id: 'sp-456',
        word: 'complement',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'com-ple-ment',
        ruleTag: 'Homophone (comple- = complete)',
        trickyPart: 'ple',
        definition: 'To pair with something so well that both parts complete or enhance each other.',
        contextSentence:
          'Tart passionfruit syrup and creamy oolong tea ___ each other wonderfully in this iced drink.',
        memoryTip:
          'Contrast with "compliment": compl-E-ment has an E because it makes a pair compl-E-te!',
      },
      {
        id: 'sp-457',
        word: 'compliment',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'com-pli-ment',
        ruleTag: 'Homophone (-pli- = praise)',
        trickyPart: 'pli',
        definition: 'A warm, polite remark praising someone’s kindness, effort, talent, or style.',
        contextSentence:
          'Maya beamed when the orchestra conductor paid her a sincere ___ on her crisp violin tone.',
        memoryTip:
          'Contrast with "complement": compl-I-ment has an I — think "I love giving kind praise!"',
      },
      {
        id: 'sp-458',
        word: 'counsel',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'coun-sel',
        ruleTag: 'Homophone (-sel = advice)',
        trickyPart: 'sel',
        definition: 'Wise, thoughtful guidance or advice offered to help someone make an important decision.',
        contextSentence:
          'Before choosing her science fair topic, Clara sought ___ from her older sister and lab mentor.',
        memoryTip:
          'Contrast with "council" (a committee): coun-SEL ends in -SEL — think "helpful advice you SELdom forget"!',
      },
      {
        id: 'sp-459',
        word: 'council',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'coun-cil',
        ruleTag: 'Homophone (-cil = committee)',
        trickyPart: 'cil',
        definition: 'An elected group of representatives who meet regularly to plan events and vote on community rules.',
        contextSentence:
          'Our elementary student ___ voted to add two new reading benches beside the school garden.',
        memoryTip:
          'Contrast with "counsel" (advice): coun-CIL ends in -CIL, like a C-ommittee of citizens!',
      },
      {
        id: 'sp-460',
        word: 'discreet',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'french',
        syllables: 'dis-creet',
        ruleTag: 'Homophone (-creet = tactful)',
        trickyPart: 'creet',
        definition: 'Careful, tactful, and quiet in speech or action so as not to draw unwanted attention or spoil a secret.',
        contextSentence:
          'Please be ___ when hiding the surprise birthday banner so Mom does not notice before dinner.',
        memoryTip:
          'Contrast with "discrete" (separate): discr-EE-t keeps the two E\'s huddled quietly together like a secret!',
      },
    ],
  },
  {
    id: 'en-spell-w2b-homo-3',
    tier: 3,
    beeLevel: 'two-bee',
    title: 'Homophone Twins 3',
    subtitle: 'Beat tricky pairs: aisle/isle, coarse/course & patients',
    badge: 'Homophone Trap',
    emblemCollectibleId: 'twnm-mango-penguin',
    items: [
      {
        id: 'sp-461',
        word: 'aisle',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'aisle',
        ruleTag: 'Homophone (silent s — walkway)',
        trickyPart: 'ais',
        definition: 'A narrow walking passage between rows of seats in an airplane, theater, or grocery store.',
        contextSentence:
          'Maya wheeled the shopping cart down the snack ___ to look for roasted seaweed.',
        memoryTip:
          'Contrast with "isle" (island): A-isle begins with A like "Airplane walkway" and hides a silent S!',
      },
      {
        id: 'sp-462',
        word: 'isle',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'isle',
        ruleTag: 'Homophone (silent s — small island)',
        trickyPart: 'isl',
        definition: 'A small island or tiny rocky landmass surrounded on every side by open water.',
        contextSentence:
          'Our wooden boat glided around a misty emerald ___ dotted with wild sea lilies.',
        memoryTip:
          'Contrast with "aisle" (walkway): I-sle shares the exact first three letters of I-sland!',
      },
      {
        id: 'sp-463',
        word: 'coarse',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'french',
        syllables: 'coarse',
        ruleTag: 'Homophone (-oar- = rough texture)',
        trickyPart: 'oar',
        definition: 'Rough, grainy, or scratchy to the touch rather than smooth or finely ground.',
        contextSentence:
          'The baker sprinkled crunchy ___ sea salt across the warm pretzel twists before baking.',
        memoryTip:
          'Contrast with "course" (path/class): c-OA-rse has an A like "s-A-ndpaper"—rough and gritty!',
      },
      {
        id: 'sp-464',
        word: 'course',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'course',
        ruleTag: 'Homophone (-our- = path or class)',
        trickyPart: 'our',
        definition: 'A planned route, racing track, series of school lessons, or one dish served during a meal.',
        contextSentence:
          'Our robotics team mapped out a winding obstacle ___ across the gymnasium floor.',
        memoryTip:
          'Contrast with "coarse" (rough): c-OU-rse has "our" inside—think "OUR study class and racing route"!',
      },
      {
        id: 'sp-465',
        word: 'patients',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'pa-tients',
        ruleTag: 'Homophone (-ts = people receiving care)',
        trickyPart: 'tients',
        definition: 'People receiving medical treatment, checkups, or care from a doctor, nurse, or dentist.',
        contextSentence:
          'Dr. Lin greeted two smiling ___ in the pediatric clinic waiting room this morning.',
        memoryTip:
          'Contrast with "patience" (calm waiting): patien-TS ends in -TS for "Treated Selves" (plural people)!',
      },
    ],
  },
  {
    id: 'en-spell-w2b-homo-4',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Homophone Twins 4',
    subtitle: 'Master altar/alter, cereal/serial & waste/waist',
    badge: 'Homophone Trap',
    emblemCollectibleId: 'twwl-tung-owl',
    items: [
      {
        id: 'sp-466',
        word: 'altar',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'al-tar',
        ruleTag: 'Homophone (-ar = ceremonial table)',
        trickyPart: 'tar',
        definition: 'A raised table or shrine platform used for offerings, flowers, or sacred ceremonies.',
        contextSentence:
          'At the historic temple, visitors arranged fresh white orchids beside the carved wooden ___.',
        memoryTip:
          'Contrast with "alter" (change): alt-A-r has an A like "Arrangement of flowers" on a shrine table!',
      },
      {
        id: 'sp-467',
        word: 'alter',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'al-ter',
        ruleTag: 'Homophone (-er = change or adjust)',
        trickyPart: 'ter',
        definition: 'To change, modify, or adjust part of a plan, garment, or design without replacing all of it.',
        contextSentence:
          'Because rain was forecast, we had to ___ our picnic schedule and move indoors.',
        memoryTip:
          'Contrast with "altar" (table): alt-E-r has an E like "Edit" or "changE"!',
      },
      {
        id: 'sp-468',
        word: 'cereal',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ce-re-al',
        ruleTag: 'Homophone (c- = breakfast grain)',
        trickyPart: 'ce',
        definition: 'A breakfast food made from toasted grains such as oats, wheat, corn, or rice.',
        contextSentence:
          'Leo poured cold almond milk over his bowl of crunchy honey oat ___ before school.',
        memoryTip:
          'Contrast with "serial" (in sequence): C-ereal starts with C for "Crunchy Corn" breakfast!',
      },
      {
        id: 'sp-469',
        word: 'serial',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'se-ri-al',
        ruleTag: 'Homophone (s- = in a series)',
        trickyPart: 'se',
        definition: 'Happening in a numbered sequence or published one connected episode after another.',
        contextSentence:
          'Every library tablet carries a unique ___ number sticker on the back cover for tracking.',
        memoryTip:
          'Contrast with "cereal" (grain): S-erial starts with S for "Series" and "Sequence"!',
      },
      {
        id: 'sp-470',
        word: 'waste',
        partOfSpeech: 'verb',
        languageOfOrigin: 'french',
        syllables: 'waste',
        ruleTag: 'Homophone (-ste = use carelessly)',
        trickyPart: 'aste',
        definition: 'To use up water, food, time, or energy carelessly without getting good value from it.',
        contextSentence:
          'Turn off the faucet while brushing your teeth so we do not ___ clean mountain water.',
        memoryTip:
          'Contrast with "waist" (belt line): wa-STE ends in -STE, never put an I inside "wasted trash"!',
      },
    ],
  },
  {
    id: 'en-spell-w2b-homo-5',
    tier: 5,
    beeLevel: 'three-bee',
    title: 'Homophone Twins 5',
    subtitle: 'Championship precision: discrete, allusion/illusion & precede/proceed',
    badge: 'Three Bee Homophones',
    emblemCollectibleId: 'deepsea-abyss-whale',
    items: [
      {
        id: 'sp-471',
        word: 'discrete',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'dis-crete',
        ruleTag: 'Homophone (-e-t-e = separated)',
        trickyPart: 'ete',
        definition: 'Clearly separate, individual, and distinct rather than blended together continuously.',
        contextSentence:
          'The mosaic artist sorted tiny glass tiles into twelve ___ color trays before beginning.',
        memoryTip:
          'Contrast with "discreet" (tactful): discr-E-t-E literally separates its two E\'s with a T!',
      },
      {
        id: 'sp-472',
        word: 'allusion',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'al-lu-sion',
        ruleTag: 'Homophone (al- = literary reference)',
        trickyPart: 'allu',
        definition: 'An indirect literary reference to a famous story, myth, historical event, or classic artwork.',
        contextSentence:
          'Calling the midfielder’s injured ankle his Achilles heel was a clever mythic ___.',
        memoryTip:
          'Contrast with "illusion" (visual trick): A-llusion starts with A like "Author’s literary reference"!',
      },
      {
        id: 'sp-473',
        word: 'illusion',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'il-lu-sion',
        ruleTag: 'Homophone (il- = optical trick)',
        trickyPart: 'illu',
        definition: 'A deceptive appearance or optical trick that makes your eyes see something not really there.',
        contextSentence:
          'The museum’s tilted mirror hallway created the optical ___ of floating in midair.',
        memoryTip:
          'Contrast with "allusion" (reference): I-llusion starts with I like "Image that tricks your Eye"!',
      },
      {
        id: 'sp-474',
        word: 'precede',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'pre-cede',
        ruleTag: 'Homophone (pre- = come before)',
        trickyPart: 'pre',
        definition: 'To come earlier in time, order, or sequence right before something else.',
        contextSentence:
          'A sudden flash of lightning always seems to ___ the booming roll of summer thunder.',
        memoryTip:
          'Contrast with "proceed" (move forward): PRE-cede starts with PRE- ("before", like preview)!',
      },
      {
        id: 'sp-475',
        word: 'proceed',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'pro-ceed',
        ruleTag: 'Homophone (pro- + -ceed = go forward)',
        trickyPart: 'ceed',
        definition: 'To move forward, continue ahead, or carry on with the next planned step.',
        contextSentence:
          'Once every lab team puts on safety goggles, we may ___ to step two of the experiment.',
        memoryTip:
          'Contrast with "precede" (come before): PRO-ceed has PRO- ("forward") and double E like "spEEd ahead"!',
      },
    ],
  },
];
