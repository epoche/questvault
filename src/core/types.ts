export type ChildUiLanguage = 'en-bilingual' | 'zh-TW';

export type SubjectId = 'english' | 'math' | 'chinese';

export type DifficultyTier = 1 | 2 | 3 | 4 | 5;

export type Rarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'chroma';

export type PackCategory =
  | 'storybook'
  | 'classic'
  | 'food'
  | 'nature'
  | 'adventure'
  | 'arts'
  | 'holidays'
  | 'pets'
  | 'squishy';

export type PackId =
  | 'critter'
  | 'sweet'
  | 'space'
  | 'ocean'
  | 'dino'
  | 'magic'
  | 'boba'
  | 'bakery'
  | 'sushi'
  | 'botanical'
  | 'arctic'
  | 'butterfly'
  | 'safari'
  | 'festival'
  | 'mythology'
  | 'music'
  | 'arcade'
  | 'crystal'
  | 'halloween'
  | 'lunar'
  | 'winter'
  | 'midautumn'
  | 'easter'
  | 'catcafe'
  | 'capybara'
  | 'forest'
  | 'mochi'
  | 'cloudsquishy'
  | 'fairytale'
  | 'fairyland'
  | 'valentine'
  | 'dragonboat'
  | 'thanksgiving'
  | 'deepsea'
  | 'puppypark'
  | 'dessertsquishy'
  | 'fairycottage'
  | 'starunicorn'
  | 'nightmarket'
  | 'stationery'
  | 'unicorns'
  | 'mermaids'
  | 'patisserie'
  | 'fairies'
  | 'geometry'
  | 'sciencelab'
  | 'robosquad'
  | 'origami'
  | 'tw-nightmarket'
  | 'tw-wildlife'
  | 'tw-landmarks'
  | 'world-sweets'
  | 'jp-seasons'
  | 'starlight-myths'
  | 'us-parks'
  | 'ocean-coral'
  | 'tw-festivals'
  | 'fairytale-music'
  | 'princess-classic'
  | 'princess-legends';

export interface RarityConfig {
  id: Rarity;
  label: string;
  weight: number;
  resaleTokens: number;
  colorHex: string;
  bgTintHex: string;
}

export interface StorybookLore {
  /** Collector series number (e.g. 'TW-01') */
  cardNumber: string;
  /** Traditional Chinese title (Taiwan MOE standard) */
  zhName: string;
  /** Exact 1:1 Taiwan MOE Zhuyin matching every CJK character in zhName */
  zhNameZhuyin: string;
  /** Element badge emoji shown on card front & back */
  elementEmoji: string;
  /** Short Traditional Chinese element label */
  elementLabel: string;
  /** Cultural origin or natural habitat badge */
  originTag: string;
  /** Kid-friendly English origin/fact sentences shown on the flip-back */
  en: string;
  /** Kid-friendly Taiwan Traditional Chinese origin/fact sentences shown on the flip-back */
  zh: string;
  /** Exact 1:1 Taiwan MOE Zhuyin matching every CJK character in zh */
  zhZhuyin: string;
}

export interface Collectible {
  id: string;
  name: string;
  packId: PackId;
  rarity: Rarity;
  tagline: string;
  accentHex: string;
  bgHex: string;
  /** 'storybook' renders full-bleed watercolor WebP cards + transparent watercolor figurines */
  artStyle?: 'classic' | 'storybook';
  /** Relative path to full-art vertical WebP collector card */
  cardArtPath?: string;
  /** Relative path to transparent cutout watercolor figurine WebP */
  figurineArtPath?: string;
  /** Bilingual cultural/nature origin story displayed on the 3D flip-back */
  lore?: StorybookLore;
}

export interface MysteryPack {
  id: PackId;
  name: string;
  subtitle: string;
  category: PackCategory;
  cost: number;
  accentHex: string;
  surfaceHex: string;
  /** Optional bespoke WebP pouch cover overriding the category texture */
  coverArtPath?: string;
  /** Optional collector edition label (e.g. '🎨 繪本典藏') */
  editionTag?: string;
}

