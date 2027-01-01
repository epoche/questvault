export type SpellingOriginId =
  | 'old-english'
  | 'latin'
  | 'greek'
  | 'french'
  | 'german'
  | 'italian'
  | 'spanish'
  | 'japanese'
  | 'arabic'
  | 'sanskrit';

export type SpellingPartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'preposition'
  | 'conjunction'
  | 'interjection';

export type SpellingBeeLevel = 'one-bee' | 'two-bee' | 'three-bee';

export interface SpellingOriginGuide {
  id: SpellingOriginId;
  label: string;
  zhLabel: string;
  emoji: string;
  accentHex: string;
  bgHex: string;
  signatureClues: readonly string[];
  decodingTip: string;
  exampleWords: readonly string[];
}

export interface SpellingBeeLevelMeta {
  id: SpellingBeeLevel;
  label: string;
  bees: string;
  gradeTag: string;
  zhTag: string;
  accentHex: string;
  bgHex: string;
}

export const ALL_SPELLING_ORIGIN_IDS: readonly SpellingOriginId[] = [
  'old-english',
  'latin',
  'greek',
  'french',
  'german',
  'italian',
  'spanish',
  'japanese',
  'arabic',
  'sanskrit',
] as const;

export const ALL_SPELLING_POS: readonly SpellingPartOfSpeech[] = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'conjunction',
  'interjection',
] as const;

export const ALL_BEE_LEVELS: readonly SpellingBeeLevel[] = [
  'one-bee',
  'two-bee',
  'three-bee',
] as const;

export const BEE_LEVEL_META: Record<SpellingBeeLevel, SpellingBeeLevelMeta> = {
  'one-bee': {
    id: 'one-bee',
    label: 'One Bee',
    bees: '🐝',
    gradeTag: 'Grades 2–3',
    zhTag: '小二～小三入門',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
  },
  'two-bee': {
    id: 'two-bee',
    label: 'Two Bee',
    bees: '🐝🐝',
    gradeTag: 'Grades 4–5',
    zhTag: '小四～小五校賽主力',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
  },
  'three-bee': {
    id: 'three-bee',
    label: 'Three Bee',
    bees: '🐝🐝🐝',
    gradeTag: 'Grade 6 / Finals',
    zhTag: '小六冠軍字源挑戰',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
  },
};

export const PART_OF_SPEECH_LABELS: Record<SpellingPartOfSpeech, { label: string; zhLabel: string }> = {
  noun: { label: 'Noun', zhLabel: '名詞' },
  verb: { label: 'Verb', zhLabel: '動詞' },
  adjective: { label: 'Adjective', zhLabel: '形容詞' },
  adverb: { label: 'Adverb', zhLabel: '副詞' },
  preposition: { label: 'Preposition', zhLabel: '介系詞' },
  conjunction: { label: 'Conjunction', zhLabel: '連接詞' },
  interjection: { label: 'Interjection', zhLabel: '感嘆詞' },
};

/**
 * 10 Major Scripps Spelling Bee Language-of-Origin Decoding Cheat-Sheet Cards.
 * Original kid-friendly patterns for teaching how champion spellers decode unseen words.
 */
