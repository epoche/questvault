import { describe, expect, it } from 'vitest';
import { createInitialPlayerState } from '../src/core/economy';
import {
  gradeLevelToDifficultyTier,
  instantiateExternalTemplate,
  TAIWAN_EXTERNAL_COURSE_TEMPLATES,
} from '../src/core/externalCourseTemplates';
import { getCollectibleById } from '../src/core/packs';
import { exportPlayerStateJson, importPlayerStateJson } from '../src/core/repository';
import { createMathPlacementSession, submitMathPlacementAnswer } from '../src/subjects/math/mathPlacement';
import {
  generateDynamicMathItem,
  validateMathItemInvariants,
} from '../src/subjects/math/mathGenerator';
import { BUILTIN_MATH_SETS, getMathSetsByTier } from '../src/subjects/math/questSets';
import { GRADE6_MATH_SETS } from '../src/subjects/math/questSetsGrade6';
import { SCIENCE_UNITS_GRADE6 } from '../src/subjects/explore/scienceUnitsGrade6';
import { SOCIAL_UNITS_GRADE6 } from '../src/subjects/explore/socialUnitsGrade6';
import { getScienceUnitsByTier } from '../src/subjects/explore/scienceUnits';
import { getSocialUnitsByTier } from '../src/subjects/explore/socialUnits';

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const tmp = x % y;
    x = y;
    y = tmp;
  }
  return x || 1;
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d += 1) {
    if (n % d === 0) return false;
  }
  return true;
}

