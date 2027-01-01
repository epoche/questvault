import type { DifficultyTier } from '../../core/types';

export type MathStrand =
  | 'multiply'
  | 'fractions'
  | 'geometry'
  | 'word-problems'
  | 'place-value'
  | 'measurement'
  | 'data';

export type MathVisualSpec =
  | { kind: 'array'; rows: number; cols: number; color?: string; caption?: string }
  | { kind: 'fraction-bar'; numerator: number; denominator: number; color?: string; label?: string }
  | {
      kind: 'fraction-compare';
      leftNum: number;
      leftDen: number;
      rightNum: number;
      rightDen: number;
    }
  | {
      kind: 'fraction-op';
      aNum: number;
      bNum: number;
      denominator: number;
      op: '+' | '-';
    }
  | { kind: 'area-grid'; width: number; height: number; unit?: string; showMissing?: 'width' | 'height' }
  | {
      kind: 'dual-area-grid';
      leftW: number;
      leftH: number;
      leftCaption: string;
      rightW: number;
      rightH: number;
      rightCaption: string;
    }
  | { kind: 'perimeter-rect'; width: number; height: number; unit?: string; unknownSide?: boolean }
  | { kind: 'factor-pairs'; value: number; pairs: [number, number][] }
  | {
      kind: 'dual-factor-pairs';
      leftValue: number;
      leftTag: string;
      leftPairs: [number, number][];
      rightValue: number;
      rightTag: string;
      rightPairs: [number, number][];
    }
  | { kind: 'area-model'; tens: number; ones: number; multiplier: number }
  | { kind: 'bar-model'; totalLabel: string; parts: { label: string; color: string; weight?: number }[] }
  | { kind: 'decimal-grid'; shaded: number; label: string }
  | { kind: 'angle-view'; degrees: number; showDegrees?: boolean; label?: string }
  | { kind: 'line-relation'; relation: 'parallel' | 'perpendicular' | 'intersecting'; label?: string }
  | { kind: 'rectangle-angles'; label?: string }
  | { kind: 'number-line-round'; low: number; mid: number; high: number; value: number; showMid?: boolean }
  | { kind: 'place-value'; value: number; highlightPlace: 'thousands' | 'hundreds' | 'tens' | 'ones' }
  | { kind: 'time-jump'; startLabel: string; jumps: string[]; endLabel?: string }
  | { kind: 'line-plot'; title: string; marks: { label: string; count: number }[] }
  | {
      kind: 'symmetry-shape';
      shape: 'square' | 'rectangle' | 'equilateral-triangle' | 'isosceles-triangle' | 'regular-hexagon' | 'heart';
      showLines?: boolean;
      label?: string;
    }
  | {
      kind: 'area-model-2x2';
      aTens: number;
      aOnes: number;
      bTens: number;
      bOnes: number;
      hideProducts?: boolean;
    }
  | {
      kind: 'coord-grid';
      maxCoord: number;
      point: [number, number];
      secondPoint?: [number, number];
      showCoords?: boolean;
      label?: string;
    }
  | {
      kind: 'us-money';
      bills?: UsBillDenomination[];
      coins: UsCoinKind[];
      priceLabel?: string;
      mode: 'count' | 'change';
    }
  | {
      kind: 'volume-prism';
      length: number;
      width: number;
      height: number;
      unit?: string;
      showVolume?: boolean;
    }
  | {
      kind: 'circle-parts';
      radius: number;
      unit?: string;
      highlight: 'radius' | 'diameter' | 'both';
      hideMeasure?: 'radius' | 'diameter';
      caption?: string;
    }
  | {
      kind: 'quadrilateral-card';
      shape: 'parallelogram' | 'rhombus' | 'trapezoid' | 'rectangle' | 'square';
      showName?: boolean;
      caption?: string;
    }
  | {
      kind: 'polygon-area';
      shape: 'triangle' | 'parallelogram' | 'trapezoid';
      base: number;
      topBase?: number;
      height: number;
      slantSide?: number;
      unit?: string;
      showArea?: boolean;
    }
  | {
      kind: 'triangular-prism';
      baseArea?: number;
      triBase?: number;
      triHeight?: number;
      basePerimeter?: number;
      length: number;
      unit?: string;
      showVolume?: boolean;
      mode?: 'volume' | 'surface-area';
    }
  | {
      kind: 'cylinder-volume';
      radius: number;
      height: number;
      unit?: string;
      showVolume?: boolean;
      mode?: 'volume' | 'surface-area';
    }
  | {
      kind: 'tree-interval';
      totalLength: number;
      gap: number;
      ends: 'both' | 'neither' | 'one';
      unit?: string;
      showCount?: boolean;
    }
  | {
      kind: 'tw-en-place-value';
      value: number;
      mode: 'tw-4' | 'compare';
      caption?: string;
    }
  | {
      kind: 'pie-percent';
      slices: { label: string; pct: number; color: string }[];
      hidePctIndex?: number;
      title?: string;
    }
  | {
      kind: 'protractor-dual';
      degrees: number;
      side: 'right' | 'left';
      showDegrees?: boolean;
      label?: string;
    }
  | {
      kind: 'line-graph';
      title: string;
      yUnit?: string;
      points: { label: string; value: number }[];
      maxY?: number;
      highlightIndex?: number;
    }
  | {
      kind: 'fraction-area-grid';
      aNum: number;
      aDen: number;
      bNum: number;
      bDen: number;
      showProduct?: boolean;
      label?: string;
    }
  | {
      kind: 'thick-container';
      outerL: number;
      outerW: number;
      outerH: number;
      thickness: number;
      openTop: boolean;
      unit?: string;
      showInner?: boolean;
    }
  | {
      kind: 'four-quadrant-grid';
      maxCoord: number;
      point: [number, number];
      showCoords?: boolean;
      label?: string;
    }
  | {
      kind: 'number-line-signed';
      min: number;
      max: number;
      markers: { value: number; label?: string; color?: string }[];
      hideValueIndex?: number;
      caption?: string;
    };