export interface WordMasteryRecord {
  word: string;
  subjectId?: SubjectId;
  tier: DifficultyTier;
  seen: number;
  correctFirstTry: number;
  missed: number;
  usedInWriting: number;
  lastSeenAt: string;
  lastMissedAt?: string;
  /** SRS stage: 0 = due now / new, 1 = 1d, 2 = 3d, 3 = 7d, 4 = 21d */
  srsLevel?: number;
  /** ISO timestamp when this item is next due for spaced-repetition review */
  nextReviewAt?: string;
}

export interface WritingEntry {
  id: string;
  subjectId: SubjectId;
  questSetId: string;
  questSetTitle: string;
  targetWords: string[];
  sentence: string;
  /** Optional voice-first sentence creation memo stored in IndexedDB */
  voiceMemoId?: string;
  voiceDurationSec?: number;
  createdAt: string;
}

export type HandwritingSource = 'vocab' | 'look-alike' | 'custom' | 'practice-book';

export interface HandwritingRecord {
  id: string;
  char: string;
  word: string;
  zhuyin?: string;
  /** Optional partner character when practiced in side-by-side look-alike comparison mode */
  compareChar?: string;
  source: HandwritingSource;
  /** IndexedDB key storing the child's blind-write canvas snapshot outside localStorage */
  memoId?: string;
  strokeCount: number;
  createdAt: string;
}

export interface RunSummary {
  id: string;
  subjectId: SubjectId;
  questSetId: string;
  questSetTitle: string;
  tokensEarned: number;
  maxCombo: number;
  accuracyPct: number;
  completedAt: string;
  /** True when completed together with a parent/adult (guided mode) */
  assisted?: boolean;
  /** Grade tier (1=G2 .. 4=G5) of the quest for weekly grade distribution analytics */
  tier?: DifficultyTier;
  /** Total elapsed session duration in seconds (clamped 0..7200) */
  durationSec?: number;
  /** For Chinese sessions: whether Zhuyin ruby annotations were turned ON */
  zhuyinOn?: boolean;
}

export interface SoloCheckEntry {
  questSetId: string;
  subjectId: SubjectId;
  title: string;
  tier?: DifficultyTier;
  addedAt: string;
  reason: 'guided' | 'parent-flagged';
  /** Optional target words in this quest whose SRS should stay due */
  words?: string[];
}

export interface CustomWordInput {
  word: string;
  definition: string;
  zhuyin?: string;
  englishBridge?: string;
  partOfSpeech?: string;
  example?: string;
}

export interface CustomWordSetRecord {
  id: string;
  subjectId: 'english' | 'chinese';
  title: string;
  createdAt: string;
  words: CustomWordInput[];
}

export interface CustomSpellingWordInput {
  word: string;
  definition?: string;
  /** Optional Traditional Chinese meaning (parent-supplied or AI-assisted enrichment) */
  zhMeaning?: string;
  /** Optional hyphen-separated syllable guide matching exact word letters */
  syllables?: string;
  /** Optional context sentence with ___ masking the target word */
  contextSentence?: string;
}

export type CustomSpellingSetKind = 'weekly' | 'competition';

export interface CustomSpellingSetRecord {
  id: string;
  title: string;
  createdAt: string;
  /** 'weekly' (3–50 words) or 'competition' (3–500 official school Spelling Bee study list) */
  kind?: CustomSpellingSetKind;
  words: CustomSpellingWordInput[];
}

export interface DailyQuestProgress {
  dateKey: string;
  completedSubjects: SubjectId[];
  rewardClaimed: boolean;
}

export interface BlitzDailyTokens {
  dateKey: string;
  earned: number;
}

export interface DailyQuestClaims {
  dateKey: string;
  counts: Record<string, number>;
}

export type CritterRoomThemeId =
  | 'strawberry-cafe'
  | 'starlight-attic'
  | 'boba-beach'
  | 'fairy-treehouse'
  | 'sakura-teahouse'
  | 'rainbow-cloud-castle'
  | 'coral-pearl-palace'
  | 'winter-cocoa-igloo';