function verifyGrade6MathSemantics(id: string, prompt: string, answer: string): string | null {
  switch (id) {
    case 'm-g6-prime-identify': {
      const n = Number(answer);
      return isPrime(n) ? null : `Expected prime, got ${answer}`;
    }
    case 'm-g6-prime-factorize': {
      const m = prompt.match(/of (\d+)\?/);
      if (!m) return `Unmatched prompt: ${prompt}`;
      const target = Number(m[1]);
      const parts = answer.split('×').map((s) => Number(s.trim()));
      const prod = parts.reduce((a, b) => a * b, 1);
      if (prod !== target || !parts.every(isPrime)) {
        return `Invalid prime factorization ${answer} for ${target}`;
      }
      return null;
    }
    case 'm-g6-coprime-check': {
      const m = answer.match(/^(\d+) and (\d+)$/);
      if (!m) return `Bad coprime answer ${answer}`;
      return gcd(Number(m[1]), Number(m[2])) === 1 ? null : `Not coprime: ${answer}`;
    }
    case 'm-g6-gcf-compute': {
      const m = prompt.match(/of (\d+) and (\d+)\?/);
      if (!m) return `Unmatched GCF prompt: ${prompt}`;
      const expected = String(gcd(Number(m[1]), Number(m[2])));
      return answer === expected ? null : `GCF expected ${expected}, got ${answer}`;
    }
    case 'm-g6-lcm-compute': {
      const m = prompt.match(/of (\d+) and (\d+)\?/);
      if (!m) return `Unmatched LCM prompt: ${prompt}`;
      const a = Number(m[1]);
      const b = Number(m[2]);
      const expected = String((a / gcd(a, b)) * b);
      return answer === expected ? null : `LCM expected ${expected}, got ${answer}`;
    }
    case 'm-g6-frac-div-same': {
      const m = prompt.match(/What is (\d+)\/(\d+) ÷ (\d+)\/(\d+)\?/);
      if (!m) return `Unmatched same-denom prompt: ${prompt}`;
      const expected = String(Number(m[1]) / Number(m[3]));
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-frac-div-recip': {
      const m = prompt.match(/What is (\d+)\/(\d+) ÷ (\d+)\/(\d+)/);
      if (!m) return `Unmatched frac-div prompt: ${prompt}`;
      const num = Number(m[1]) * Number(m[4]);
      const den = Number(m[2]) * Number(m[3]);
      const g = gcd(num, den);
      const expected = den / g === 1 ? String(num / g) : `${num / g}/${den / g}`;
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-frac-div-whole': {
      const m = prompt.match(/What is (\d+) ÷ (\d+)\/(\d+)\?/);
      if (!m) return `Unmatched whole-div-frac prompt: ${prompt}`;
      const expected = String((Number(m[1]) * Number(m[3])) / Number(m[2]));
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-dec-div-whole':
    case 'm-g6-dec-div-dec': {
      const m = prompt.match(/What is ([\d.]+) ÷ ([\d.]+)\?/);
      if (!m) return `Unmatched dec-div prompt: ${prompt}`;
      const actual = Number(answer);
      const expected = Number(m[1]) / Number(m[2]);
      return Math.abs(actual - expected) < 1e-9 ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-dec-round-quotient': {
      const m = prompt.match(/of (\d+) ÷ (\d+)/);
      if (!m) return `Unmatched round prompt: ${prompt}`;
      const expected = (Number(m[1]) / Number(m[2])).toFixed(1);
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-ratio-simplify': {
      const m = prompt.match(/ratio (\d+) : (\d+)/);
      if (!m) return `Unmatched ratio prompt: ${prompt}`;
      const a = Number(m[1]);
      const b = Number(m[2]);
      const g = gcd(a, b);
      const expected = `${a / g} : ${b / g}`;
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-ratio-value': {
      const m = prompt.match(/of (\d+) : (\d+)/);
      if (!m) return `Unmatched ratio-value prompt: ${prompt}`;
      const a = Number(m[1]);
      const b = Number(m[2]);
      const g = gcd(a, b);
      const expected = `${a / g}/${b / g}`;
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-proportion-solve': {
      const m = prompt.match(/(\d+) : (\d+) = (\d+) : ___/);
      if (!m) return `Unmatched proportion prompt: ${prompt}`;
      const expected = String((Number(m[2]) * Number(m[3])) / Number(m[1]));
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-circle-circum': {
      const m = prompt.match(/diameter (\d+) cm/);
      if (!m) return `Unmatched circum prompt: ${prompt}`;
      const expected = Math.round(Number(m[1]) * 314) / 100;
      const got = Number(answer.replace(' cm', ''));
      return Math.abs(got - expected) < 1e-9 ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-circle-area': {
      const m = prompt.match(/radius (\d+) cm/);
      if (!m) return `Unmatched circle-area prompt: ${prompt}`;
      const r = Number(m[1]);
      const expected = Math.round(r * r * 314) / 100;
      const got = Number(answer.replace(' cm²', ''));
      return Math.abs(got - expected) < 1e-9 ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-speed-find': {
      const m = prompt.match(/travels (\d+) km in (\d+) hours/);
      if (!m) return `Unmatched speed prompt: ${prompt}`;
      const expected = `${Number(m[1]) / Number(m[2])} km/hr`;
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-speed-convert': {
      const m = prompt.match(/Convert (\d+) km\/hr/);
      if (!m) return `Unmatched convert prompt: ${prompt}`;
      const expected = `${Math.round(Number(m[1]) / 3.6)} m/s`;
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-prism-surface': {
      const m = prompt.match(/(\d+) cm × (\d+) cm × (\d+) cm/);
      if (!m) return `Unmatched SA prompt: ${prompt}`;
      const [l, w, h] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const expected = `${2 * (l * w + l * h + w * h)} cm²`;
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    case 'm-g6-solve-linear': {
      const m = prompt.match(/Solve for x: (\d+)x ([+−]) (\d+) = (\d+)/);
      if (!m) return `Unmatched linear prompt: ${prompt}`;
      const a = Number(m[1]);
      const op = m[2];
      const b = Number(m[3]);
      const c = Number(m[4]);
      const x = Number(answer);
      const lhs = op === '+' ? a * x + b : a * x - b;
      return lhs === c ? null : `LHS ${lhs} != ${c} for x=${x}`;
    }
    case 'm-g6-chicken-rabbit': {
      const m = prompt.match(/has (\d+) chickens and rabbits in all, with (\d+) legs/);
      if (!m) return `Unmatched chicken-rabbit prompt: ${prompt}`;
      const heads = Number(m[1]);
      const legs = Number(m[2]);
      const rabbits = Number(answer.replace(' rabbits', ''));
      const chickens = heads - rabbits;
      return chickens >= 0 && chickens * 2 + rabbits * 4 === legs
        ? null
        : `Bad chicken/rabbit solution: ${answer} for ${heads} heads, ${legs} legs`;
    }
    case 'm-g6-tree-planting': {
      const m = prompt.match(/every (\d+) m along one side of an? (\d+) m road/);
      if (!m) return `Unmatched tree-planting prompt: ${prompt}`;
      const expected = `${Number(m[2]) / Number(m[1]) + 1} trees`;
      return answer === expected ? null : `Expected ${expected}, got ${answer}`;
    }
    default:
      return null;
  }
}

describe('Grade 6 Wave 1 — 5-Grade Architecture, Math G6 (8,000-Seed Fuzz), Explore G6 & OneStudy+ Pairing', () => {
  it('registers 10 Grade 6 Math units (40 unique skills) with valid emblems and unique skillLabels', () => {
    expect(GRADE6_MATH_SETS).toHaveLength(10);
    expect(getMathSetsByTier(5)).toHaveLength(14);
    expect(BUILTIN_MATH_SETS.length).toBeGreaterThanOrEqual(50);

    const allItemIds = new Set<string>();
    const g6SkillLabels = new Set<string>();
    for (const set of BUILTIN_MATH_SETS) {
      expect(getCollectibleById(set.emblemCollectibleId)).toBeDefined();
      for (const item of set.items) {
        expect(allItemIds.has(item.id), `duplicate item id ${item.id}`).toBe(false);
        allItemIds.add(item.id);
        if (set.tier === 5) {
          const labelKey = item.skillLabel.toLowerCase();
          expect(g6SkillLabels.has(labelKey), `duplicate G6 skillLabel ${item.skillLabel}`).toBe(false);
          g6SkillLabels.add(labelKey);
        }
      }
    }
    expect(g6SkillLabels.size).toBe(56);

    // Verify all base Grade 6 items pass invariant checks even before hydration
    for (const set of GRADE6_MATH_SETS) {
      expect(set.tier).toBe(5);
      expect(set.items).toHaveLength(4);
      for (const item of set.items) {
        expect(validateMathItemInvariants(item)).toEqual([]);
      }
    }
  });

  it('fuzz-verifies all 10 Grade 6 Math units × 4 skills × 200 seeds (8,000 items) with reverse arithmetic & anti-spoiler checks', () => {
    let generatedCount = 0;
    const errors: string[] = [];

    for (const set of GRADE6_MATH_SETS) {
      for (const baseItem of set.items) {
        const distinctPrompts = new Set<string>();
        for (let seed = 1; seed <= 200; seed += 1) {
          const item = generateDynamicMathItem(baseItem, mulberry32(seed * 7919 + generatedCount));
          generatedCount += 1;
          distinctPrompts.add(`${item.sprintPrompt}|${item.correctAnswer}`);

          const invErrors = validateMathItemInvariants(item);
          if (invErrors.length > 0) {
            errors.push(`seed ${seed}: ${invErrors.join('; ')}`);
          }

          // Audit #2: ensure no negative or $0 price distractors ever appear
          for (const choice of [
            item.correctAnswer,
            ...item.distractors,
            item.wordProblemAnswer,
            ...item.wordProblemDistractors,
          ]) {
            if (/^\$-|\$0(?:\.00)?$/.test(choice.trim())) {
              errors.push(`seed ${seed} (${item.id}): invalid price choice "${choice}"`);
            }
          }

          // Audit #3: semicircle angle-view must render 180° (never mismatched 150°)
          if (
            item.visual.kind === 'angle-view' &&
            item.visual.label?.includes('1/2') &&
            item.visual.degrees !== 180
          ) {
            errors.push(`seed ${seed} (${item.id}): semicircle visual degrees ${item.visual.degrees} != 180`);
          }

          const semErr = verifyGrade6MathSemantics(item.id, item.sprintPrompt, item.correctAnswer);
          if (semErr) {
            errors.push(`seed ${seed} (${item.id}): ${semErr}`);
          }

          if (errors.length >= 20) break;
        }
        if (errors.length === 0) {
          expect(
            distinctPrompts.size,
            `${baseItem.id} should dynamically vary across seeds`,
          ).toBeGreaterThanOrEqual(3);
        }
      }
    }

    expect(errors).toEqual([]);
    expect(generatedCount).toBe(8000);
  });

  it('supports tier 5 (Grade 6) in repository round-trip, Math Placement, and ExploreLab G6 units', () => {
    const initial = createInitialPlayerState('Chloe');
    const withTier5 = {
      ...initial,
      activeTier: 5 as const,
      subjectTiers: { english: 5 as const, math: 5 as const, chinese: 4 as const },
      subjectBaselineTiers: { math: 5 as const, english: 3 as const },
    };
    const roundTrip = importPlayerStateJson(exportPlayerStateJson(withTier5));
    expect(roundTrip.ok).toBe(true);
    if (roundTrip.ok) {
      expect(roundTrip.state.activeTier).toBe(5);
      expect(roundTrip.state.subjectTiers?.math).toBe(5);
      expect(roundTrip.state.subjectBaselineTiers?.math).toBe(5);
    }

    // Math placement climbs all the way to tier 5 on mastery
    let session = createMathPlacementSession(BUILTIN_MATH_SETS, mulberry32(42));
    while (!session.completed && session.currentQuestion) {
      session = submitMathPlacementAnswer(session, session.currentQuestion.correctAnswer);
    }
    expect(session.recommendedTier).toBe(5);

    // ExploreLab G6 units + Audit #6/#7 anti-spoiler & MOE orthography guards
    expect(SCIENCE_UNITS_GRADE6).toHaveLength(5);
    expect(SOCIAL_UNITS_GRADE6).toHaveLength(5);
    expect(getScienceUnitsByTier(5).length).toBeGreaterThanOrEqual(6);
    expect(getSocialUnitsByTier(5).length).toBeGreaterThanOrEqual(6);
    const simpleMachines = SCIENCE_UNITS_GRADE6.find((u) => u.id === 'sci-g6-simple-machines')!;
    expect(simpleMachines.cards[1].keyPointZhuyin).toContain('ㄑㄧˊ ㄍㄢˇ');
    expect(JSON.stringify(simpleMachines)).not.toContain('法碼');
    expect(JSON.stringify(simpleMachines)).toContain('砝碼');
    const globalSdgs = SOCIAL_UNITS_GRADE6.find((u) => u.id === 'soc-g6-global-sdgs')!;
    expect(globalSdgs.questions[0].visual?.caption).not.toContain('社會');
    expect(globalSdgs.questions[0].visual?.caption).not.toContain('環境');
  });

  it('maps Grade 6 OneStudy+ templates to tier 5 and pairs G6 Math, Science, and Social lessons without hijacking G4/G5 lessons', () => {
    expect(gradeLevelToDifficultyTier('g6-1')).toBe(5);
    expect(gradeLevelToDifficultyTier('g6-2')).toBe(5);

    const player = createInitialPlayerState('Chloe');

    // Audit #5: G4/G5 geology & G5 扇形 must NOT be hijacked to Grade 6 units
    const hanlinSci42 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-hanlin-science-g4-2')!;
    const sci42Track = instantiateExternalTemplate(hanlinSci42, player, '2026-12-28T08:00:00Z');
    expect(sci42Track.lessons.some((l) => l.pairedQuestSetId === 'sci-g6-earth-rocks')).toBe(false);

    const khMath51 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-kanghsuan-math-g5-1')!;
    const math51Track = instantiateExternalTemplate(khMath51, player, '2026-12-28T08:00:00Z');
    const g5SectorLesson = math51Track.lessons.find((l) => l.title.includes('扇形'));
    expect(g5SectorLesson?.pairedQuestSetId).toBe('math-t4-angle-measure');

    // Every publisher's G6-1 & G6-2 Math lessons should achieve 100% QuestVault pairing, mostly to math-g6-*
    const g6MathTemplates = TAIWAN_EXTERNAL_COURSE_TEMPLATES.filter(
      (t) => t.subjectId === 'math' && (t.gradeLevel === 'g6-1' || t.gradeLevel === 'g6-2'),
    );
    expect(g6MathTemplates.length).toBeGreaterThanOrEqual(7);
    for (const tpl of g6MathTemplates) {
      const track = instantiateExternalTemplate(tpl, player, '2026-12-28T08:00:00Z');
      for (const lesson of track.lessons) {
        expect(
          lesson.pairedQuestSetId,
          `${tpl.id} -> ${lesson.title} should have a paired QuestVault Math quest`,
        ).toBeDefined();
      }
      const g6Hits = track.lessons.filter((l) => l.pairedQuestSetId?.startsWith('math-g6-')).length;
      expect(g6Hits, `${tpl.id} should pair predominantly to Grade 6 Math quests`).toBeGreaterThanOrEqual(
        Math.ceil(track.lessons.length * 0.65),
      );
    }

    // Nani G6-1 & G6-2 Social lessons pair directly to dedicated Grade 6 Social units
    const naniSoc61 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-social-g6-1')!;
    const soc61Track = instantiateExternalTemplate(naniSoc61, player, '2026-12-28T08:00:00Z');
    expect(soc61Track.lessons[0]?.pairedQuestSetId).toBe('soc-g6-japanese-era');
    expect(soc61Track.lessons[2]?.pairedQuestSetId).toBe('soc-g6-postwar-economy');

    const naniSoc62 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-social-g6-2')!;
    const soc62Track = instantiateExternalTemplate(naniSoc62, player, '2026-12-28T08:00:00Z');
    expect(soc62Track.lessons[0]?.pairedQuestSetId).toBe('soc-g6-world-cultures');
    expect(soc62Track.lessons[1]?.pairedQuestSetId).toBe('soc-g6-tech-media');
    expect(soc62Track.lessons[2]?.pairedQuestSetId).toBe('soc-g6-global-sdgs');

    // Nani G6-1 & G6-2 Science lessons pair directly to Grade 6 Science units
    const naniSci61 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-science-g6-1')!;
    const sci61Track = instantiateExternalTemplate(naniSci61, player, '2026-12-28T08:00:00Z');
    expect(sci61Track.lessons[0]?.pairedQuestSetId).toBe('sci-g6-weather-fronts');
    expect(sci61Track.lessons[2]?.pairedQuestSetId).toBe('sci-g6-earth-rocks');
    expect(sci61Track.lessons[3]?.pairedQuestSetId).toBe('sci-g6-electromagnet');

    const naniSci62 = TAIWAN_EXTERNAL_COURSE_TEMPLATES.find((t) => t.id === 'os115-nani-science-g6-2')!;
    const sci62Track = instantiateExternalTemplate(naniSci62, player, '2026-12-28T08:00:00Z');
    expect(sci62Track.lessons[0]?.pairedQuestSetId).toBe('sci-g6-simple-machines');
    expect(sci62Track.lessons[1]?.pairedQuestSetId).toBe('sci-g6-ecosystems-earth');
    expect(sci62Track.lessons[2]?.pairedQuestSetId).toBe('sci-g6-ecosystems-earth');
  });
});