export const SPELLING_ORIGIN_GUIDES: Record<SpellingOriginId, SpellingOriginGuide> = {
  'old-english': {
    id: 'old-english',
    label: 'Old English',
    zhLabel: '古英語源',
    emoji: '🛡️',
    accentHex: '#047857',
    bgHex: '#ECFDF5',
    signatureClues: [
      'Silent letters from ancient speech: kn-, wr-, -mb, -igh, -ough',
      'Short vowels protected by -ck, -tch, and -dge endings',
      'Everyday nature, body, sky, seasons, and home compound words',
    ],
    decodingTip:
      'Old English words love silent-letter teams like kn-, wr-, and -ough—trust classic phonics families!',
    exampleWords: ['knight', 'bridge', 'thought', 'neighbor'],
  },
  latin: {
    id: 'latin',
    label: 'Latin',
    zhLabel: '拉丁語源',
    emoji: '🏛️',
    accentHex: '#1D4ED8',
    bgHex: '#EFF6FF',
    signatureClues: [
      'Prefixes double the next consonant (ad-, com-, in- → accommodate, collect, immortal)',
      'Academic endings: -tion, -sion, -ible, -able, -ance, -ence, -tious',
      'Clear root blocks you can snap together piece by piece',
    ],
    decodingTip:
      'Break Latin words into Prefix + Root + Suffix—spotting the twin consonant at the seam wins points!',
    exampleWords: ['necessary', 'incredible', 'experiment', 'calendar'],
  },
  greek: {
    id: 'greek',
    label: 'Greek',
    zhLabel: '希臘語源',
    emoji: '🦉',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    signatureClues: [
      'ph says /f/ (photograph, dolphin) and ch says /k/ (chorus, echo)',
      'y makes the short or long /i/ sound inside words (crystal, mystery)',
      'Silent p before s, n, or t (psychology, pneumonia) and rh- starts',
    ],
    decodingTip:
      'Hear /f/, /k/, or /i/ in a Greek science or music word? Think PH, CH, and middle Y right away!',
    exampleWords: ['rhythm', 'bicycle', 'chronicle', 'symphony'],
  },
  french: {
    id: 'french',
    label: 'French',
    zhLabel: '法文語源',
    emoji: '🥐',
    accentHex: '#DB2777',
    bgHex: '#FDF2F8',
    signatureClues: [
      'ch says soft /sh/ (chef, brochure) and qu says /k/ (bouquet, boutique)',
      'Stylish endings: -ique, -ette, -eau, -age, -eur, and silent final -t/-s',
      'Food, fashion, art, and polite daily words borrowed after 1066',
    ],
    decodingTip:
      'French words often hide a silent last letter or use -eau / -ique / -ette for smooth sounds!',
    exampleWords: ['restaurant', 'bouquet', 'silhouette', 'croissant'],
  },
  german: {
    id: 'german',
    label: 'German',
    zhLabel: '德文語源',
    emoji: '🥨',
    accentHex: '#B45309',
    bgHex: '#FFFBEB',
    signatureClues: [
      'ei says long /i/ (edelweiss, poltergeist) while ie says long /e/',
      'Crisp consonant clusters: sch-, kn-, tz, -zel, and -berg',
      'Descriptive compound words built by gluing two nouns together',
    ],
    decodingTip:
      'In German loanwords, watch for crisp Z/TZ sounds and remember "ei" usually says long /i/!',
    exampleWords: ['pretzel', 'kindergarten', 'wanderlust', 'zeitgeist'],
  },
  italian: {
    id: 'italian',
    label: 'Italian',
    zhLabel: '義大利語源',
    emoji: '🎻',
    accentHex: '#DC2626',
    bgHex: '#FEF2F2',
    signatureClues: [
      'Twin consonants inside musical & food words (cc, zz, ll, tt, pp)',
      'Ending vowels -o, -a, -i, -e are almost always pronounced clearly',
      'c before i/e says /ch/ (cello, concerto); cc before i/e says /tch/ (cappuccino)',
    ],
    decodingTip:
      'Italian words sing with clear ending vowels—listen closely for doubled consonants in music and food!',
    exampleWords: ['confetti', 'staccato', 'broccoli', 'crescendo'],
  },
  spanish: {
    id: 'spanish',
    label: 'Spanish',
    zhLabel: '西班牙語源',
    emoji: '🌵',
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
    signatureClues: [
      'Double L (ll) makes a /y/ sound (tortilla, quesadilla)',
      'j says /h/ (jalapeno) and qu says /k/ before e or i (mosquito)',
      'Clear five-vowel sounds ending often in -o, -a, -ado, or -ita',
    ],
    decodingTip:
      'Spanish words spell almost every vowel cleanly—watch for double L saying /y/ and qu saying /k/!',
    exampleWords: ['canyon', 'mosquito', 'armadillo', 'chihuahua'],
  },
  japanese: {
    id: 'japanese',
    label: 'Japanese',
    zhLabel: '日文語源',
    emoji: '⛩️',
    accentHex: '#0D9488',
    bgHex: '#F0FDFA',
    signatureClues: [
      'Clean vowel beats (o-ri-ga-mi, tsu-na-mi, ka-ra-o-ke)',
      'Hard K instead of C, and pure vowels: a (/ah/), i (/ee/), u (/oo/), e (/eh/), o (/oh/)',
      'Arts, nature, martial arts, and culinary words with ts- or -ki endings',
    ],
    decodingTip:
      'Japanese loanwords snap into crisp beats—sound out each pure vowel and reach for K, not C!',
    exampleWords: ['origami', 'tsunami', 'ikebana', 'teriyaki'],
  },
  arabic: {
    id: 'arabic',
    label: 'Arabic',
    zhLabel: '阿拉伯語源',
    emoji: '🌙',
    accentHex: '#0369A1',
    bgHex: '#F0F9FF',
    signatureClues: [
      'Many math, star, and spice words start with al- (meaning "the": algebra, algorithm)',
      'Distinctive Q, Z, and double-F patterns (coffee, saffron, azimuth)',
      'Classic trade words spanning astronomy, chemistry, and fabrics',
    ],
    decodingTip:
      'Spot the famous "al-" prefix or desert/star/spice themes—Arabic loanwords keep crisp consonants!',
    exampleWords: ['giraffe', 'algebra', 'saffron', 'zenith'],
  },
  sanskrit: {
    id: 'sanskrit',
    label: 'Sanskrit & Hindi',
    zhLabel: '梵文與印地語源',
    emoji: '🪷',
    accentHex: '#9333EA',
    bgHex: '#FAF5FF',
    signatureClues: [
      'Often features -oo, -a, -ow, or soft -j sounds (shampoo, bungalow, maharaja, nirvana)',
      'Nature, shelter, spice, and mindfulness words borrowed via South Asian trade',
      'Watch for smooth ending vowels like -a, -ah, -oo, or -ow',
    ],
    decodingTip:
      'Listen for smooth ending vowels (-a, -oo, -i) and rich nature or heritage words from South Asia!',
    exampleWords: ['bungalow', 'shampoo', 'juggernaut', 'nirvana'],
  },
};
