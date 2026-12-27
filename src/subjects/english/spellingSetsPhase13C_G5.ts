import type { SpellingSet } from './spellingTypes';

/**
 * Phase 13C Grade 5 Scripps-Style Spelling Bee Expansion
 * 16 curated Two-Bee (Tier 4) sets · 80 words (sp-271 .. sp-350)
 * Covers Grade 5 Bee elimination killers, double consonants, silent letters,
 * academic suffixes (-ance/-ence, -able/-ible, -tion/-sion/-tial),
 * cross-curricular science, space, civics, history, literature, music, math,
 * character vocabulary, and Two-Bee championship finals.
 */
export const SPELLING_SETS_PHASE13C_G5: SpellingSet[] = [
  // ═══════════ SET 1: BEE ELIMINATION KILLERS I ═══════════
  {
    id: 'en-spell-p13c-g5-01',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Bee Elimination Killers I',
    subtitle: 'Conquer the five most-missed Spelling Bee trap words',
    badge: 'Bee Traps I',
    emblemCollectibleId: 'critter-chroma-dragon',
    items: [
      {
        id: 'sp-271',
        word: 'definitely',
        partOfSpeech: 'adverb',
        languageOfOrigin: 'latin',
        syllables: 'def-i-nite-ly',
        ruleTag: 'Finite inside (-inite-)',
        trickyPart: 'inite',
        definition: 'Without any doubt at all; certainly and for sure.',
        contextSentence:
          'We are ___ bringing extra binoculars so everyone can spot bald eagles along the river.',
        memoryTip:
          'Spot the word "FINITE" inside de-FINITE-ly—there is never an A anywhere in this word!',
      },
      {
        id: 'sp-272',
        word: 'occurrence',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'oc-cur-rence',
        ruleTag: 'Double c & r + -ence',
        trickyPart: 'ccurr',
        definition: 'An event, incident, or happening that takes place at a certain time.',
        contextSentence:
          'Seeing a bright green shooting star over the lake was a rare ___ that our campers never forgot.',
        memoryTip:
          'Keep twin C\'s and twin R\'s in o-CC-u-RR-ence, and finish strong with -ENCE!',
      },
      {
        id: 'sp-273',
        word: 'accommodation',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ac-com-mo-da-tion',
        ruleTag: 'Double c & double m',
        trickyPart: 'ccomm',
        definition: 'A helpful adjustment or a comfortable room provided for travelers or guests.',
        contextSentence:
          'The friendly inn offered a cozy attic ___ with bunk beds for all four hikers.',
        memoryTip:
          'This roomy word fits TWO C\'s and TWO M\'s side by side: a-CC-o-MM-odation!',
      },
      {
        id: 'sp-274',
        word: 'embarrass',
        partOfSpeech: 'verb',
        languageOfOrigin: 'french',
        syllables: 'em-bar-rass',
        ruleTag: 'Double r & double s',
        trickyPart: 'rrass',
        definition:
          'To make someone feel shy, awkward, or suddenly self-conscious in front of others.',
        contextSentence:
          'My older brother promised he would not ___ me by dancing loudly outside my classroom door.',
        memoryTip:
          'Think "Really Red And Super Shy"—that reminds you of TWO R\'s and TWO S\'s in emba-RR-a-SS!',
      },
      {
        id: 'sp-275',
        word: 'recommend',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'rec-om-mend',
        ruleTag: 'One c, double m',
        trickyPart: 'comm',
        definition:
          'To praise or suggest a book, place, or idea as an excellent choice for someone else.',
        contextSentence:
          'Which mystery novel from the school library would you ___ for a long rainy weekend?',
        memoryTip:
          'Snap RE + COMMEND together: just ONE C, then TWO M\'s in re-COMM-end!',
      },
    ],
  },

  // ═══════════ SET 2: BEE ELIMINATION KILLERS II ═══════════
  {
    id: 'en-spell-p13c-g5-02',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Bee Elimination Killers II',
    subtitle: 'Master tricky vowel patterns that stump semifinalists',
    badge: 'Bee Traps II',
    emblemCollectibleId: 'critter-sun-phoenix',
    items: [
      {
        id: 'sp-276',
        word: 'privilege',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'priv-i-lege',
        ruleTag: 'No d in -lege',
        trickyPart: 'ilege',
        definition:
          'A special right, honor, or advantage granted only to certain people or earned through trust.',
        contextSentence:
          'Helping feed the classroom bearded dragon is a special ___ earned by finishing chores on time.',
        memoryTip:
          'There is NO letter D in priv-I-LEGE—think two I\'s first, then two E\'s: prIvIlEgE!',
      },
      {
        id: 'sp-277',
        word: 'guarantee',
        partOfSpeech: 'verb',
        languageOfOrigin: 'french',
        syllables: 'guar-an-tee',
        ruleTag: 'Silent u in gua-',
        trickyPart: 'gua',
        definition:
          'To make a firm promise that something is true, high quality, or certain to happen.',
        contextSentence:
          'The bike mechanics ___ that their new titanium chain will not rust in coastal rain.',
        memoryTip:
          'Start with silent-U "GUAR" just like "guard," then add -AN-TEE: GUA-ran-tee!',
      },
      {
        id: 'sp-278',
        word: 'maintenance',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'main-te-nance',
        ruleTag: 'Middle -ten- (not -tain-)',
        trickyPart: 'tenance',
        definition:
          'The regular care, cleaning, and repair work needed to keep buildings or machines running smoothly.',
        contextSentence:
          'The neighborhood pool closed on Monday morning for routine filter ___ and water testing.',
        memoryTip:
          'Even though it comes from "maintain," the middle switches to TEN: main-TEN-ance!',
      },
      {
        id: 'sp-279',
        word: 'independent',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'in-de-pen-dent',
        ruleTag: 'All e\'s (-de-pen-dent)',
        trickyPart: 'dent',
        definition:
          'Able to think, act, or manage tasks on your own without relying on others.',
        contextSentence:
          'Our teacher gave us twenty minutes of quiet ___ reading time after lunch.',
        memoryTip:
          'Every vowel after the opening I is an E—no A\'s at all in in-dE-pEn-dEnt!',
      },
      {
        id: 'sp-280',
        word: 'perseverance',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'per-se-ver-ance',
        ruleTag: '-sever- + -ance',
        trickyPart: 'verance',
        definition:
          'Steady effort and refusal to give up even when a goal feels tough or takes many tries.',
        contextSentence:
          'Learning to play that fast violin solo took months of daily practice and quiet ___.',
        memoryTip:
          'Break it into PER + SEVER + ANCE—three E\'s first, then finish with -ANCE!',
      },
    ],
  },

  // ═══════════ SET 3: DOUBLE CONSONANTS III ═══════════
  {
    id: 'en-spell-p13c-g5-03',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Double Consonants III',
    subtitle: 'Spot single vs. twin consonant pairs in Grade 5 words',
    badge: 'Twin Consonants',
    emblemCollectibleId: 'sweet-boba-bear',
    items: [
      {
        id: 'sp-281',
        word: 'exaggerate',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'ex-ag-ger-ate',
        ruleTag: 'Double g, single r',
        trickyPart: 'gger',
        definition:
          'To stretch the truth by describing something as much bigger, better, or worse than it really is.',
        contextSentence:
          'Grandpa loves to ___ the size of the trout he caught whenever we tell campfire stories.',
        memoryTip:
          'You stretch a tale with TWO G\'s but only ONE R in exa-GG-erate!',
      },
      {
        id: 'sp-282',
        word: 'committee',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'com-mit-tee',
        ruleTag: 'Double m, t, and e',
        trickyPart: 'mmittee',
        definition:
          'A small organized group of people chosen to plan events, study a topic, or make decisions.',
        contextSentence:
          'The fifth-grade yearbook ___ met after school to pick the cover illustration.',
        memoryTip:
          'One of English\'s triple-double champs: TWO M\'s, TWO T\'s, and TWO E\'s in co-MM-i-TT-EE!',
      },
      {
        id: 'sp-283',
        word: 'millennium',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'mil-len-ni-um',
        ruleTag: 'Double l & double n',
        trickyPart: 'llenn',
        definition: 'A long span of time lasting exactly one thousand years.',
        contextSentence:
          'Archaeologists discovered bronze coins that had rested beneath the harbor mud for more than a ___.',
        memoryTip:
          'From Latin "mille" (thousand) + "annus" (year)—keep BOTH twins: TWO L\'s and TWO N\'s in mi-LL-e-NN-ium!',
      },
      {
        id: 'sp-284',
        word: 'possess',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'pos-sess',
        ruleTag: 'Two pairs of double s',
        trickyPart: 'ssess',
        definition: 'To own, hold, or have a special skill, object, or quality.',
        contextSentence:
          'Few young musicians ___ the patience to practice scales for two hours every morning.',
        memoryTip:
          'Count FOUR S\'s in two neat twins: po-SS-e-SS!',
      },
      {
        id: 'sp-285',
        word: 'interrupt',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'in-ter-rupt',
        ruleTag: 'Double r (inter + rupt)',
        trickyPart: 'rr',
        definition:
          'To break into someone else\'s speech or activity before they have finished.',
        contextSentence:
          'Please raise your hand quietly instead of shouting out to ___ the guest speaker.',
        memoryTip:
          'Glue Latin INTER ("between") + RUPT ("break")—the two R\'s bump right together in inte-RR-upt!',
      },
    ],
  },

  // ═══════════ SET 4: SILENT LETTERS IV ═══════════
  {
    id: 'en-spell-p13c-g5-04',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Silent Letters IV',
    subtitle: 'Uncover sneaky silent P, B, G, L, and N letters',
    badge: 'Silent P / B / G / N',
    emblemCollectibleId: 'critter-crystal-fox',
    items: [
      {
        id: 'sp-286',
        word: 'receipt',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 're-ceipt',
        ruleTag: 'ei after c + silent p',
        trickyPart: 'ceipt',
        definition:
          'A printed or digital slip showing what you bought and how much you paid.',
        contextSentence:
          'Keep your paper ___ in your backpack in case the new soccer cleats are the wrong size.',
        memoryTip:
          'Remember "E before I after C" AND tuck a silent P before the T: re-CEIPT!',
      },
      {
        id: 'sp-287',
        word: 'subtle',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'sub-tle',
        ruleTag: 'Silent b before t',
        trickyPart: 'bt',
        definition:
          'So delicate, quiet, or faint that it is easy to miss unless you pay close attention.',
        contextSentence:
          'The watercolor artist added a ___ hint of lavender along the edges of the winter clouds.',
        memoryTip:
          'The B in su-BT-le is so quiet you barely notice it—silent B before T, just like "doubt"!',
      },
      {
        id: 'sp-288',
        word: 'campaign',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'cam-paign',
        ruleTag: 'Silent g in -aign',
        trickyPart: 'paign',
        definition:
          'An organized series of posters, speeches, or actions aimed at reaching a goal or winning an election.',
        contextSentence:
          'Maya launched a cheerful recycling ___ with hand-painted signs near every cafeteria bin.',
        memoryTip:
          'See CAMP + AIGN! The G in cam-PAIGN stays completely silent right before the N.',
      },
      {
        id: 'sp-289',
        word: 'colonel',
        partOfSpeech: 'noun',
        languageOfOrigin: 'italian',
        syllables: 'col-o-nel',
        ruleTag: 'Spelled l-o, said /r/',
        trickyPart: 'olo',
        definition:
          'A senior military officer who commands a large unit, ranking just below a general.',
        contextSentence:
          'The retired Air Force ___ visited our Veterans Day assembly and shared stories about flight navigation.',
        memoryTip:
          'Sounds exactly like "kernel," but there is NO letter R! Spell it from Italian "column": COLO-nel!',
      },
      {
        id: 'sp-290',
        word: 'condemn',
        partOfSpeech: 'verb',
        languageOfOrigin: 'latin',
        syllables: 'con-demn',
        ruleTag: 'Silent final n in -mn',
        trickyPart: 'mn',
        definition:
          'To speak out strongly against something as wrong, unfair, or unsafe.',
        contextSentence:
          'Town council members voted to ___ the unsafe wooden footbridge until engineers could rebuild it.',
        memoryTip:
          'Keep the silent N at the end of conde-MN—you hear that N wake right up in "condemnation"!',
      },
    ],
  },

  // ═══════════ SET 5: -ANCE & -ENCE MASTERY ═══════════
  {
    id: 'en-spell-p13c-g5-05',
    tier: 4,
    beeLevel: 'two-bee',
    title: '-ance & -ence Mastery',
    subtitle: 'Sort tricky noun endings in Grade 5 writing',
    badge: '-ance / -ence',
    emblemCollectibleId: 'sweet-golden-croissant',
    items: [
      {
        id: 'sp-291',
        word: 'appearance',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'ap-pear-ance',
        ruleTag: 'Double p + -ance',
        trickyPart: 'earance',
        definition:
          'The way a person, place, or object looks on the outside, or the act of showing up.',
        contextSentence:
          'The chameleon changed its bright green ___ to sandy brown within seconds on the branch.',
        memoryTip:
          'Spot the fruit "PEAR" inside ap-PEAR-ance, then add -ANCE at the end!',
      },
      {
        id: 'sp-292',
        word: 'performance',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'per-for-mance',
        ruleTag: 'perform + -ance',
        trickyPart: 'mance',
        definition:
          'A live show of music, dance, or acting presented in front of an audience.',
        contextSentence:
          'Our fifth-grade choir practiced for six weeks before Friday night\'s winter ___.',
        memoryTip:
          'Take the full verb PERFORM and attach -ANCE: perform-ANCE (think "dance" on stage)!',
      },
      {
        id: 'sp-293',
        word: 'attendance',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'at-ten-dance',
        ruleTag: 'Double t + -ance',
        trickyPart: 'dance',
        definition:
          'Being present at school or an event, or the total number of people who show up.',
        contextSentence:
          'Our homeroom earned a pizza celebration for having the best monthly ___ in the school.',
        memoryTip:
          'Two T\'s at the start and "DANCE" at the end: a-TT-en-DANCE!',
      },
      {
        id: 'sp-294',
        word: 'convenience',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'con-ve-nience',
        ruleTag: '-ie- + -ence',
        trickyPart: 'nience',
        definition:
          'Something that saves time, reduces effort, or makes daily life easier and more comfortable.',
        contextSentence:
          'Having a public library branch just two blocks from home is a wonderful ___.',
        memoryTip:
          'Break it into CON-VE-NIENCE—keep I before E in -NIENCE, just like "audience"!',
      },
      {
        id: 'sp-295',
        word: 'intelligence',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'in-tel-li-gence',
        ruleTag: 'Double l + -igence',
        trickyPart: 'lligence',
        definition:
          'The sharp mental ability to learn, solve tricky problems, and understand new ideas.',
        contextSentence:
          'Marine biologists were amazed by the octopus\'s clever ___ when it unscrewed the jar lid.',
        memoryTip:
          'Two L\'s after TE, then -IGENCE: in-te-LL-igence (soft G before E)!',
      },
    ],
  },

  // ═══════════ SET 6: -ABLE & -IBLE MASTERY ═══════════
  {
    id: 'en-spell-p13c-g5-06',
    tier: 4,
    beeLevel: 'two-bee',
    title: '-able & -ible Mastery',
    subtitle: 'Pick -able or -ible like a spelling bee pro',
    badge: '-able / -ible',
    emblemCollectibleId: 'sweet-mint-gelato',
    items: [
      {
        id: 'sp-296',
        word: 'acceptable',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'ac-cept-a-ble',
        ruleTag: 'Double c + -able',
        trickyPart: 'ccepta',
        definition:
          'Good enough to meet the rules or standards; satisfactory and allowed.',
        contextSentence:
          'Both neat cursive and clear print are ___ styles for our fifth-grade essay contest.',
        memoryTip:
          'Keep the full base word ACCEPT (two C\'s!) and add -ABLE: a-CC-ept-ABLE!',
      },
      {
        id: 'sp-297',
        word: 'remarkable',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'french',
        syllables: 're-mark-a-ble',
        ruleTag: 'remark + -able',
        trickyPart: 'kable',
        definition:
          'So unusual, impressive, or extraordinary that it immediately draws attention and praise.',
        contextSentence:
          'Building a working solar oven out of a cardboard pizza box was a ___ science achievement.',
        memoryTip:
          'Because REMARK is a complete word on its own, attach -ABLE right to it: remark-ABLE!',
      },
      {
        id: 'sp-298',
        word: 'accessible',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'ac-ces-si-ble',
        ruleTag: 'Double c & s + -ible',
        trickyPart: 'ccessi',
        definition: 'Easy to reach, enter, understand, or use by everyone.',
        contextSentence:
          'The new park playground includes wide ramps so every climbing platform is ___ to wheelchairs.',
        memoryTip:
          'Start with ACCESS (two C\'s and two S\'s!), then add -IBLE: a-CC-e-SS-ible!',
      },
      {
        id: 'sp-299',
        word: 'compatible',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'com-pat-i-ble',
        ruleTag: 'Latin root + -ible',
        trickyPart: 'tible',
        definition:
          'Able to work together smoothly or exist side by side without clashing.',
        contextSentence:
          'Before buying a new charging cable, check whether its plug is ___ with your tablet.',
        memoryTip:
          'Notice "compat" is not a stand-alone English word—Latin roots like that usually take -IBLE: com-pat-IBLE!',
      },
      {
        id: 'sp-300',
        word: 'irresistible',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'ir-re-sist-i-ble',
        ruleTag: 'Double r + -ible',
        trickyPart: 'rresisti',
        definition:
          'So tempting, charming, or powerful that it feels impossible to turn down or hold back.',
        contextSentence:
          'The warm cinnamon smell drifting from the corner bakery was completely ___ on a chilly morning.',
        memoryTip:
          'Snap IR + RESIST + IBLE together—two R\'s at the front and -IBLE at the end!',
      },
    ],
  },

  // ═══════════ SET 7: -TION, -SION & -TIAL ═══════════
  {
    id: 'en-spell-p13c-g5-07',
    tier: 4,
    beeLevel: 'two-bee',
    title: '-tion, -sion & -tial',
    subtitle: 'Decode /shun/, /zhun/, and /shul/ endings with ease',
    badge: '-tion / -sion / -tial',
    emblemCollectibleId: 'ocean-dolphin-scout',
    items: [
      {
        id: 'sp-301',
        word: 'expedition',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ex-pe-di-tion',
        ruleTag: '-pedi- + -tion',
        trickyPart: 'dition',
        definition:
          'A carefully planned journey taken by a group for exploration, research, or discovery.',
        contextSentence:
          'The polar research team packed insulated tents for their three-week ___ across the ice shelf.',
        memoryTip:
          'Spot Latin "PED" (foot) inside ex-PED-ition—four crisp beats ending in -TION!',
      },
      {
        id: 'sp-302',
        word: 'permission',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'per-mis-sion',
        ruleTag: 'Double s in -mission',
        trickyPart: 'ssion',
        definition:
          'Official approval or consent allowing someone to do something or go somewhere.',
        contextSentence:
          'Every student needs written ___ from a parent or guardian before boarding the museum bus.',
        memoryTip:
          'Verbs ending in -MIT (like "permit") switch to double-S -MISSION: per-MISSION!',
      },
      {
        id: 'sp-303',
        word: 'persuasion',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'per-sua-sion',
        ruleTag: '-sua- + -sion (/zhun/)',
        trickyPart: 'suasion',
        definition:
          'The skill or act of convincing someone to agree with an idea through strong reasons.',
        contextSentence:
          'With polite logic and gentle ___, Chloe convinced her family to adopt a shelter puppy.',
        memoryTip:
          'Hear the smooth /zhun/ ending? Spell it with -SION and keep U-A in per-SUA-sion!',
      },
      {
        id: 'sp-304',
        word: 'essential',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'es-sen-tial',
        ruleTag: 'Double s + -tial',
        trickyPart: 'ssential',
        definition:
          'Completely necessary and so important that something cannot work well without it.',
        contextSentence:
          'Clean drinking water and sturdy hiking boots are ___ supplies for every desert trail.',
        memoryTip:
          'Start with double S in e-SS-en-, then finish the /shul/ sound with -TIAL: e-SS-en-TIAL!',
      },
      {
        id: 'sp-305',
        word: 'confidential',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'con-fi-den-tial',
        ruleTag: '-den- + -tial',
        trickyPart: 'tial',
        definition:
          'Private and trusted to be kept secret among only a small number of people.',
        contextSentence:
          'The spelling bee judges locked the ___ word list inside a sealed envelope until Saturday.',
        memoryTip:
          'Link it to "confi-DENCE"—swap -ce for -TIAL to spell confi-DEN-TIAL!',
      },
    ],
  },

  // ═══════════ SET 8: LIFE & MATTER SCIENCE ═══════════
  {
    id: 'en-spell-p13c-g5-08',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Life & Matter Science',
    subtitle: 'Spell Grade 5 science words from Greek & Latin roots',
    badge: 'Life & Matter',
    emblemCollectibleId: 'critter-otter-mage',
    items: [
      {
        id: 'sp-306',
        word: 'atmosphere',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'at-mo-sphere',
        ruleTag: 'Greek ph in -sphere',
        trickyPart: 'sphere',
        definition:
          'The protective blanket of gases that surrounds Earth or another planet.',
        contextSentence:
          'Meteors streak brightly as they heat up while plunging into Earth\'s upper ___.',
        memoryTip:
          'Join Greek ATMO ("vapor") + SPHERE ("ball")—use Greek PH for the /f/ sound in atmo-SPH-ere!',
      },
      {
        id: 'sp-307',
        word: 'ecosystem',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'e-co-sys-tem',
        ruleTag: 'Greek y in -system',
        trickyPart: 'sys',
        definition:
          'A connected community of living plants, animals, and their nonliving surroundings working together.',
        contextSentence:
          'Protecting coastal wetlands helps keep the entire tide-pool ___ healthy and balanced.',
        memoryTip:
          'Snap Greek ECO ("home") + SYSTEM together—remember Greek Y inside SYStem!',
      },
      {
        id: 'sp-308',
        word: 'photosynthesis',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'pho-to-syn-the-sis',
        ruleTag: 'Greek ph + middle y',
        trickyPart: 'synth',
        definition:
          'The process by which green plants use sunlight, water, and carbon dioxide to make their own food.',
        contextSentence:
          'During science lab, we placed spinach leaves under a lamp to watch oxygen bubbles form from ___.',
        memoryTip:
          'Two Greek clues in one word: PH says /f/ in PHOTO ("light"), and Y says short /i/ in SYNthesis!',
      },
      {
        id: 'sp-309',
        word: 'molecule',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'mol-e-cule',
        ruleTag: '-e- + -cule ending',
        trickyPart: 'ecule',
        definition:
          'The smallest unit of a substance made when two or more atoms bond together.',
        contextSentence:
          'Our class built a colorful foam model showing how two hydrogen atoms and one oxygen atom form a water ___.',
        memoryTip:
          'Break it into MOLE + CULE (just one E in the middle!): mol-e-cule!',
      },
      {
        id: 'sp-310',
        word: 'hypothesis',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'hy-poth-e-sis',
        ruleTag: 'Greek y + -thesis',
        trickyPart: 'poth',
        definition:
          'A smart, testable scientific prediction made before running an experiment to check if it holds true.',
        contextSentence:
          'Before testing which soil held the most rain, each student wrote a clear ___ in their lab notebook.',
        memoryTip:
          'Greek HYPO ("under") + THESIS ("idea")—use Y in the first beat: hY-poth-e-sis!',
      },
    ],
  },

  // ═══════════ SET 9: EARTH & SPACE SCIENCE ═══════════
  {
    id: 'en-spell-p13c-g5-09',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Earth & Space Science',
    subtitle: 'Chart sky, orbit, and astronomy terms with precision',
    badge: 'Earth & Space',
    emblemCollectibleId: 'space-comet-whale',
    items: [
      {
        id: 'sp-311',
        word: 'constellation',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'con-stel-la-tion',
        ruleTag: 'Double l (stella = star)',
        trickyPart: 'stell',
        definition:
          'A recognized group of stars in the night sky that forms an imaginary pattern or picture.',
        contextSentence:
          'Looking up from the dark meadow, we easily traced the bright belt of the Orion ___.',
        memoryTip:
          'Latin STELLA means "star"—keep BOTH L\'s twinkling in con-STELL-ation!',
      },
      {
        id: 'sp-312',
        word: 'hemisphere',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'hem-i-sphere',
        ruleTag: 'Greek hemi- + -sphere',
        trickyPart: 'sphere',
        definition:
          'Exactly one half of a globe or planet, such as the northern or southern half of Earth.',
        contextSentence:
          'When summer begins in June in the Northern ___, winter is just starting in Australia.',
        memoryTip:
          'Greek HEMI ("half") + SPHERE ("ball")—remember PH for the /f/ sound in hemi-SPH-ere!',
      },
      {
        id: 'sp-313',
        word: 'observatory',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ob-ser-va-to-ry',
        ruleTag: '-va- + -tory ending',
        trickyPart: 'vatory',
        definition:
          'A domed building or science station equipped with powerful instruments for studying the sky and weather.',
        contextSentence:
          'Our astronomy club rode a shuttle up the quiet mountain ridge to tour the domed ___.',
        memoryTip:
          'Drop the E from "observe" and add -ATORY: obser-V-ATORY—five steady beats!',
      },
      {
        id: 'sp-314',
        word: 'satellite',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'sat-el-lite',
        ruleTag: 'Single t before double l',
        trickyPart: 'tell',
        definition:
          'A natural moon or human-made spacecraft that travels in a steady orbit around a planet.',
        contextSentence:
          'Weather forecasters used live cloud photos beamed down from an orbiting ___ to track the storm.',
        memoryTip:
          'Just ONE T before TWO L\'s—picture a tiny spacecraft that can "TELL" the weather: sa-TELL-ite!',
      },
      {
        id: 'sp-315',
        word: 'telescope',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'tel-e-scope',
        ruleTag: 'Greek tele- + -scope',
        trickyPart: 'tele',
        definition:
          'A long tube with curved mirrors or glass lenses that makes faraway stars and planets look much closer.',
        contextSentence:
          'Through Dad\'s backyard ___, we spotted Jupiter\'s four brightest moons lined up like tiny pearls.',
        memoryTip:
          'Glue Greek TELE ("far") + SCOPE ("look")—keep the middle E in tel-E-scope!',
      },
    ],
  },

  // ═══════════ SET 10: CIVICS & DEMOCRACY ═══════════
  {
    id: 'en-spell-p13c-g5-10',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Civics & Democracy',
    subtitle: 'Master fifth-grade U.S. government and civics terms',
    badge: 'Civics & Law',
    emblemCollectibleId: 'critter-moon-owl',
    items: [
      {
        id: 'sp-316',
        word: 'constitution',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'con-sti-tu-tion',
        ruleTag: '-sti-tu- + -tion',
        trickyPart: 'titu',
        definition:
          'The supreme written set of foundational laws and principles that explains how a nation is governed.',
        contextSentence:
          'During social studies, our class drafted a fun classroom ___ listing everyone\'s shared rights and duties.',
        memoryTip:
          'Say all four clear beats: CON-STI-TU-TION—don\'t skip the first T in -STI-TU-!',
      },
      {
        id: 'sp-317',
        word: 'democracy',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'de-moc-ra-cy',
        ruleTag: 'Greek -cracy ending',
        trickyPart: 'cracy',
        definition:
          'A system of government in which citizens share power by voting freely for their leaders and laws.',
        contextSentence:
          'In a healthy ___, every eligible citizen has a voice in choosing local and national representatives.',
        memoryTip:
          'Greek DEMO ("people") + CRACY ("rule")—end with -CY (never -sy) in demo-CRACY!',
      },
      {
        id: 'sp-318',
        word: 'amendment',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'a-mend-ment',
        ruleTag: 'Single m + keep d',
        trickyPart: 'mend',
        definition:
          'An official addition or careful change made to improve a law, rulebook, or governing document.',
        contextSentence:
          'Our student council proposed a new ___ to the club charter so fourth graders could vote too.',
        memoryTip:
          'See "MEND" (to fix) inside it—only ONE M in "a-MEND," then add -ment: a-MEND-ment!',
      },
      {
        id: 'sp-319',
        word: 'parliament',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'par-lia-ment',
        ruleTag: 'Silent i in -lia-',
        trickyPart: 'lia',
        definition:
          'The national assembly of elected lawmakers who debate issues and pass laws in countries like Britain or Canada.',
        contextSentence:
          'Visitors in London watched Big Ben chime beside the historic stone halls of ___.',
        memoryTip:
          'Watch the quiet I before A in par-LIA-ment—French "parler" means "to speak," just like "parlor"!',
      },
      {
        id: 'sp-320',
        word: 'legislation',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'leg-is-la-tion',
        ruleTag: 'Soft g + -is-la-tion',
        trickyPart: 'gisla',
        definition:
          'Official laws proposed, debated, and enacted by a nation\'s or state\'s lawmaking body.',
        contextSentence:
          'State senators passed new ___ to fund safer bike lanes and crosswalks near elementary schools.',
        memoryTip:
          'Break it into LEG + IS + LA + TION—Latin "lex/legis" means "law," and soft G says /j/ before I!',
      },
    ],
  },

  // ═══════════ SET 11: HISTORY & ARCHIVES ═══════════
  {
    id: 'en-spell-p13c-g5-11',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'History & Archives',
    subtitle: 'Unlock ancient scrolls, kingdoms, and world history words',
    badge: 'World History',
    emblemCollectibleId: 'magic-spellbook-fox',
    items: [
      {
        id: 'sp-321',
        word: 'civilization',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'civ-i-li-za-tion',
        ruleTag: 'Soft c + -i-li-za-tion',
        trickyPart: 'iliza',
        definition:
          'An advanced human society with organized cities, writing, laws, art, and shared traditions.',
        contextSentence:
          'In history museum Hall B, we saw pottery and gold jewelry from the ancient Mayan ___.',
        memoryTip:
          'Build it step by step: CIVIL + IZE -> drop E, add -ATION = civ-i-li-ZA-tion (with a Z)!',
      },
      {
        id: 'sp-322',
        word: 'chronicle',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'chron-i-cle',
        ruleTag: 'Greek ch (/k/) + -icle',
        trickyPart: 'chron',
        definition:
          'A detailed written record of historical events arranged in the exact order they happened.',
        contextSentence:
          'The town librarian showed us a leather-bound ___ describing every blizzard since 1890.',
        memoryTip:
          'Greek CHRON means "time" with CH saying /k/, finished by -ICLE just like "article"!',
      },
      {
        id: 'sp-323',
        word: 'manuscript',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'man-u-script',
        ruleTag: 'Latin manu- + script',
        trickyPart: 'manu',
        definition:
          'An original handwritten or typed book, document, or piece of music before it is printed.',
        contextSentence:
          'Behind protective glass, the museum displayed the author\'s handwritten ___ complete with margin doodles.',
        memoryTip:
          'Latin MANU ("by hand") + SCRIPT ("written")—keep the U in the middle: man-U-script!',
      },
      {
        id: 'sp-324',
        word: 'sovereign',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'sov-er-eign',
        ruleTag: 'Silent g in -reign',
        trickyPart: 'ereign',
        definition:
          'A supreme royal ruler, such as a king or queen, who holds highest authority over a realm.',
        contextSentence:
          'Centuries ago, heralds blew silver trumpets whenever the ___ entered the great stone courtyard.',
        memoryTip:
          'Spot the word "REIGN" (to rule) at the end of sov-E-REIGN—keep the silent G!',
      },
      {
        id: 'sp-325',
        word: 'treaty',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'trea-ty',
        ruleTag: 'ea says long /e/',
        trickyPart: 'ea',
        definition:
          'A formal written agreement signed between two or more nations to keep peace or share trade.',
        contextSentence:
          'Ambassadors from both neighboring countries met in Geneva to sign a historic peace ___.',
        memoryTip:
          'Just take the word "TREAT" (with EA saying long /e/) and add -Y: TREAT-y!',
      },
    ],
  },

  // ═══════════ SET 12: LITERATURE & WRITING ═══════════
  {
    id: 'en-spell-p13c-g5-12',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Literature & Writing',
    subtitle: 'Polish essential ELA craft, genre, and grammar terms',
    badge: 'ELA Craft',
    emblemCollectibleId: 'magic-crystal-owl',
    items: [
      {
        id: 'sp-326',
        word: 'metaphor',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'met-a-phor',
        ruleTag: 'Greek ph + -or',
        trickyPart: 'phor',
        definition:
          'A vivid comparison that says one thing is another without using the words "like" or "as."',
        contextSentence:
          'Writing "the snowy hillside was a sparkling silver quilt" is an imaginative ___.',
        memoryTip:
          'Greek PH says /f/ in meta-PH-or, and finish with -OR (not -er)!',
      },
      {
        id: 'sp-327',
        word: 'narrative',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'nar-ra-tive',
        ruleTag: 'Double r + -ative',
        trickyPart: 'rra',
        definition:
          'A spoken or written story that connects a sequence of events with characters and a plot.',
        contextSentence:
          'For writing workshop, Lucas drafted a suspenseful personal ___ about getting caught in a summer hailstorm.',
        memoryTip:
          'Keep TWO R\'s just like "narrator," then add -ATIVE: na-RR-ative!',
      },
      {
        id: 'sp-328',
        word: 'biography',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'bi-og-ra-phy',
        ruleTag: 'Greek bio- + -graphy',
        trickyPart: 'phy',
        definition:
          'The true written story of a real person\'s life, composed by another author.',
        contextSentence:
          'I borrowed an inspiring ___ about astronaut Mae Jemison from the nonfiction shelf.',
        memoryTip:
          'Greek BIO ("life") + GRAPHY ("writing")—use Greek PH for /f/ at the end: bio-gra-PH-y!',
      },
      {
        id: 'sp-329',
        word: 'vocabulary',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'vo-cab-u-lar-y',
        ruleTag: '-u- + -lary ending',
        trickyPart: 'bulary',
        definition:
          'All the words that a person knows and uses, or a curated list of words for a topic.',
        contextSentence:
          'Reading adventure novels every night helped expand Maya\'s descriptive ___ effortlessly.',
        memoryTip:
          'Picture a yellow "CAB" riding through vo-CAB-u-LARY—remember U in the middle and -ARY at the end!',
      },
      {
        id: 'sp-330',
        word: 'punctuation',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'punc-tu-a-tion',
        ruleTag: '-ctu- + -ation',
        trickyPart: 'ctua',
        definition:
          'Standard marks such as periods, commas, and question marks that organize sentences clearly.',
        contextSentence:
          'Double-check your spelling and ___ carefully before printing your final book report.',
        memoryTip:
          'Don\'t drop the C before T! Break it into four clean beats: pun-C-tu-a-tion!',
      },
    ],
  },

  // ═══════════ SET 13: SYMPHONY & STAGE ═══════════
  {
    id: 'en-spell-p13c-g5-13',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Symphony & Stage',
    subtitle: 'Spell concert hall, music, and theater vocabulary',
    badge: 'Music & Stage',
    emblemCollectibleId: 'sweet-berry-shortcake',
    items: [
      {
        id: 'sp-331',
        word: 'symphony',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'sym-pho-ny',
        ruleTag: 'Greek y + ph',
        trickyPart: 'ympho',
        definition:
          'A grand musical work written in several parts to be played by a full group of instruments.',
        contextSentence:
          'The youth musicians spent all autumn mastering the joyful finale of Beethoven\'s Ninth ___.',
        memoryTip:
          'Two classic Greek clues: Y says short /i/ in SYM ("together") and PH says /f/ in PHOny ("sound")!',
      },
      {
        id: 'sp-332',
        word: 'orchestra',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'or-ches-tra',
        ruleTag: 'Greek ch says /k/',
        trickyPart: 'ches',
        definition:
          'A large ensemble of string, woodwind, brass, and percussion musicians led by a conductor.',
        contextSentence:
          'Elena tuned her cello quietly as the school ___ warmed up before the spring concert.',
        memoryTip:
          'Greek CH makes a crisp /k/ sound in or-CH-estra—just like "chorus" and "echo"!',
      },
      {
        id: 'sp-333',
        word: 'auditorium',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'au-di-to-ri-um',
        ruleTag: 'Latin aud- + -orium',
        trickyPart: 'audito',
        definition:
          'A large hall with rows of seats where a crowd gathers for plays, concerts, or assemblies.',
        contextSentence:
          'Every red velvet seat in the school ___ was filled for the fifth-grade talent show.',
        memoryTip:
          'Latin AUD ("hear") starts it with AU, just like "audio"—five beats: au-di-to-ri-um!',
      },
      {
        id: 'sp-334',
        word: 'rehearsal',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 're-hears-al',
        ruleTag: 'ear says /er/ + -al',
        trickyPart: 'hears',
        definition:
          'A practice session where actors, dancers, or musicians run through a show before opening night.',
        contextSentence:
          'During Friday\'s dress ___, the stage crew practiced switching the castle backdrop in ten seconds.',
        memoryTip:
          'Find "HEARS" (or "EAR") right inside re-HEARS-al—you listen closely while practicing, and end in -AL!',
      },
      {
        id: 'sp-335',
        word: 'applause',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'ap-plause',
        ruleTag: 'Double p + au + -se',
        trickyPart: 'pplause',
        definition:
          'Enthusiastic clapping from a crowd to show praise and enjoyment after a show.',
        contextSentence:
          'Thunderous ___ echoed through the theater when the magician made the paper dove take flight.',
        memoryTip:
          'Double P at the start, then AU (like "autumn") and -SE at the end: a-PP-lAUse!',
      },
    ],
  },

  // ═══════════ SET 14: MATH & MEASUREMENT ═══════════
  {
    id: 'en-spell-p13c-g5-14',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Math & Measurement',
    subtitle: 'Spell fractions, geometry, and graphing terms accurately',
    badge: 'Grade 5 Math',
    emblemCollectibleId: 'space-saturn-cat',
    items: [
      {
        id: 'sp-336',
        word: 'equivalent',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'e-quiv-a-lent',
        ruleTag: 'quiv + -a-lent',
        trickyPart: 'quiva',
        definition:
          'Equal in amount, measure, or value even when written in a different form.',
        contextSentence:
          'Our teacher drew two fraction bars to prove that 2/4 and 4/8 are ___ fractions.',
        memoryTip:
          'Think "EQUI-" (equal) + "VALENT" (value)—keep A in the middle and -ENT at the end: e-quiv-A-lENT!',
      },
      {
        id: 'sp-337',
        word: 'denominator',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'de-nom-i-na-tor',
        ruleTag: '-nomi- + -ator',
        trickyPart: 'inator',
        definition:
          'The bottom number of a fraction that tells how many equal parts make up one whole.',
        contextSentence:
          'In the fraction 3/8, the ___ is 8 because the pie was sliced into eight equal pieces.',
        memoryTip:
          'D for Down! Spell it in five clean beats ending in -OR: de-nom-i-na-TOR!',
      },
      {
        id: 'sp-338',
        word: 'numerator',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'nu-mer-a-tor',
        ruleTag: 'Latin numer- + -ator',
        trickyPart: 'erator',
        definition:
          'The top number of a fraction that counts how many equal parts are shaded or chosen.',
        contextSentence:
          'In the fraction 5/6, the ___ is 5, showing that five of the six equal tiles are blue.',
        memoryTip:
          'Latin NUMER means "number"—four smooth beats ending in -OR: nu-mer-a-TOR!',
      },
      {
        id: 'sp-339',
        word: 'coordinate',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'co-or-di-nate',
        ruleTag: 'Double o (co + ordinate)',
        trickyPart: 'coor',
        definition:
          'One of a pair of numbers used to pinpoint an exact spot on a grid or map.',
        contextSentence:
          'To plot the treasure chest at (4, 7), check the horizontal x-axis ___ first.',
        memoryTip:
          'Keep BOTH O\'s separate when you join CO + ORDINATE: co-or-di-nate!',
      },
      {
        id: 'sp-340',
        word: 'diameter',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'di-am-e-ter',
        ruleTag: 'Greek dia- + -meter',
        trickyPart: 'diam',
        definition:
          'A straight line segment passing right through the center of a circle from one edge to the other.',
        contextSentence:
          'We stretched a tape measure straight across the center of the round trampoline to find its ___.',
        memoryTip:
          'Greek DIA ("across") + METER ("measure")—four clean beats: di-am-e-ter!',
      },
    ],
  },

  // ═══════════ SET 15: CHARACTER & MINDSET ═══════════
  {
    id: 'en-spell-p13c-g5-15',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Character & Mindset',
    subtitle: 'Spell inspiring character traits and leadership words',
    badge: 'Growth Mindset',
    emblemCollectibleId: 'critter-red-panda',
    items: [
      {
        id: 'sp-341',
        word: 'enthusiasm',
        partOfSpeech: 'noun',
        languageOfOrigin: 'greek',
        syllables: 'en-thu-si-asm',
        ruleTag: 'Greek -si-asm',
        trickyPart: 'siasm',
        definition:
          'Bright, energetic excitement and eager interest in an activity or project.',
        contextSentence:
          'Our robotics coach cheered when she saw the team\'s unstoppable ___ for solving tough puzzles.',
        memoryTip:
          'Break it into EN-THU-SI-ASM—use S (not Z) for the /z/ sound, and finish with -ASM!',
      },
      {
        id: 'sp-342',
        word: 'determination',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'de-ter-mi-na-tion',
        ruleTag: '-ter-mi- + -nation',
        trickyPart: 'mina',
        definition:
          'Firm willpower and resolve to keep working toward a goal without letting setbacks stop you.',
        contextSentence:
          'With steady ___ and daily laps at the track, Sofia shaved twelve seconds off her mile time.',
        memoryTip:
          'Build from "determine": drop the E and add -ATION for five beats: de-ter-mi-NA-tion!',
      },
      {
        id: 'sp-343',
        word: 'gratitude',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'grat-i-tude',
        ruleTag: 'Latin grat- + -itude',
        trickyPart: 'titude',
        definition:
          'A warm feeling of thankfulness and appreciation for someone\'s kindness or help.',
        contextSentence:
          'Each November, our family writes small notes of ___ and pins them to a paper maple tree.',
        memoryTip:
          'Start with Latin GRAT ("thankful," like "grateful")—just ONE T in GRAT, then -ITUDE: grat-i-tude!',
      },
      {
        id: 'sp-344',
        word: 'courteous',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'french',
        syllables: 'cour-te-ous',
        ruleTag: 'our (/er/) + -eous',
        trickyPart: 'teous',
        definition:
          'Showing thoughtful good manners, politeness, and genuine respect toward other people.',
        contextSentence:
          'The ___ fifth grader held the heavy library door open for a parent pushing a stroller.',
        memoryTip:
          'Picture royal manners at a "COURT" + "-EOUS": COURT-eous—don\'t forget the E before -OUS!',
      },
      {
        id: 'sp-345',
        word: 'conscience',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'con-science',
        ruleTag: 'con + science',
        trickyPart: 'science',
        definition:
          'Your inner sense of right and wrong that guides you to make honest, kind choices.',
        contextSentence:
          'After finding a twenty-dollar bill by the bleachers, Noah listened to his ___ and turned it in.',
        memoryTip:
          'Glue CON + SCIENCE together! Even though it sounds like "con-shuns," it hides "SCIENCE" inside!',
      },
    ],
  },

  // ═══════════ SET 16: TWO BEE CHAMPIONSHIP FINALS ═══════════
  {
    id: 'en-spell-p13c-g5-16',
    tier: 4,
    beeLevel: 'two-bee',
    title: 'Two Bee Championship Finals',
    subtitle: 'Conquer five legendary Two-Bee finals showstoppers',
    badge: 'Two-Bee Finals',
    emblemCollectibleId: 'space-nova-phoenix',
    items: [
      {
        id: 'sp-346',
        word: 'bureaucracy',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'bu-reau-cra-cy',
        ruleTag: 'French -eau- + -cracy',
        trickyPart: 'eau',
        definition:
          'A large system of government offices and official rules that can sometimes involve lots of paperwork.',
        contextSentence:
          'Getting a simple park picnic permit required three stamped forms because of city ___.',
        memoryTip:
          'Start with French BUREAU ("desk," with E-A-U saying long /o/) + CRACY ("rule"): bu-REAU-cracy!',
      },
      {
        id: 'sp-347',
        word: 'questionnaire',
        partOfSpeech: 'noun',
        languageOfOrigin: 'french',
        syllables: 'ques-tion-naire',
        ruleTag: 'Double n + French -aire',
        trickyPart: 'nnaire',
        definition:
          'A written or online survey of printed prompts used to gather opinions or facts from many people.',
        contextSentence:
          'The cafeteria chef handed out a short ___ asking students to vote on new healthy lunch sides.',
        memoryTip:
          'Spell "QUESTION" first, then double the N and add French -AIRE: question-NAIRE!',
      },
      {
        id: 'sp-348',
        word: 'fluorescent',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'latin',
        syllables: 'flu-o-res-cent',
        ruleTag: '-uo- + silent c in -sc-',
        trickyPart: 'uoresc',
        definition:
          'Glowing brightly by emitting light, or colored in an eye-catching neon shade.',
        contextSentence:
          'Our bike safety vests had ___ lime-green stripes so drivers could spot us clearly at dusk.',
        memoryTip:
          'Think "FLU + O + RES + CENT"—put U before O (like "fluoride") and hide silent C in -SC-!',
      },
      {
        id: 'sp-349',
        word: 'vacuum',
        partOfSpeech: 'noun',
        languageOfOrigin: 'latin',
        syllables: 'vac-u-um',
        ruleTag: 'Single c, double u',
        trickyPart: 'uu',
        definition:
          'A space completely empty of air and matter, or a home machine that cleans floors by suction.',
        contextSentence:
          'Because outer space is a nearly total ___, astronauts need radio waves instead of sound to talk.',
        memoryTip:
          'One of the rare English words with TWO U\'s right next to each other—just ONE C in va-C-UU-m!',
      },
      {
        id: 'sp-350',
        word: 'weird',
        partOfSpeech: 'adjective',
        languageOfOrigin: 'old-english',
        syllables: 'weird',
        ruleTag: 'ei exception ("we")',
        trickyPart: 'ei',
        definition:
          'Strange, unusual, or mysterious in a way that feels surprising or hard to explain.',
        contextSentence:
          'During the solar eclipse, a ___ silvery twilight settled over the playground right at noon.',
        memoryTip:
          'This word is too unusual for "I before E"—it starts with "WE" because WE are all a little WE-ird!',
      },
    ],
  },
];