export interface CritterRoomLayout {
  slots: (string | null)[];
  /** Up to 6 free cute furniture/decor sticker IDs placed in this specific room theme */
  decorIds?: string[];
}

export interface CritterRoomState {
  themeId: CritterRoomThemeId;
  /** Active theme's 8 slots (mirrored from rooms[themeId] for backward compatibility) */
  slots: (string | null)[];
  /** Up to 6 free cute furniture/decor sticker IDs placed in the active room (mirrored from rooms[themeId]) */
  decorIds?: string[];
  /** Independent 8-slot + decor layout saved per room theme */
  rooms?: Partial<Record<CritterRoomThemeId, CritterRoomLayout>>;
}

export interface WeeklyGoalConfig {
  enTarget: number;
  zhTarget: number;
  mathTarget: number;
  rewardText: string;
  redeemedWeekKey?: string;
}

export interface FactMasteryEntry {
  attempts: number;
  correct: number;
  avgMs: number;
}

export type AdventureMilestoneDays = 3 | 5 | 7;

export interface WeeklyAdventureState {
  weekKey: string;
  stampedDates: string[];
  claimedMilestones: AdventureMilestoneDays[];
  subjectsByDate?: Record<string, string[]>;
  makeupUsed?: boolean;
}

export interface CritterFriendshipRecord {
  xp: number;
  lastPetDate?: string;
}

export interface RoomDailyActivity {
  dateKey: string;
  treatsUsed: number;
  tokensEarned: number;
  quizzesCorrect: number;
  /** Daily Friendship XP earned from 2-choice pop-quizzes (capped at ROOM_DAILY_QUIZ_XP_CAP = 12/day) */
  quizXpEarned?: number;
}

export type SpellingWordFlag = 'need-review' | 'self-known';

export type SpellingDiagnosticSessionSize = 10 | 15 | 20 | 25 | 30;

export interface SpellingVerifiedRecord {
  attempts: number;
  verified: boolean;
  consecutiveCorrect: number;
  lastTestedAt: string;
  /** Lifetime miss count — identifies chronic trouble words even after temporary graduation */
  missedCount?: number;
  /** ISO timestamp of the most recent miss */
  lastMissedAt?: string;
  /** Exam-aware SRS level: 0 = missed/due now, 1..4 = spaced review boxes */
  srsLevel?: number;
  /** YYYY-MM-DD local date when this word is next due for freshness review */
  nextReviewDate?: string;
  /** Count of clean verifications completed via oral pronouncer or tile-free mock stage */
  oralVerifiedCount?: number;
  /** True when the word has only been passed via letter-tile tap mode (capped <= 0.65 readiness until blind/oral verification) */
  tileOnly?: boolean;
}

export interface ChineseListeningMistakeRecord {
  mode: 'vocab' | 'phonetics';
  missedCount: number;
  lastMissedAt: string;
  /** Set when passed cleanly in listening mode; if >= lastMissedAt, graduated out of active mistakes */
  lastClearedAt?: string;
  /** For phonetics items: HeritagePhoneticItem.id */
  itemId?: string;
  tier?: DifficultyTier;
}

export interface SpellingDiagnosticRecord {
  bestQuickPct: number;
  quickAttempts: number;
  lastQuickAt?: string;
  claimedTier?: 'trophy' | 'crown';
}

export type SpellingExamScopeMode =
  | 'one-bee'
  | 'one-two-bee'
  | 'all-builtin'
  | 'custom-list'
  | 'combined';

export type SpellingExamMilestonePct = 25 | 50 | 75 | 100;

export type SpellingPronouncerAccentFilter = 'all' | 'en-US' | 'en-GB' | 'en-AU' | 'en-CA';

export type SpellingPronouncerVoicePref =
  | { mode: 'auto' }
  | { mode: 'fixed'; voiceURI: string; voiceName: string; lang: string }
  | { mode: 'shuffle'; accentFilter?: SpellingPronouncerAccentFilter }
  | { mode: 'parent-read' };