export type UsBillDenomination = 1 | 5 | 10;
export type UsCoinKind = 'quarter' | 'dime' | 'nickel' | 'penny';

export interface MathSkillItem {
  id: string;
  skillLabel: string;
  tier: DifficultyTier;
  strand: MathStrand;
  conceptTitle: string;
  conceptFormula: string;
  visual: MathVisualSpec;
  sprintPrompt: string;
  sprintVisual?: MathVisualSpec;
  revealVisualOnFeedback?: boolean;
  correctAnswer: string;
  distractors: [string, string, string];
  explanation: string;
  wordProblemPrompt: string;
  wordProblemVisual?: MathVisualSpec;
  wordProblemAnswer: string;
  wordProblemDistractors: [string, string, string];
  wordProblemStepHint: string;
}

export interface MathQuestSet {
  id: string;
  subjectId: 'math';
  tier: DifficultyTier;
  title: string;
  shortTag: string;
  accentHex: string;
  bgHex: string;
  emblemCollectibleId: string;
  isRematch?: boolean;
  tokenMultiplier?: number;
  items: MathSkillItem[];
}

export interface MathSprintQuestion {
  id: string;
  item: MathSkillItem;
  promptText: string;
  visual?: MathVisualSpec;
  revealVisualOnFeedback?: boolean;
  correctAnswer: string;
  choices: string[];
  explanation: string;
}

export interface MathChallengeQuestion {
  id: string;
  item: MathSkillItem;
  promptText: string;
  visual?: MathVisualSpec;
  correctAnswer: string;
  choices: string[];
  stepHint: string;
}

export interface MathRunPlan {
  questSet: MathQuestSet;
  conceptItems: MathSkillItem[];
  sprintQuestions: MathSprintQuestion[];
  challengeQuestions: MathChallengeQuestion[];
}
