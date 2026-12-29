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
];