export interface SpellingMockBeeResult {
  id: string;
  dateKey: string;
  completedAt: string;
  mode: 'mock-stage' | 'oral-pronouncer';
  totalWords: number;
  correctCount: number;
  accuracyPct: number;
  maxStreak: number;
  readinessPctAtTime: number;
  missedWords: string[];
}

export interface SpellingExamDailyPrepTracker {
  dateKey: string;
  wordsPracticed: number;
  newWordsSwept: number;
  reviewWordsDone: number;
  dailyBonusClaimed?: boolean;
}

export interface SpellingExamPlan {
  /** Human-readable competition title, e.g. '2027 School Spelling Bee' */
  title: string;
  /** Target competition date (YYYY-MM-DD) */
  examDate: string;
  /** Plan anchor start date (YYYY-MM-DD) for expected progress line */
  planStartDate: string;
  /** Target word universe for countdown pacing */
  scopeMode: SpellingExamScopeMode;
  /** Built-in Bee levels included (for built-in or combined scopes) */
  builtInLevels?: ('one-bee' | 'two-bee' | 'three-bee')[];
  /** Custom Spelling Set IDs included (for custom-list or combined scopes) */
  customSetIds?: string[];
  /** Days reserved before examDate for final weak-word & mock-stage taper review (0..21) */
  taperBufferDays: number;
  /** Realistic active practice days per week (4, 5, or 6) */
  studyDaysPerWeek: 4 | 5 | 6;
  /** Soft daily target word cap for child comfort (5..60) */
  dailyWordCap?: number;
  /** Whether to auto-schedule daily Spelling Bee prep into WeeklySchedule & TodayMissionBoard */
  autoScheduleInMissions?: boolean;
  /** Preferred multi-voice computer pronouncer configuration */
  pronouncerVoicePref?: SpellingPronouncerVoicePref;
  /** One-time readiness milestones already claimed (25/50/75/100) */
  claimedMilestones?: SpellingExamMilestonePct[];
  /** Compact history of recent Mock Bee & Oral Pronouncer sessions (max 20) */
  mockHistory?: SpellingMockBeeResult[];
  /** Today's prep progress tracker (for daily quota & one-time daily bonus) */
  dailyPrepTracker?: SpellingExamDailyPrepTracker;
}

export type ScheduleDayIndex = 1 | 2 | 3 | 4 | 5;

export type SchedulePaceId = 'light' | 'steady' | 'sprint';

export type ScheduleItemSource =
  | 'auto'
  | 'parent'
  | 'carryover'
  | 'solo-check'
  | 'weakness'
  | 'external-course'
  | 'delayed-review'
  | 'spelling-prep';

export type ExternalSubjectId = 'chinese' | 'math' | 'science' | 'social' | 'life' | 'english';

export type ExternalPublisherId = 'nani' | 'kanghsuan' | 'hanlin' | 'generic';

export type ExternalGradeLevel =
  | 'g2-1'
  | 'g2-2'
  | 'g3-1'
  | 'g3-2'
  | 'g4-1'
  | 'g4-2'
  | 'g5-1'
  | 'g5-2'
  | 'g6-1'
  | 'g6-2'
  | 'custom';

export type ReturnTaiwanBufferPreset = 'relaxed' | 'standard' | 'intensive';

export type ReturnTaiwanBlueprintSubject = 'chinese' | 'math' | 'science' | 'social';

export interface ReturnTaiwanBlueprintConfig {
  /** 'blueprint' includes future unimported semesters up to endGrade; 'imported-only' counts only imported tracks */
  mode: 'blueprint' | 'imported-only';
  publisher: Exclude<ExternalPublisherId, 'generic'>;
  startGrade: Exclude<ExternalGradeLevel, 'custom'>;
  endGrade: Exclude<ExternalGradeLevel, 'custom'>;
  subjects: ReturnTaiwanBlueprintSubject[];
  bufferPreset: ReturnTaiwanBufferPreset;
  /** Baseline YYYY-MM-DD when the multi-year transition plan started (anchors expected % line) */
  planStartDate?: string;
}

export type ExternalLessonReviewStatus =
  | 'pending-review'
  | 'verified-mastered'
  | 'needs-review';

