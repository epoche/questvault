import type { EnglishRootFamily } from './rootsGrammarTypes';

/**
 * Grade 6 (Middle School Bridge, tier: 5) Greek & Latin Root Families — 4 families / 20 words.
 * Aligned with CCSS Grade 6 Language standard L.6.4.b (Greek/Latin roots: dict, chron, scrib/script, rupt).
 * Split into dedicated leaf chunk `subject-english-grade6`.
 */
export const GRADE6_ENGLISH_ROOT_FAMILIES: EnglishRootFamily[] = [
  // ═══════════ 1. ROOT: dict (say / speak) ═══════════
  {
    id: 'en-root-g6-1',
    kind: 'root',
    tier: 5,
    morpheme: 'dict',
    morphemeMeaning: 'say / speak',
    title: 'Latin Root dict · Speak & Declare',
    subtitle: 'Spot the Latin root dict (“say / speak”) inside high-value middle school words.',
    emblemCollectibleId: 'critter-crystal-fox',
    accentHex: '#E11D48',
    bgHex: '#FFF1F2',
    items: [
      {
        word: 'predict',
        morpheme: 'dict',
        basePart: 'pre-',
        order: 'base-first',
        meaning: 'say what will happen before it occurs using clues or data',
        formula: 'pre- (before) + dict (say) = say beforehand',
        exampleSentence:
          'Meteorologists study satellite wind maps to predict where a typhoon will curve.',
        sprintSentence:
          'By watching how the cloud front thickened, our weather club could ___ afternoon showers.',
      },
      {
        word: 'dictate',
        morpheme: 'dict',
        basePart: '-ate',
        order: 'morpheme-first',
        meaning: 'speak words aloud for someone else or a device to write down, or give strict orders',
        formula: 'dict (speak) + -ate (action) = speak aloud to record or command',
        exampleSentence:
          'Grandpa loves to dictate family recipe stories while I type them into our cookbook.',
        sprintSentence:
          'When Maya broke her wrist, she used voice software to ___ her science report clearly.',
      },
      {
        word: 'contradict',
        morpheme: 'dict',
        basePart: 'contra-',
        order: 'base-first',
        meaning: 'say the exact opposite of a statement or show that two claims clash',
        formula: 'contra- (against) + dict (speak) = speak against',
        exampleSentence:
          'The security camera timestamp seemed to contradict the suspect’s claim about being at the pier.',
        sprintSentence:
          'Fresh thermometer readings did not ___ her chart—they matched every single number!',
      },
      {
        word: 'verdict',
        morpheme: 'dict',
        basePart: 'ver-',
        order: 'base-first',
        meaning: 'an official judgment or final spoken decision reached after reviewing evidence',
        formula: 'ver- (true) + dict (say) = speak the truth / final judgment',
        exampleSentence:
          'After tasting all eight apple pies, the county fair judges announced their final verdict.',
        sprintSentence:
          'In our mock classroom trial, the twelve-student jury delivered a fair ___ based on the facts.',
      },
      {
        word: 'dictionary',
        morpheme: 'dict',
        basePart: '-ionary',
        order: 'morpheme-first',
        meaning: 'a reference book listing spoken and written words with their meanings and origins',
        formula: 'dict (word / say) + -ionary (collection) = treasury of words',
        exampleSentence:
          'Whenever we spot an intriguing Greek root, we check the etymology note in the dictionary.',
        sprintSentence:
          'Before Spelling Bee finals, Leo looked up ten tricky French loanwords in an unabridged ___.',
      },
    ],
  },

  // ═══════════ 2. ROOT: chron (time) ═══════════
  {
    id: 'en-root-g6-2',
    kind: 'root',
    tier: 5,
    morpheme: 'chron',
    morphemeMeaning: 'time',
    title: 'Greek Root chron · Master of Time',
    subtitle: 'Unlock time-traveling science and history words built on Greek chron (“time”).',
    emblemCollectibleId: 'space-saturn-cat',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
    items: [
      {
        word: 'chronicle',
        morpheme: 'chron',
        basePart: '-icle',
        order: 'morpheme-first',
        meaning: 'a detailed written record of events told in the order they happened',
        formula: 'chron (time) + -icle (from Greek khronika, time-ordered annals) = time-ordered account',
        exampleSentence:
          'Our class blog became a lively chronicle of every robotics build from September to June.',
        sprintSentence:
          'Historians treasure the explorer’s leather-bound ___ because it dates every island landing.',
      },
      {
        word: 'chronology',
        morpheme: 'chron',
        basePart: '-ology',
        order: 'morpheme-first',
        meaning: 'the exact timeline order in which historical or story events took place',
        formula: 'chron (time) + -ology (study/order) = arrangement in time order',
        exampleSentence:
          'Drawing a color-coded chronology helped us see which inventions sparked the Industrial Age.',
        sprintSentence:
          'To solve the mystery, Detective Lin checked the exact ___ of every train ticket.',
      },
      {
        word: 'chronograph',
        morpheme: 'chron',
        basePart: '-ograph',
        order: 'morpheme-first',
        meaning: 'a special wristwatch with a built-in stopwatch that records exact slices of time down to fractions of a second',
        formula: 'chron (time) + -ograph (write / record) = time recorder',
        exampleSentence:
          'The track coach clicked her vintage chronograph to time every 400-meter relay handoff.',
        sprintSentence:
          'Astronauts wore a mechanical ___ strapped over their spacesuits to time crucial rocket burns.',
      },
      {
        word: 'chronic',
        morpheme: 'chron',
        basePart: '-ic',
        order: 'morpheme-first',
        meaning: 'lasting a long time or coming back repeatedly over time',
        formula: 'chron (time) + -ic (having quality of) = continuing over a long time',
        exampleSentence:
          'Fixing the leaky pipe finally solved the hallway’s chronic damp-floor problem.',
        sprintSentence:
          'A ___ shortage of winter rainfall prompted the city to build new rainwater gardens.',
      },
      {
        word: 'chronometer',
        morpheme: 'chron',
        basePart: '-ometer',
        order: 'morpheme-first',
        meaning: 'an ultra-precise timepiece used by ships and scientists to measure exact time',
        formula: 'chron (time) + -ometer (measure) = exact time measurer',
        exampleSentence:
          'Eighteenth-century navigators depended on a marine chronometer to calculate longitude at sea.',
        sprintSentence:
          'Even as waves rocked the wooden schooner, the brass ___ inside its gimbal kept flawless time.',
      },
    ],
  },

  // ═══════════ 3. ROOT: scrib / script (write) ═══════════
  {
    id: 'en-root-g6-3',
    kind: 'root',
    tier: 5,
    morpheme: 'scrib / script',
    morphemeMeaning: 'write',
    title: 'Latin Root scrib / script · Write It Down',
    subtitle: 'Decode writing, history, and storytelling vocabulary sharing scrib or script (“write”).',
    emblemCollectibleId: 'critter-moon-owl',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
    items: [
      {
        word: 'describe',
        morpheme: 'scribe',
        basePart: 'de-',
        order: 'base-first',
        meaning: 'paint a clear picture of something using vivid spoken or written words',
        formula: 'de- (down) + scrib (write) = write down details clearly',
        exampleSentence:
          'Use sensory details to describe the crisp crackle of autumn leaves beneath your sneakers.',
        sprintSentence:
          'Astronauts often pause to ___ how fragile Earth’s glowing blue horizon looks from orbit.',
      },
      {
        word: 'manuscript',
        morpheme: 'script',
        basePart: 'manu-',
        order: 'base-first',
        meaning: 'a book, play, or historical document written by hand or typed before printing',
        formula: 'manu- (hand) + script (written) = hand-written document',
        exampleSentence:
          'Behind glass at the museum lay an illuminated medieval manuscript decorated with gold leaf.',
        sprintSentence:
          'The young novelist tied a blue ribbon around her finished 120-page ___ and mailed it to an editor.',
      },
      {
        word: 'inscribe',
        morpheme: 'scribe',
        basePart: 'in-',
        order: 'base-first',
        meaning: 'carve, engrave, or write words permanently into stone, metal, or a book’s front page',
        formula: 'in- (into) + scrib (write) = write or carve into',
        exampleSentence:
          'The jeweler asked what encouraging motto we wanted to inscribe on the back of the medal.',
        sprintSentence:
          'Grandma always loved to ___ a warm birthday wish on the inside cover of every hardcover book.',
      },
      {
        word: 'subscribe',
        morpheme: 'scribe',
        basePart: 'sub-',
        order: 'base-first',
        meaning: 'sign up to receive a magazine, newsletter, or podcast series regularly',
        formula: 'sub- (under) + scrib (write) = sign your name underneath to join',
        exampleSentence:
          'Our science club voted to subscribe to a monthly kid-friendly astronomy magazine.',
        sprintSentence:
          'Over five hundred students decided to ___ to the middle school’s weekly comic newsletter.',
      },
      {
        word: 'postscript',
        morpheme: 'script',
        basePart: 'post-',
        order: 'base-first',
        meaning: 'an extra note added at the very end of a letter after the signature (P.S.)',
        formula: 'post- (after) + script (written) = written afterward',
        exampleSentence:
          'Right below her signature, Zoe added a funny postscript reminding us to water her cactus.',
        sprintSentence:
          'Do not skip the ___ at the bottom of the greeting card—that is where Uncle Sam drew the treasure map!',
      },
    ],
  },

  // ═══════════ 4. ROOT: rupt (break / burst) ═══════════
  {
    id: 'en-root-g6-4',
    kind: 'root',
    tier: 5,
    morpheme: 'rupt',
    morphemeMeaning: 'break / burst',
    title: 'Latin Root rupt · Break & Burst',
    subtitle: 'Spot the energetic Latin root rupt (“break / burst”) in science, civics, and stories.',
    emblemCollectibleId: 'dino-volcanic-rex',
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
    items: [
      {
        word: 'erupt',
        morpheme: 'rupt',
        basePart: 'e-',
        order: 'base-first',
        meaning: 'burst out suddenly with force, like lava from a volcano or cheers from a crowd',
        formula: 'e- (out) + rupt (burst) = burst outward',
        exampleSentence:
          'The whole gymnasium seemed to erupt in applause when our robot crossed the finish line.',
        sprintSentence:
          'Geologists monitor rising steam vents closely to warn nearby villages before a volcano can ___.',
      },
      {
        word: 'interrupt',
        morpheme: 'rupt',
        basePart: 'inter-',
        order: 'base-first',
        meaning: 'break into the middle of someone’s speech or an ongoing activity',
        formula: 'inter- (between) + rupt (break) = break between',
        exampleSentence:
          'We waited politely for the speaker to finish her story so we would not interrupt her train of thought.',
        sprintSentence:
          'A sudden fire-drill bell had to ___ our violin rehearsal right before the final chorus.',
      },
      {
        word: 'disrupt',
        morpheme: 'rupt',
        basePart: 'dis-',
        order: 'base-first',
        meaning: 'break apart the smooth flow or normal order of a system or event',
        formula: 'dis- (apart) + rupt (break) = break apart order',
        exampleSentence:
          'Heavy winter snowstorms can disrupt ferry schedules across the strait for two days.',
        sprintSentence:
          'Plastic pollution can ___ delicate ocean food webs from tiny plankton all the way to whales.',
      },
      {
        word: 'abrupt',
        morpheme: 'rupt',
        basePart: 'ab-',
        order: 'base-first',
        meaning: 'sudden, sharp, and unexpected—stopping or changing without warning',
        formula: 'ab- (off / away) + rupt (break) = broken off suddenly',
        exampleSentence:
          'The driver tapped the brakes gently to avoid an abrupt stop while carrying our glass terrarium.',
        sprintSentence:
          'Our picnic came to an ___ end when a surprise cloudburst drenched the grassy meadow.',
      },
      {
        word: 'bankrupt',
        morpheme: 'rupt',
        basePart: 'bank-',
        order: 'base-first',
        meaning: 'completely out of money and legally unable to pay debts (originally “broken bench”)',
        formula: 'bank (money bench) + rupt (broken) = broken bank / out of funds',
        exampleSentence:
          'Poor planning and careless overspending nearly drove the historic toy factory bankrupt.',
        sprintSentence:
          'In our board-game simulation, budgeting wisely kept every student bakery from going ___.',
      },
    ],
  },
];
