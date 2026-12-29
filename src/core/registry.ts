import type { DifficultyTier, SubjectDescriptor, SubjectId } from './types';

export const SUBJECTS: SubjectDescriptor[] = [
  {
    id: 'english',
    label: 'English ELA',
    shortLabel: 'English',
    gradeTag: 'G2–G6',
    speechLang: 'en-US',
    status: 'active',
    description: 'Tier 2 vocabulary sprints, vivid sentence upgrades, and creative mini-writing.',
  },
  {
    id: 'math',
    label: 'Math',
    shortLabel: 'Math',
    gradeTag: 'G2–G6',
    speechLang: 'en-US',
    status: 'active',
    description: 'Visual fractions, multiplication arrays, ratios, circles, speed, and pre-algebra word problems.',
  },
  {
    id: 'chinese',
    label: 'Chinese 中文',
    shortLabel: '中文',
    gradeTag: '小二–小六',
    speechLang: 'zh-TW',
    status: 'active',
    description: '繁體中文認字、語音朗讀、詞語升級與短句寫作（可選注音）。',
  },
];

export function formatSubjectGradeTag(subjectId: SubjectId, tier: DifficultyTier): string {
  if (subjectId === 'chinese') {
    const zhLabels: Record<DifficultyTier, string> = {
      1: '小二',
      2: '小三',
      3: '小四',
      4: '小五',
      5: '小六',
    };
    return zhLabels[tier] ?? '小四';
  }
  return `Grade ${tier + 1}`;
}

export function getSubjectById(id: SubjectId): SubjectDescriptor {
  return SUBJECTS.find((s) => s.id === id) ?? SUBJECTS[0];
}