export type ExternalLessonSelfRating = 'got-it' | 'fuzzy' | 'need-help';

export interface ExternalCustomFlashcard {
  prompt: string;
  answer: string;
  isVocab?: boolean;
}

export type DelayedReviewMode = 'paired-quest' | 'custom-flashcards' | 'blind-recall';

export interface ExternalCourseLesson {
  id: string;
  title: string;
  url?: string;
  pairedQuestSetId?: string;
  pairedQuestTitle?: string;
  /** Optional Tier-2 parent-supplied vocab words or Q=A cards for +3 day delayed check */
  customFlashcards?: ExternalCustomFlashcard[];
  /** Marked already known/skipped by parent without awarding tokens */
  skipped?: boolean;
  /** Marked already completed prior to tracking by parent (counts toward total progress; never awards tokens, never inflates weekly trends/pace, never queues delayed reviews) */
  priorCompleted?: boolean;
  completedAt?: string;
  reviewStatus?: ExternalLessonReviewStatus;
  selfRating?: ExternalLessonSelfRating;
  quizScore?: number;
  teachBackNote?: string;
  voiceMemoId?: string;
  voiceDurationSec?: number;
  parentFeedbackNote?: string;
  parentVerifiedAt?: string;
  rewardGrantedAt?: string;
}

export interface ExternalCourseTrack {
  id: string;
  platformName: string;
  /** Taiwan textbook publisher edition (optional for backward compatibility) */
  publisher?: ExternalPublisherId;
  subjectId: ExternalSubjectId;
  gradeLevel: ExternalGradeLevel;
  title: string;
  baseUrl?: string;
  /** Target lessons per week (e.g., 0.5, 1, 2, 3) */
  lessonsPerWeek: number;
  lessons: ExternalCourseLesson[];
  createdAt: string;
  updatedAt: string;
}

export interface DelayedReviewItem {
  id: string;
  /** Tier 1: built-in quest; Tier 2: custom vocab/Q&A flashcards; Tier 3: 30s no-peek blind recall */
  mode: DelayedReviewMode;
  questSetId: string;
  subjectId: SubjectId;
  title: string;
  sourceCourseId: string;
  sourceCourseTitle: string;
  sourceLessonId: string;
  sourceLessonTitle: string;
  customFlashcards?: ExternalCustomFlashcard[];
  day0VoiceMemoId?: string;
  day0TeachBackNote?: string;
  recallVoiceMemoId?: string;
  recallVoiceDurationSec?: number;
  recallNote?: string;
  flashcardScorePct?: number;
  /** YYYY-MM-DD local date when this delayed verification becomes due */
  dueDate: string;
  createdAt: string;
  completedAt?: string;
  rewardGrantedAt?: string;
}

export interface ExternalDailyCheckInTracker {
  dateKey: string;
  count: number;
  earned: number;
}

export interface ParentVerifiedBonusNotice {
  count: number;
  tokens: number;
  titles: string[];
}

export type ScheduleRolloverPolicy = 'next-day' | 'weekend-buffer';

export interface DailyLearningLogEntry {
  runs: number;
  soloRuns: number;
  assistedRuns: number;
  accuracySum: number;
  accuracyCount: number;
  tokensEarned: number;
  bySubject?: Partial<Record<SubjectId, number>>;
  extLessonsDone?: number;
  extVerified?: number;
  extDelayedDone?: number;
  extQuizScoreSum?: number;
  extQuizScoreCount?: number;
  extBySubject?: Partial<Record<ExternalSubjectId, number>>;
}

export interface WeeklyScheduleItem {
  id: string;
  questSetId: string;
  subjectId: SubjectId;
  title: string;
  tag?: string;
  tier?: DifficultyTier;
  dayIndex: ScheduleDayIndex;
  source: ScheduleItemSource;
  completedAt?: string;
  /** Original weekday (1=Mon..5=Fri) when an unfinished item rolled over or moved */
  originalDayIndex?: ScheduleDayIndex;
  /** ISO weekKey (YYYY-Www) this item originally slipped from when carried into a later week */
  carriedFromWeekKey?: string;
  /** Parent explicitly parked this unfinished weekday item in the Sat–Sun Weekend Buffer */
  deferredToWeekend?: boolean;
  kind?: 'quest' | 'external' | 'delayed-review' | 'spelling-prep';
  externalCourseId?: string;
  externalLessonId?: string;
  externalPlatform?: string;
  externalUrl?: string;
  pairedQuestSetId?: string;
  delayedReviewId?: string;
}

