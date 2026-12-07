import type { DifficultyTier } from '../../core/types';

export type ExploreDomain = 'science' | 'social';

export const EXPLORE_FIRST_CLEAR_TOKENS = 35;
export const EXPLORE_REPLAY_TOKENS = 15;
export const EXPLORE_DAILY_REPLAY_CAP = 60;

export const SCIENCE_EXPLORE_UNIT_IDS = [
  'sci-g2-senses-nature',
  'sci-g2-light-shadow',
  'sci-g2-air-bubbles',
  'sci-g2-seasons-weather',
  'sci-g3-plant-body',
  'sci-g3-air-water',
  'sci-g3-animal-moves',
  'sci-g3-magnet-lab',
  'sci-g4-circuits',
  'sci-g4-water-move',
  'sci-g4-moon-sky',
  'sci-g4-insects',
  'sci-g5-air-fire',
  'sci-g5-solar-stars',
  'sci-g5-heat-transfer',
  'sci-g5-force-plants',
] as const;

export const SOCIAL_EXPLORE_UNIT_IDS = [
  'soc-g2-family-home',
  'soc-g2-school-rules',
  'soc-g2-neighborhood',
  'soc-g2-eco-habits',
  'soc-g3-class-democracy',
  'soc-g3-smart-shopping',
  'soc-g3-place-names',
  'soc-g3-hometown-goods',
  'soc-g4-map-skills',
  'soc-g4-taiwan-landforms',
  'soc-g4-indigenous-culture',
  'soc-g4-old-streets-services',
  'soc-g5-taiwan-position',
  'soc-g5-age-of-sail',
  'soc-g5-qing-tea-sugar',
  'soc-g5-modern-democracy',
] as const;

export const ALL_EXPLORE_UNIT_IDS = [
  ...SCIENCE_EXPLORE_UNIT_IDS,
  ...SOCIAL_EXPLORE_UNIT_IDS,
] as const;

export type ExploreUnitId = (typeof ALL_EXPLORE_UNIT_IDS)[number];

/** 8 original parameterizable Taiwan 108 Science visual models (zero external images). */
export type ExploreScienceVisualSpec =
  | {
      kind: 'circuit-board';
      mode: 'closed' | 'open' | 'series' | 'parallel' | 'conductor-metal' | 'insulator-wood';
      testItemLabel?: string;
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'magnet-poles';
      mode: 'attract' | 'repel-nn' | 'repel-ss' | 'ring-levitate' | 'iron-paperclip';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'moon-phase';
      phase: 'new' | 'first-quarter' | 'full' | 'last-quarter' | 'orbit-overview';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'water-physics';
      mode:
        | 'capillary'
        | 'siphon'
        | 'communicating'
        | 'water-cycle'
        | 'air-bubble'
        | 'air-compress'
        | 'season-weather';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'plant-anatomy';
      highlight: 'root' | 'stem' | 'leaf' | 'flower' | 'seed' | 'photosynthesis' | 'five-senses';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'insect-cycle';
      mode: 'complete' | 'incomplete' | 'insect-body' | 'animal-move';
      highlightStage?: 'egg' | 'larva' | 'pupa' | 'adult' | 'nymph';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'heat-fire';
      mode:
        | 'fire-triangle'
        | 'candle-jar'
        | 'rust-iron'
        | 'conduction'
        | 'convection'
        | 'radiation';
      missingSide?: 'fuel' | 'oxygen' | 'heat';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'solar-force';
      mode:
        | 'shadow-light'
        | 'sun-path'
        | 'solar-system'
        | 'spring-force'
        | 'friction'
        | 'lever-balance';
      caption?: string;
      answerLabel?: string;
    };

/** 4 original parameterizable Taiwan 108 Social Studies visual models (Phase 12B). */
export type ExploreSocialVisualSpec =
  | {
      kind: 'taiwan-map';
      highlightRegion?: 'north' | 'central' | 'south' | 'east' | 'islands' | 'all';
      overlay?: 'landforms' | 'monsoon' | 'ports' | 'indigenous' | 'position' | 'specialties';
      pinLabel?: string;
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'compass-map';
      mode: 'compass' | 'legend' | 'scale' | 'neighborhood' | 'old-street';
      targetDirection?: 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'history-timeline';
      highlightEra: 'prehistoric' | 'sail' | 'qing' | 'japanese' | 'modern';
      caption?: string;
      answerLabel?: string;
    }
  | {
      kind: 'civic-diagram';
      mode: 'family' | 'school-rules' | 'eco-3r' | 'democracy-vote' | 'needs-wants' | 'disaster-kit';
      caption?: string;
      answerLabel?: string;
    };

export type ExploreVisualSpec = ExploreScienceVisualSpec | ExploreSocialVisualSpec;

export interface ExploreEncyclopediaCard {
  title: string;
  titleZhuyin: string;
  englishTerm: string;
  keyPoint: string;
  keyPointZhuyin: string;
  visual: ExploreVisualSpec;
}

export interface ExploreQuestion {
  id: string;
  stage: 'sprint' | 'detective';
  conceptKey: string;
  prompt: string;
  promptZhuyin: string;
  englishTerm: string;
  visual?: ExploreVisualSpec;
  choices: [string, string, string, string];
  choiceZhuyin?: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  explanationZhuyin?: string;
}

export interface ExploreUnit {
  id: ExploreUnitId;
  domain: ExploreDomain;
  tier: DifficultyTier;
  title: string;
  titleZhuyin: string;
  englishTag: string;
  shortTag: string;
  emoji: string;
  accentHex: string;
  bgHex: string;
  emblemCollectibleId: string;
  cards: [ExploreEncyclopediaCard, ExploreEncyclopediaCard, ExploreEncyclopediaCard];
  questions: [
    ExploreQuestion,
    ExploreQuestion,
    ExploreQuestion,
    ExploreQuestion,
    ExploreQuestion,
    ExploreQuestion,
  ];
}

export interface ExploreGradeMeta {
  tier: DifficultyTier;
  label: string;
  shortLabel: string;
  gradeTag: string;
  accentHex: string;
  bgHex: string;
}

export const EXPLORE_GRADE_META: Record<DifficultyTier, ExploreGradeMeta> = {
  1: {
    tier: 1,
    label: '小二（G2）生活觀察',
    shortLabel: '小二 G2',
    gradeTag: 'Grade 2',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
  },
  2: {
    tier: 2,
    label: '小三（G3）探索起步',
    shortLabel: '小三 G3',
    gradeTag: 'Grade 3',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
  },
  3: {
    tier: 3,
    label: '小四（G4）實驗解謎',
    shortLabel: '小四 G4',
    gradeTag: 'Grade 4',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
  },
  4: {
    tier: 4,
    label: '小五（G5）科學史地',
    shortLabel: '小五 G5',
    gradeTag: 'Grade 5',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
  },
};