export interface WeeklySchedule {
  weekKey: string;
  pace: SchedulePaceId;
  rolloverPolicy?: ScheduleRolloverPolicy;
  createdAt: string;
  updatedAt: string;
  items: WeeklyScheduleItem[];
}

export interface WeeklyReportEmailConfig {
  /** Comma/list of saved parent recipient email addresses (max 5) */
  recipients: string[];
  /** Optional parent-owned Google Apps Script Web App HTTPS URL for 1-click direct HTML email */
  webhookUrl?: string;
  /** Optional shared secret token verified by the parent's Google Apps Script doPost (never exported in JSON/QV1) */
  webhookSecret?: string;
}

export interface RoomLayoutPreset {
  id: string;
  name: string;
  slots: (string | null)[];
  decorIds: string[];
  cozyLights?: boolean;
  savedAt: number;
}

export interface PlayerState {
  version: 1;
  displayName: string;
  tokens: number;
  starDust?: number;
  /** Soft pity counter: consecutive non-Epic+ mystery pack pulls (boosts Epic+/Legendary+ odds) */
  packPityCounter?: number;
  /** Independent Legendary+ pity counter: consecutive non-Legendary/Chroma mystery pack pulls (guarantees Legendary+ at 35) */
  packLegendaryPityCounter?: number;
  /** Pack IDs whose full-set completion celebration reward (+Tokens & +Star Dust) has been claimed */
  claimedPackCompletionIds?: PackId[];
  /** Star Sea Fishing persistent 14-species aquarium collection */
  caughtFishIds?: string[];
  /** Persisted Night Lights preference in My Critter Room */
  roomCozyLights?: boolean;
  /** Collectible IDs whose one-time Lv.5 Max Friendship Star Dust gift has been claimed */
  claimedLv5BonusIds?: string[];
  activeSubjectId?: SubjectId;
  activeTier: DifficultyTier;
  subjectTiers?: Record<SubjectId, DifficultyTier>;
  /** Parent-configured baseline grade per subject (1=G2 .. 4=G5) for sequential paths & anti-farming */
  subjectBaselineTiers?: Partial<Record<SubjectId, DifficultyTier>>;
  placementCompleted: boolean;
  subjectPlacementCompleted?: Record<SubjectId, boolean>;
  equippedCollectibleId: string;
  vault: Record<string, number>;
  shinyVault?: Record<string, boolean>;
  favoriteCollectibleIds?: string[];
  critterRoom?: CritterRoomState;
  /** Saved room layout snapshots per room theme (max 3 per theme) */
  roomPresets?: Partial<Record<CritterRoomThemeId, RoomLayoutPreset[]>>;
  critterFriendship?: Record<string, CritterFriendshipRecord>;
  roomDailyActivity?: RoomDailyActivity;
  totalRoomQuizzesCorrect?: number;
  /** YYYY-MM-DD local date when today's Daily Critter Quest reward was claimed (anti-farming) */
  dailyCritterQuestClaimDate?: string;
  unlockedRoomDecorIds?: string[];
  weeklyAdventure?: WeeklyAdventureState;
  adventureWeeksCleared?: number;
  wordMastery: Record<string, WordMasteryRecord>;
  completedQuestSetIds: string[];
  completedRadicalIds?: string[];
  completedMeasureIds?: string[];
  completedEnglishRootIds?: string[];
  completedGrammarIds?: string[];
  completedSpellingIds?: string[];
  completedEnglishChapterIds?: string[];
  claimedEnglishChapterSeriesIds?: string[];
  completedBarModelIds?: string[];
  completedClockMeasureIds?: string[];
  completedSentencePatternIds?: string[];
  completedLookAlikeIds?: string[];
  completedTypoPunctuationIds?: string[];
  completedChineseRhetoricIds?: string[];
  completedShortEssayIds?: string[];
  completedFigurativeIds?: string[];
  completedLogicModuleIds?: string[];
  logicDailyTokens?: BlitzDailyTokens;
  logicStats?: Record<string, { runs: number; totalCorrect: number; totalQuestions: number }>;
  completedExploreUnitIds?: string[];
  exploreDailyTokens?: BlitzDailyTokens;
  dailyMixedWarmupDate?: string;
  clinicDailyTokens?: BlitzDailyTokens;
  completedChapterEpisodeIds?: string[];
  claimedChapterSeriesIds?: string[];
  claimedAchievementIds?: string[];
  mathFactMastery?: Record<string, FactMasteryEntry>;
  mathFluencyDailyTokens?: BlitzDailyTokens;
  runHistory: RunSummary[];
  writingLog: WritingEntry[];
  /** Metadata for Chinese Mi-zi-ge handwriting blind-write snapshots stored in IndexedDB (max 80) */
  handwritingLog?: HandwritingRecord[];
  customWordSets: CustomWordSetRecord[];
  customSpellingSets?: CustomSpellingSetRecord[];
  spellOffDailyTokens?: BlitzDailyTokens;
  bestSpellOffScore?: number;
  spellingWordFlags?: Record<string, SpellingWordFlag>;
  spellingVerifiedWords?: Record<string, SpellingVerifiedRecord>;
  /** Audio-first Chinese listening & heritage phonetics mistake ledger (CRDT-safe via lastMissedAt vs lastClearedAt) */
  chineseListeningMistakes?: Record<string, ChineseListeningMistakeRecord>;
  spellingDiagnostics?: Partial<Record<'one-bee' | 'two-bee' | 'three-bee', SpellingDiagnosticRecord>>;
  spellingDiagnosticDailyTokens?: BlitzDailyTokens;
  spellingPreferredSessionSize?: SpellingDiagnosticSessionSize;
  /** Optional date-bound Spelling Bee competition countdown, target scope, SRS & pronouncer preferences */
  spellingExamPlan?: SpellingExamPlan;
  /** Plan-independent YYYY-MM-DD anti-farming stamp for the +15 daily Spelling Exam goal bonus */
  spellingExamDailyBonusDateKey?: string;
  /** Plan-independent YYYY-MM-DD cooldown ledger per readiness milestone (25/50/75/100%, 30-day cooldown) */
  spellingExamMilestoneClaimedDates?: Partial<Record<SpellingExamMilestonePct, string>>;
  lastBossRematchDate?: string;
  subjectBossRematchDate?: Partial<Record<SubjectId, string>>;
  dailyQuest?: DailyQuestProgress;
  dailyQuestClaims?: DailyQuestClaims;
  streakDays?: number;
  lastActiveDate?: string;
  blitzHighScores?: Partial<Record<SubjectId, number>>;
  blitzDailyTokens?: BlitzDailyTokens;
  cafeHighScores?: Partial<Record<SubjectId, number>>;
  fishingHighScores?: Partial<Record<SubjectId, number>>;
  bossHighScores?: Partial<Record<SubjectId, number>>;
  towerHighScores?: Partial<Record<SubjectId, number>>;
  arcadeDailyTokens?: BlitzDailyTokens;
  weeklyGoal?: WeeklyGoalConfig;
  weeklyFocusTracks?: FocusTrackId[];
  /** Parent-scheduled Mon-Fri weekly study plans keyed by ISO weekKey (max 52 stored weeks) */
  weeklySchedules?: Record<string, WeeklySchedule>;
  /** Parent preference for weekday unfinished tasks: roll into next weekday or route straight to Sat–Sun weekend buffer */
  scheduleRolloverPolicy?: ScheduleRolloverPolicy;
  /** Compact 2-year (max 730 days) archived daily learning ledger for evicted runs/courses/reviews */
  archivedDailyLog?: Record<string, DailyLearningLogEntry>;
  /** Local dateKey when today's Mission Board completion chest (+35 Tokens) was claimed */
  dailyMissionChestDate?: string;
  /** Shared daily token cap tracker for below-baseline-grade warm-up runs */
  belowGradeDailyTokens?: BlitzDailyTokens;
  /** Shared daily token cap tracker for replaying already-completed dynamic math units */
  mathReplayDailyTokens?: BlitzDailyTokens;
  /** Daily attempt cap per questSetId for Test-Out skip-ahead challenges */
  testOutDailyAttempts?: DailyQuestClaims;
  /** Quests awaiting independent solo re-verification by the child (keyed by questSetId, max 60) */
  pendingSoloChecks?: Record<string, SoloCheckEntry>;
  /** External video course tracks (e.g., OneStudy+ Taiwan 108 curriculum) for Return-to-Taiwan planning */
  externalCourses?: ExternalCourseTrack[];
  /** +3 day delayed verification quests auto-scheduled after external video lessons */
  delayedReviews?: DelayedReviewItem[];
  /** Optional target date (YYYY-MM-DD) for Return-to-Taiwan school transition countdown */
  returnTaiwanTargetDate?: string;
  /** Multi-year Return-to-Taiwan transition blueprint & realistic effective-weeks buffer settings */
  returnTaiwanBlueprint?: ReturnTaiwanBlueprintConfig;
  /** Saved parent recipient emails and optional Google Apps Script webhook URL for weekly reports */
  weeklyReportEmailConfig?: WeeklyReportEmailConfig;
  /** Parent-customizable defaults for Weekly Gatekeeper Exams (question count, timer, pass/crown %) */
  weeklyExamConfig?: import('./exam/examTypes').WeeklyExamConfig;
  /** Per-week official exam & pre-exam review history keyed by ISO weekKey (max 52 weeks) */
  weeklyExamHistory?: Record<string, import('./exam/examTypes').WeeklyExamRecord>;
  /** Parent-imported / AI-Prompt JSON custom exam questions (max 200) */
  customExamQuestions?: import('./exam/examTypes').CustomExamQuestion[];
  /** Compact 21-day ring buffer of fine-grained mistake events across all subjects (max 160) */
  weeklyMistakeEvents?: import('./exam/examTypes').WeeklyMistakeEvent[];
  /** Compact per-week 8-char FNV-1a fingerprints seen in review/official exams to prevent repeats (max 4 weeks) */
  seenExamQuestionFingerprints?: Record<string, string[]>;
  /** Daily anti-farming tracker for external lesson teach-back check-ins */
  externalDailyTokens?: ExternalDailyCheckInTracker;
  /** Pending parent-verified teach-back celebration notice shown to the child on HomeView */
  pendingParentVerifiedBonus?: ParentVerifiedBonusNotice;
  pinnedWishlistPackId?: PackId;
  lastBackupAt?: string;
  parentPinHash?: string;
  /** One-way salted hash of the parent recovery passphrase (never exported in backups/sync codes) */
  parentRecoveryHash?: string;
  /** Child-facing UI language preference: default English-first bilingual vs full Taiwan Traditional Chinese */
  childUiLanguage?: ChildUiLanguage;
  showZhuyin?: boolean;
  /** Progressive Zhuyin weaning mode for G5-G6 Chinese reading: full, hard-only (hide common G1-G3 chars), or off */
  zhuyinMode?: ZhuyinMode;
  speechRateMode?: SpeechRateMode;
  muted: boolean;
}

export type ZhuyinMode = 'full' | 'hard-only' | 'off';

export type FocusTrackId =
  | 'clock-measure'
  | 'math-bar'
  | 'chinese-reading'
  | 'english-ela'
  | 'logic-spatial'
  | 'explore-tw';

export type SpeechRateMode = 'normal' | 'slow';

export interface SubjectDescriptor {
  id: SubjectId;
  label: string;
  shortLabel: string;
  gradeTag: string;
  speechLang: string;
  status: 'active' | 'coming-soon';
  description: string;
}
