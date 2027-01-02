import type { DifficultyTier } from '../../core/types';

export type BarModelKind =
  | 'bm-mult-add'
  | 'bm-mult-sub'
  | 'bm-add-div'
  | 'bm-sub-div'
  | 'bm-compare-mult-sum'
  | 'bm-compare-diff-sum'
  | 'bm-rect-perimeter-side'
  | 'bm-fraction-of-set'
  | 'bm-before-after-invariant'
  | 'bm-timss-reasoning';

export interface BarModelSpec {
  layout: 'part-whole' | 'comparison' | 'equal-groups' | 'perimeter' | 'fraction-bar';
  totalLabel: string;
  totalValue: string;
  totalHidden?: boolean;
  segments: { label: string; value: string; color: string; hidden?: boolean; widthRatio?: number }[];
  secondaryRow?: {
    title: string;
    segments: { label: string; value: string; color: string; hidden?: boolean; widthRatio?: number }[];
  };
}

export interface BarModelQuestion {
  id: string;
  modelId: BarModelKind;
  tier: DifficultyTier;
  title: string;
  storyPrompt: string;
  storyPromptZh: string;
  step1Question: string;
  step1QuestionZh: string;
  step1Equation: string;
  step1Answer: number;
  step2Equation: string;
  correctAnswer: number;
  unit: string;
  choices: string[];
  correctChoice: string;
  explanation: string;
  explanationZh: string;
  visual: BarModelSpec;
}

export interface BarModelUnitMeta {
  id: BarModelKind;
  tier: DifficultyTier;
  title: string;
  subtitle: string;
  ccssTag: string;
  emblemCollectibleId: string;
  accentHex: string;
  bgHex: string;
}

export const BAR_MODEL_UNITS: BarModelUnitMeta[] = [
  {
    id: 'bm-mult-add',
    tier: 1,
    title: 'Groups + Extras',
    subtitle: 'Multiply equal groups, then add leftover items',
    ccssTag: '4.OA.A.3',
    emblemCollectibleId: 'sweet-boba-bear',
    accentHex: '#2563EB',
    bgHex: '#EFF6FF',
  },
  {
    id: 'bm-mult-sub',
    tier: 1,
    title: 'Shopping & Change',
    subtitle: 'Find total cost of equal items, then subtract from budget',
    ccssTag: '4.OA.A.3',
    emblemCollectibleId: 'sweet-honey-toast',
    accentHex: '#059669',
    bgHex: '#ECFDF5',
  },
  {
    id: 'bm-add-div',
    tier: 2,
    title: 'Combine & Share Equally',
    subtitle: 'Add two collections together, then divide into equal bags',
    ccssTag: '4.OA.A.3',
    emblemCollectibleId: 'critter-sprout-bunny',
    accentHex: '#DB2777',
    bgHex: '#FDF2F8',
  },
  {
    id: 'bm-sub-div',
    tier: 2,
    title: 'Keep Some, Split the Rest',
    subtitle: 'Subtract what you keep, then share the remainder equally',
    ccssTag: '4.OA.A.3',
    emblemCollectibleId: 'critter-red-panda',
    accentHex: '#EA580C',
    bgHex: '#FFF7ED',
  },
  {
    id: 'bm-compare-mult-sum',
    tier: 3,
    title: 'Times-As-Many Total',
    subtitle: 'Use a multiplicative comparison bar to find the combined total',
    ccssTag: '4.OA.A.2',
    emblemCollectibleId: 'critter-crystal-fox',
    accentHex: '#7C3AED',
    bgHex: '#F5F3FF',
  },
  {
    id: 'bm-compare-diff-sum',
    tier: 3,
    title: 'More-Than Comparison',
    subtitle: 'Find the larger bar first, then add both bars together',
    ccssTag: '4.OA.A.3',
    emblemCollectibleId: 'space-astro-corgi',
    accentHex: '#0891B2',
    bgHex: '#ECFEFF',
  },
  {
    id: 'bm-rect-perimeter-side',
    tier: 4,
    title: 'Perimeter Reverse Width',
    subtitle: 'Subtract both lengths from perimeter, then divide by 2',
    ccssTag: '4.MD.A.3',
    emblemCollectibleId: 'critter-moon-owl',
    accentHex: '#4F46E5',
    bgHex: '#EEF2FF',
  },
  {
    id: 'bm-fraction-of-set',
    tier: 4,
    title: 'Fraction Used & Left Over',
    subtitle: 'Split the bar into equal fractional units to find what remains',
    ccssTag: '4.NF.B.4',
    emblemCollectibleId: 'space-saturn-cat',
    accentHex: '#D97706',
    bgHex: '#FFFBEB',
  },
  {
    id: 'bm-before-after-invariant',
    tier: 4,
    title: 'Before-After Transfer Invariant',
    subtitle: 'Singapore Math: internal transfers keep the total unchanged—work backward from the After bar!',
    ccssTag: '5.OA.A.2',
    emblemCollectibleId: 'twwl-blue-magpie',
    accentHex: '#0F766E',
    bgHex: '#F0FDFA',
  },
  {
    id: 'bm-timss-reasoning',
    tier: 5,
    title: 'TIMSS Non-Routine Reasoning',
    subtitle: 'Filter out extra distractor facts and verify multi-step reasoning cleanly',
    ccssTag: '6.EE.B.7',
    emblemCollectibleId: 'twwl-black-bear',
    accentHex: '#9333EA',
    bgHex: '#FAF5FF',
  },
];

function pickInt(min: number, max: number, rng: () => number): number {
  const r = Math.max(0, Math.min(0.999999, rng()));
  return min + Math.floor(r * (max - min + 1));
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.max(0, Math.min(0.999999, rng())) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatNum(n: number): string {
  return n.toLocaleString('en-US');
}

function buildChoiceStrings(
  answer: number,
  unit: string,
  distractors: number[],
  rng: () => number,
): { choices: string[]; correctChoice: string } {
  const fmt = (n: number) => (unit === '$' ? `$${formatNum(n)}` : `${formatNum(n)} ${unit}`);
  const nums = new Set<number>([answer]);
  for (const d of distractors) {
    if (nums.size >= 4) break;
    if (Number.isInteger(d) && d > 0 && d !== answer) nums.add(d);
  }
  let step = 2;
  while (nums.size < 4) {
    if (answer + step > 0) nums.add(answer + step);
    if (nums.size < 4 && answer - step > 0) nums.add(answer - step);
    step += 3;
  }
  return {
    choices: shuffle(Array.from(nums).map(fmt), rng),
    correctChoice: fmt(answer),
  };
}

export function generateBarModelQuestion(
  modelId: BarModelKind,
  seq: number,
  rng: () => number = Math.random,
): BarModelQuestion {
  switch (modelId) {
    case 'bm-mult-add': {
      const boxes = pickInt(3, 6, rng);
      const perBox = pickInt(6, 12, rng);
      const extra = pickInt(4, 15, rng);
      const step1 = boxes * perBox;
      const ans = step1 + extra;
      const theme = [
        {
          unit: 'stickers',
          unitZh: '張貼紙',
          container: 'Pack',
          totalLabel: 'Total Stickers',
          prompt: `Chloe buys ${boxes} packs of star stickers with ${perBox} stickers in each pack. She also finds ${extra} loose stickers in her desk. How many stickers does she have in all?`,
          promptZh: `小可買了 ${boxes} 包星星貼紙，每包有 ${perBox} 張，另外在書桌裡又找到 ${extra} 張零散的貼紙。請問她一共有幾張貼紙？`,
          step1Q: `Step 1: Find stickers in the ${boxes} packs (${boxes} × ${perBox})`,
          step1QZh: `第一步：先算出 ${boxes} 包貼紙共有幾張（${boxes} × ${perBox}）`,
        },
        {
          unit: 'mochi',
          unitZh: '顆麻糬',
          container: 'Box',
          totalLabel: 'Total Mochi',
          prompt: `A Taiwan night market stall packs ${boxes} gift boxes with ${perBox} strawberry mochi in each box, plus ${extra} extra mochi on a tray. How many mochi are there altogether?`,
          promptZh: `台灣夜市攤位裝了 ${boxes} 盒草莓麻糬禮盒，每盒有 ${perBox} 顆，托盤上還有多出來的 ${extra} 顆。請問合起來一共有幾顆麻糬？`,
          step1Q: `Step 1: Find mochi in the ${boxes} boxes (${boxes} × ${perBox})`,
          step1QZh: `第一步：先算出 ${boxes} 盒禮盒裡共有幾顆麻糬（${boxes} × ${perBox}）`,
        },
        {
          unit: 'shells',
          unitZh: '顆貝殼',
          container: 'Jar',
          totalLabel: 'Total Shells',
          prompt: `Leo fills ${boxes} beach jars with ${perBox} shiny shells in each jar and keeps ${extra} more shells in his pocket. How many shells did Leo collect in all?`,
          promptZh: `小宇把海邊撿到的貝殼裝進 ${boxes} 個玻璃罐，每罐裝 ${perBox} 顆，口袋裡還留著 ${extra} 顆。請問小宇總共蒐集了幾顆貝殼？`,
          step1Q: `Step 1: Find shells in the ${boxes} jars (${boxes} × ${perBox})`,
          step1QZh: `第一步：先算出 ${boxes} 個罐子裡共有幾顆貝殼（${boxes} × ${perBox}）`,
        },
      ][Math.abs(seq) % 3];
      const { choices, correctChoice } = buildChoiceStrings(
        ans,
        theme.unit,
        [step1, boxes + perBox + extra, step1 - extra, ans + perBox],
        rng,
      );
      return {
        id: `bm-ma-${seq}-${boxes}-${perBox}-${extra}`,
        modelId,
        tier: 1,
        title: 'Groups + Extras',
        storyPrompt: theme.prompt,
        storyPromptZh: theme.promptZh,
        step1Question: theme.step1Q,
        step1QuestionZh: theme.step1QZh,
        step1Equation: `${boxes} × ${perBox} = ${step1}`,
        step1Answer: step1,
        step2Equation: `${step1} + ${extra} = ${ans}`,
        correctAnswer: ans,
        unit: theme.unit,
        choices,
        correctChoice,
        explanation: `First multiply the equal groups: ${boxes} × ${perBox} = ${step1}. Then add the extra ${theme.unit}: ${step1} + ${extra} = ${ans} ${theme.unit}.`,
        explanationZh: `先算整組共有多少：${boxes} × ${perBox} = ${step1}，再加上零散的 ${extra}：${step1} + ${extra} = ${ans} ${theme.unitZh}。`,
        visual: {
          layout: 'part-whole',
          totalLabel: theme.totalLabel,
          totalValue: `${ans}`,
          totalHidden: true,
          segments: [
            ...Array.from({ length: boxes }, (_, i) => ({
              label: `${theme.container} ${i + 1}`,
              value: `${perBox}`,
              color: '#3B82F6',
            })),
            { label: 'Extra', value: `${extra}`, color: '#F59E0B' },
          ],
        },
      };
    }

    case 'bm-mult-sub': {
      const qty = pickInt(3, 6, rng);
      const price = pickInt(4, 9, rng);
      const spent = qty * price;
      const change = pickInt(6, 28, rng);
      const budget = spent + change;
      const theme = [
        {
          itemLabel: 'Book',
          prompt: `Maya brings $${budget} to the book fair. She buys ${qty} graphic novels that cost $${price} each. How much money does she have left?`,
          promptZh: `小美帶了 ${budget} 元去書展，買了 ${qty} 本每本 ${price} 元的漫畫書。請問她還剩下多少元？`,
          step1Q: `Step 1: Find the cost of ${qty} books (${qty} × $${price})`,
          step1QZh: `第一步：先算出買 ${qty} 本書共花多少元（${qty} × ${price}）`,
        },
        {
          itemLabel: 'Boba',
          prompt: `Chloe has $${budget} at the boba café. She buys ${qty} brown-sugar boba drinks for her friends at $${price} each. How much money is left?`,
          promptZh: `小可帶了 ${budget} 元去飲料店，請朋友喝 ${qty} 杯每杯 ${price} 元的黑糖珍珠鮮奶。請問還剩下多少元？`,
          step1Q: `Step 1: Find the cost of ${qty} drinks (${qty} × $${price})`,
          step1QZh: `第一步：先算出買 ${qty} 杯飲料共花多少元（${qty} × ${price}）`,
        },
        {
          itemLabel: 'Pack',
          prompt: `Owen brings $${budget} to the stationery shop and buys ${qty} watercolor pen packs at $${price} each. How much change does he get back?`,
          promptZh: `小歐帶了 ${budget} 元到文具店，買了 ${qty} 組每組 ${price} 元的水彩筆。請問老闆要找回多少元？`,
          step1Q: `Step 1: Find the cost of ${qty} packs (${qty} × $${price})`,
          step1QZh: `第一步：先算出買 ${qty} 組水彩筆共花多少元（${qty} × ${price}）`,
        },
      ][Math.abs(seq) % 3];
      const { choices, correctChoice } = buildChoiceStrings(
        change,
        '$',
        [spent, budget - price, change + price, Math.max(1, change - qty)],
        rng,
      );
      return {
        id: `bm-ms-${seq}-${qty}-${price}-${budget}`,
        modelId,
        tier: 1,
        title: 'Shopping & Change',
        storyPrompt: theme.prompt,
        storyPromptZh: theme.promptZh,
        step1Question: theme.step1Q,
        step1QuestionZh: theme.step1QZh,
        step1Equation: `${qty} × $${price} = $${spent}`,
        step1Answer: spent,
        step2Equation: `$${budget} − $${spent} = $${change}`,
        correctAnswer: change,
        unit: '$',
        choices,
        correctChoice,
        explanation: `First find the total cost: ${qty} × $${price} = $${spent}. Then subtract from $${budget}: $${budget} − $${spent} = $${change} left.`,
        explanationZh: `先算花掉的總金額：${qty} × ${price} = ${spent} 元，再用原來的錢減去花費：${budget} − ${spent} = ${change} 元。`,
        visual: {
          layout: 'part-whole',
          totalLabel: 'Starting Budget',
          totalValue: `$${budget}`,
          segments: [
            ...Array.from({ length: qty }, (_, i) => ({
              label: `${theme.itemLabel} ${i + 1}`,
              value: `$${price}`,
              color: '#10B981',
            })),
            { label: 'Money Left', value: `$${change}`, color: '#F59E0B', hidden: true },
          ],
        },
      };
    }

    case 'bm-add-div': {
      const bags = pickInt(3, 6, rng);
      const each = pickInt(6, 14, rng);
      const total = bags * each;
      const day1 = pickInt(Math.max(5, Math.floor(total * 0.3)), Math.floor(total * 0.65), rng);
      const day2 = total - day1;
      const { choices, correctChoice } = buildChoiceStrings(
        each,
        'strawberries',
        [total, each + 2, Math.max(2, each - 2), each + bags],
        rng,
      );
      return {
        id: `bm-ad-${seq}-${day1}-${day2}-${bags}`,
        modelId,
        tier: 2,
        title: 'Combine & Share Equally',
        storyPrompt: `Lily picks ${day1} strawberries on Saturday and ${day2} strawberries on Sunday. She shares all of them equally into ${bags} gift bags. How many strawberries go in each bag?`,
        storyPromptZh: `小莉星期六採了 ${day1} 顆大湖草莓，星期日又採了 ${day2} 顆，她把全部草莓平分裝進 ${bags} 個禮袋。請問每個禮袋有幾顆草莓？`,
        step1Question: `Step 1: Add both days (${day1} + ${day2})`,
        step1QuestionZh: `第一步：先把兩天採到的草莓合起來（${day1} + ${day2}）`,
        step1Equation: `${day1} + ${day2} = ${total}`,
        step1Answer: total,
        step2Equation: `${total} ÷ ${bags} = ${each}`,
        correctAnswer: each,
        unit: 'strawberries',
        choices,
        correctChoice,
        explanation: `First find the combined total: ${day1} + ${day2} = ${total} strawberries. Then divide equally into ${bags} bags: ${total} ÷ ${bags} = ${each} strawberries per bag.`,
        explanationZh: `先求兩天總數：${day1} + ${day2} = ${total} 顆，再平分裝進 ${bags} 袋：${total} ÷ ${bags} = ${each} 顆。`,
        visual: {
          layout: 'part-whole',
          totalLabel: 'Combined Total',
          totalValue: `${total}`,
          totalHidden: true,
          segments: [
            { label: 'Saturday', value: `${day1}`, color: '#EC4899' },
            { label: 'Sunday', value: `${day2}`, color: '#8B5CF6' },
          ],
          secondaryRow: {
            title: `Split into ${bags} Equal Bags`,
            segments: Array.from({ length: bags }, (_, i) => ({
              label: `Bag ${i + 1}`,
              value: `${each}`,
              color: '#10B981',
              hidden: true,
            })),
          },
        },
      };
    }

    case 'bm-sub-div': {
      const friends = pickInt(3, 6, rng);
      const each = pickInt(5, 12, rng);
      const shared = friends * each;
      const kept = pickInt(8, 20, rng);
      const total = shared + kept;
      const { choices, correctChoice } = buildChoiceStrings(
        each,
        'beads',
        [shared, each + 2, Math.max(2, each - 2), Math.floor(total / friends)],
        rng,
      );
      return {
        id: `bm-sd-${seq}-${total}-${kept}-${friends}`,
        modelId,
        tier: 2,
        title: 'Keep Some, Split the Rest',
        storyPrompt: `Zoe has ${total} pastel bracelet beads. She keeps ${kept} beads for herself and splits the remaining beads equally among ${friends} friends. How many beads does each friend get?`,
        storyPromptZh: `小柔有 ${total} 顆粉彩串珠，她先留下 ${kept} 顆給自己，剩下的平分給 ${friends} 位好朋友。請問每位朋友分到幾顆串珠？`,
        step1Question: `Step 1: Subtract the beads Zoe keeps (${total} − ${kept})`,
        step1QuestionZh: `第一步：先扣掉自己留下的串珠（${total} − ${kept}）`,
        step1Equation: `${total} − ${kept} = ${shared}`,
        step1Answer: shared,
        step2Equation: `${shared} ÷ ${friends} = ${each}`,
        correctAnswer: each,
        unit: 'beads',
        choices,
        correctChoice,
        explanation: `First subtract what Zoe keeps: ${total} − ${kept} = ${shared} beads left to share. Then divide among ${friends} friends: ${shared} ÷ ${friends} = ${each} beads each.`,
        explanationZh: `先算出剩下的數量：${total} − ${kept} = ${shared} 顆，再平分給 ${friends} 人：${shared} ÷ ${friends} = ${each} 顆。`,
        visual: {
          layout: 'part-whole',
          totalLabel: 'All Beads',
          totalValue: `${total}`,
          segments: [
            { label: 'Kept', value: `${kept}`, color: '#F97316' },
            ...Array.from({ length: friends }, (_, i) => ({
              label: `Friend ${i + 1}`,
              value: `${each}`,
              color: '#3B82F6',
              hidden: true,
            })),
          ],
        },
      };
    }

    case 'bm-compare-mult-sum': {
      const base = pickInt(6, 15, rng);
      const mult = pickInt(3, 5, rng);
      const bigger = base * mult;
      const ans = base + bigger;
      const { choices, correctChoice } = buildChoiceStrings(
        ans,
        'cards',
        [bigger, base + mult, bigger - base, ans + base],
        rng,
      );
      return {
        id: `bm-cms-${seq}-${base}-${mult}`,
        modelId,
        tier: 3,
        title: 'Times-As-Many Total',
        storyPrompt: `Nora collected ${base} critter cards. Her older sister collected ${mult} times as many cards as Nora. How many cards did the two sisters collect altogether?`,
        storyPromptZh: `【基準量與比較量】諾拉蒐集了 ${base} 張動物圖鑑卡，姊姊蒐集的張數是諾拉的 ${mult} 倍。請問姊妹兩人合起來共有幾張動物圖鑑卡？`,
        step1Question: `Step 1: Find the sister's cards (${base} × ${mult})`,
        step1QuestionZh: `第一步：把諾拉當作基準量 1 份，先算姊姊的張數（${base} × ${mult}）`,
        step1Equation: `${base} × ${mult} = ${bigger}`,
        step1Answer: bigger,
        step2Equation: `${base} + ${bigger} = ${ans}`,
        correctAnswer: ans,
        unit: 'cards',
        choices,
        correctChoice,
        explanation: `First find the sister's total: ${base} × ${mult} = ${bigger} cards. Then add Nora's ${base} cards: ${base} + ${bigger} = ${ans} cards altogether.`,
        explanationZh: `姊姊是基準量的 ${mult} 倍：${base} × ${mult} = ${bigger} 張；兩人母子和共 ${base} + ${bigger} = ${ans} 張（也可算 ${base} × (1 + ${mult})）。`,
        visual: {
          layout: 'comparison',
          totalLabel: 'Both Sisters Total',
          totalValue: `${ans}`,
          totalHidden: true,
          segments: [{ label: 'Nora (1 unit)', value: `${base}`, color: '#7C3AED', widthRatio: 1 / mult }],
          secondaryRow: {
            title: `Sister (${mult}× as many)`,
            segments: Array.from({ length: mult }, (_, i) => ({
              label: `Unit ${i + 1}`,
              value: `${base}`,
              color: '#A855F7',
              widthRatio: 1 / mult,
            })),
          },
        },
      };
    }

    case 'bm-compare-diff-sum': {
      const teamA = pickInt(18, 45, rng);
      const more = pickInt(7, 19, rng);
      const teamB = teamA + more;
      const ans = teamA + teamB;
      const { choices, correctChoice } = buildChoiceStrings(
        ans,
        'points',
        [teamB, teamA + more + more, ans + more, teamA * 2],
        rng,
      );
      return {
        id: `bm-cds-${seq}-${teamA}-${more}`,
        modelId,
        tier: 3,
        title: 'More-Than Comparison',
        storyPrompt: `In a trivia match, the Blue Team scored ${teamA} points. The Gold Team scored ${more} more points than the Blue Team. How many points did both teams score in total?`,
        storyPromptZh: `機智問答比賽中，藍隊得到 ${teamA} 分，金隊比藍隊多得 ${more} 分。請問兩隊合起來總共得到幾分？`,
        step1Question: `Step 1: Find the Gold Team's score (${teamA} + ${more})`,
        step1QuestionZh: `第一步：先算出金隊的分數（${teamA} + ${more}）`,
        step1Equation: `${teamA} + ${more} = ${teamB}`,
        step1Answer: teamB,
        step2Equation: `${teamA} + ${teamB} = ${ans}`,
        correctAnswer: ans,
        unit: 'points',
        choices,
        correctChoice,
        explanation: `First find the Gold Team's score: ${teamA} + ${more} = ${teamB} points. Then add both teams together: ${teamA} + ${teamB} = ${ans} points.`,
        explanationZh: `先算金隊分數：${teamA} + ${more} = ${teamB} 分，再把兩隊加總：${teamA} + ${teamB} = ${ans} 分。`,
        visual: {
          layout: 'comparison',
          totalLabel: 'Both Teams Total',
          totalValue: `${ans}`,
          totalHidden: true,
          segments: [{ label: 'Blue Team', value: `${teamA}`, color: '#0284C7', widthRatio: 0.7 }],
          secondaryRow: {
            title: 'Gold Team',
            segments: [
              { label: 'Same as Blue', value: `${teamA}`, color: '#F59E0B', widthRatio: 0.7 },
              { label: 'Extra', value: `+${more}`, color: '#FB923C', widthRatio: 0.3 },
            ],
          },
        },
      };
    }

    case 'bm-rect-perimeter-side': {
      const length = pickInt(11, 22, rng);
      const width = pickInt(5, length - 2, rng);
      const twoLengths = length * 2;
      const perimeter = twoLengths + width * 2;
      const { choices, correctChoice } = buildChoiceStrings(
        width,
        'ft',
        [width * 2, perimeter - length, length - width, width + 3],
        rng,
      );
      return {
        id: `bm-rp-${seq}-${length}-${width}`,
        modelId,
        tier: 4,
        title: 'Perimeter Reverse Width',
        storyPrompt: `A rectangular school garden has a total perimeter of ${perimeter} feet. Each of its two long sides measures ${length} feet. What is the width of one short side?`,
        storyPromptZh: `一座長方形校園花圃的周長是 ${perimeter} 英尺（ft），已知它的長邊各是 ${length} 英尺。請問這座花圃的寬邊是多少英尺？`,
        step1Question: `Step 1: Subtract both long sides (${perimeter} − 2 × ${length})`,
        step1QuestionZh: `第一步：從周長扣掉兩條長邊（${perimeter} − 2 × ${length}），再除以 2`,
        step1Equation: `${perimeter} − ${twoLengths} = ${width * 2}`,
        step1Answer: width * 2,
        step2Equation: `${width * 2} ÷ 2 = ${width}`,
        correctAnswer: width,
        unit: 'ft',
        choices,
        correctChoice,
        explanation: `The two long sides use ${length} + ${length} = ${twoLengths} ft, leaving ${perimeter} − ${twoLengths} = ${width * 2} ft for the two widths. Divide by 2: ${width * 2} ÷ 2 = ${width} ft.`,
        explanationZh: `兩條長邊共 ${length} × 2 = ${twoLengths} ft，剩下 ${perimeter} − ${twoLengths} = ${width * 2} ft 給兩條寬邊，除以 2 得寬邊為 ${width} ft。`,
        visual: {
          layout: 'perimeter',
          totalLabel: 'Perimeter',
          totalValue: `${perimeter} ft`,
          segments: [
            { label: 'Length', value: `${length} ft`, color: '#4F46E5' },
            { label: 'Length', value: `${length} ft`, color: '#4F46E5' },
            { label: 'Width', value: `${width} ft`, color: '#10B981', hidden: true },
            { label: 'Width', value: `${width} ft`, color: '#10B981', hidden: true },
          ],
        },
      };
    }

    case 'bm-fraction-of-set': {
      const denom = pickInt(4, 6, rng);
      const unitVal = pickInt(4, 9, rng);
      const total = denom * unitVal;
      const numer = pickInt(1, denom - 2, rng);
      const used = numer * unitVal;
      const left = total - used;
      const { choices, correctChoice } = buildChoiceStrings(
        left,
        'pearls',
        [used, unitVal, left + unitVal, Math.max(2, left - unitVal)],
        rng,
      );
      return {
        id: `bm-fs-${seq}-${total}-${numer}-${denom}`,
        modelId,
        tier: 4,
        title: 'Fraction Used & Left Over',
        storyPrompt: `A boba shop makes ${total} brown-sugar pearls. They use ${numer}/${denom} of the pearls for morning orders. How many pearls are left for the afternoon?`,
        storyPromptZh: `【分數與剩餘量】珍奶店煮了 ${total} 顆黑糖珍珠，早上訂單用掉了全部的 ${numer}/${denom}。請問下午還剩下幾顆珍珠？`,
        step1Question: `Step 1: Find 1/${denom} of ${total} (${total} ÷ ${denom}), then multiply by ${numer}`,
        step1QuestionZh: `第一步：先算出 1 份（${total} ÷ ${denom}），再算出用掉的 ${numer} 份或剩下的份數`,
        step1Equation: `(${total} ÷ ${denom}) × ${numer} = ${used}`,
        step1Answer: used,
        step2Equation: `${total} − ${used} = ${left}`,
        correctAnswer: left,
        unit: 'pearls',
        choices,
        correctChoice,
        explanation: `Each 1/${denom} unit equals ${total} ÷ ${denom} = ${unitVal} pearls. Morning orders used ${numer} ${numer === 1 ? 'unit' : 'units'} = ${used} pearls, leaving ${total} − ${used} = ${left} pearls.`,
        explanationZh: `每 1/${denom} 份是 ${total} ÷ ${denom} = ${unitVal} 顆，早上用掉 ${numer} 份共 ${used} 顆，還剩下 ${total} − ${used} = ${left} 顆珍珠。`,
        visual: {
          layout: 'fraction-bar',
          totalLabel: 'All Pearls',
          totalValue: `${total}`,
          segments: Array.from({ length: denom }, (_, i) => ({
            label: i < numer ? 'Used' : 'Left',
            value: `${unitVal}`,
            color: i < numer ? '#D97706' : '#10B981',
            hidden: true,
          })),
        },
      };
    }

    case 'bm-before-after-invariant': {
      const mult = pickInt(2, 3, rng);
      const unitVal = pickInt(12, 24, rng);
      const total = (mult + 1) * unitVal;
      const transfer = pickInt(4, unitVal - 4, rng);
      const mayaAfter = mult * unitVal;
      const mayaBefore = mayaAfter + transfer;
      const { choices, correctChoice } = buildChoiceStrings(
        mayaBefore,
        'cards',
        [mayaAfter, mayaAfter - transfer, unitVal + transfer, total - transfer],
        rng,
      );
      return {
        id: `bm-bai-${seq}-${total}-${mult}-${transfer}`,
        modelId,
        tier: 4,
        title: 'Before-After Transfer Invariant',
        storyPrompt: `Maya and Leo have ${total} collectible cards altogether. After Maya gives ${transfer} cards to Leo, Maya now has ${mult} times as many cards as Leo. How many cards did Maya have AT FIRST?`,
        storyPromptZh: `【前後總和不變】小美與阿明兩人共有 ${total} 張圖鑑卡。小美給阿明 ${transfer} 張後，小美的張數剛好是阿明的 ${mult} 倍。請問小美「原本」有幾張圖鑑卡？`,
        step1Question: `Step 1 (Total Unchanged): Divide ${total} into ${mult + 1} equal After units to find Maya's After count`,
        step1QuestionZh: `第一步（內部轉移總和不變）：先算後來 1 份 = ${total} ÷ ${mult + 1}，再算小美後來有幾張`,
        step1Equation: `(${total} ÷ ${mult + 1}) × ${mult} = ${mayaAfter}`,
        step1Answer: mayaAfter,
        step2Equation: `${mayaAfter} + ${transfer} = ${mayaBefore}`,
        correctAnswer: mayaBefore,
        unit: 'cards',
        choices,
        correctChoice,
        explanation: `Internal transfers never change the total (${total}). After the transfer, ${mult + 1} units = ${total}, so 1 unit = ${unitVal} and Maya has ${mayaAfter} cards. Working backward before giving ${transfer} away: ${mayaAfter} + ${transfer} = ${mayaBefore} cards!`,
        explanationZh: `兩人互相給卡時「總數 ${total} 張不變」！後來總共分成 ${mult + 1} 份，每份 ${unitVal} 張，所以小美後來有 ${mayaAfter} 張；倒推回還沒給出 ${transfer} 張之前：${mayaAfter} + ${transfer} = ${mayaBefore} 張！`,
        visual: {
          layout: 'comparison',
          totalLabel: 'Invariant Total',
          totalValue: `${total} cards`,
          segments: Array.from({ length: mult }, (_, i) => ({
            label: i === 0 ? 'Maya (After)' : '1 unit',
            value: `${unitVal}`,
            color: '#0F766E',
            hidden: true,
          })),
          secondaryRow: {
            title: 'Leo (After)',
            segments: [
              {
                label: '1 unit',
                value: `${unitVal}`,
                color: '#F59E0B',
                hidden: true,
                widthRatio: 1 / mult,
              },
            ],
          },
        },
      };
    }

    case 'bm-timss-reasoning': {
      const useAgeInvariant = seq % 2 === 0;
      if (useAgeInvariant) {
        const targetMult = pickInt(2, 3, rng);
        const kidFuture = pickInt(12, 18, rng);
        const momFuture = targetMult * kidFuture;
        const ageGap = momFuture - kidFuture;
        const years = pickInt(3, 8, rng);
        const kidNow = kidFuture - years;
        const momNow = momFuture - years;
        const extraBooks = pickInt(14, 28, rng);
        const { choices, correctChoice } = buildChoiceStrings(
          years,
          'years',
          [kidFuture, years + 2, Math.max(1, years - 2), ageGap],
          rng,
        );
        return {
          id: `bm-timss-age-${seq}-${momNow}-${kidNow}-${targetMult}`,
          modelId,
          tier: 5,
          title: 'TIMSS Non-Routine Reasoning',
          storyPrompt: `Today Mom is ${momNow} years old, Maya is ${kidNow} years old, and Maya owns ${extraBooks} storybooks. In how many years will Mom be ${targetMult} times as old as Maya?`,
          storyPromptZh: `【TIMSS 推理＋多餘條件】今年媽媽 ${momNow} 歲、小美 ${kidNow} 歲，小美書架上有 ${extraBooks} 本故事書。請問「幾年後」媽媽的年齡剛好是小美的 ${targetMult} 倍？`,
          step1Question: `Step 1 (Ignore extra books! Age gap stays constant): Find Mom − Maya = ${momNow} − ${kidNow}`,
          step1QuestionZh: `第一步（剔除多餘條件「故事書」！年齡差永遠不變）：先算兩人年齡差 ${momNow} − ${kidNow}`,
          step1Equation: `${momNow} − ${kidNow} = ${ageGap}`,
          step1Answer: ageGap,
          step2Equation: `(${ageGap} ÷ ${targetMult - 1}) − ${kidNow} = ${years}`,
          correctAnswer: years,
          unit: 'years',
          choices,
          correctChoice,
          explanation: `The ${extraBooks} storybooks are extra distractor data. Their age gap (${ageGap} years) never changes! When Mom is ${targetMult}× Maya's age, ${targetMult - 1} ${targetMult - 1 === 1 ? 'unit' : 'units'} = ${ageGap}, so Maya will be ${kidFuture} (${kidFuture} − ${kidNow} = ${years} years from now).`,
          explanationZh: `${extraBooks} 本書是干擾的多餘條件！兩人年齡差永遠是 ${ageGap} 歲，當媽媽是小美 ${targetMult} 倍時，相差 ${targetMult - 1} 份 = ${ageGap} 歲，小美那時為 ${kidFuture} 歲，所以是 ${kidFuture} − ${kidNow} = ${years} 年後！`,
          visual: {
            layout: 'part-whole',
            totalLabel: 'Mom (Future Age)',
            totalValue: `${momFuture} yrs`,
            totalHidden: true,
            segments: [
              {
                label: 'Maya (Future)',
                value: `${kidFuture}`,
                color: '#9333EA',
                hidden: true,
                widthRatio: 1 / targetMult,
              },
              {
                label: 'Constant Age Gap',
                value: `${ageGap}`,
                color: '#EC4899',
                hidden: true,
                widthRatio: (targetMult - 1) / targetMult,
              },
            ],
          },
        };
      }

      const boxes = pickInt(4, 7, rng);
      const perBox = pickInt(12, 18, rng);
      const totalMags = boxes * perBox;
      const sold = pickInt(15, totalMags - 12, rng);
      const left = totalMags - sold;
      const extraBookmarks = pickInt(20, 45, rng);
      const { choices, correctChoice } = buildChoiceStrings(
        left,
        'magazines',
        [left + extraBookmarks, totalMags, sold, left + perBox],
        rng,
      );
      return {
        id: `bm-timss-filter-${seq}-${boxes}-${perBox}-${sold}`,
        modelId,
        tier: 5,
        title: 'TIMSS Non-Routine Reasoning',
        storyPrompt: `A school bookstore unpacks ${boxes} boxes with ${perBox} science magazines in each box, plus a jar of ${extraBookmarks} free bookmarks on the counter. By Friday, ${sold} science magazines are sold. How many science magazines are left?`,
        storyPromptZh: `【TIMSS 推理＋多餘條件】校園書店進了 ${boxes} 箱科學雜誌，每箱 ${perBox} 本，櫃檯上另外放了一罐 ${extraBookmarks} 張免費書籤。到星期五共賣出 ${sold} 本科學雜誌，請問還剩下幾本科學雜誌？`,
        step1Question: `Step 1 (Ignore the ${extraBookmarks} bookmarks): Find total science magazines (${boxes} × ${perBox})`,
        step1QuestionZh: `第一步（先剔除無關條件「書籤」）：算全部科學雜誌有 ${boxes} × ${perBox} 本`,
        step1Equation: `${boxes} × ${perBox} = ${totalMags}`,
        step1Answer: totalMags,
        step2Equation: `${totalMags} − ${sold} = ${left}`,
        correctAnswer: left,
        unit: 'magazines',
        choices,
        correctChoice,
        explanation: `Notice the ${extraBookmarks} bookmarks are irrelevant to counting magazines! Total magazines = ${boxes} × ${perBox} = ${totalMags}. Remaining = ${totalMags} − ${sold} = ${left} magazines.`,
        explanationZh: `題目問的是「科學雜誌」，所以 ${extraBookmarks} 張書籤是多餘條件！全部雜誌有 ${boxes} × ${perBox} = ${totalMags} 本，賣出 ${sold} 本後剩下 ${totalMags} − ${sold} = ${left} 本。`,
        visual: {
          layout: 'part-whole',
          totalLabel: 'Science Magazines',
          totalValue: `${totalMags}`,
          totalHidden: true,
          segments: [
            { label: 'Sold', value: `${sold}`, color: '#F59E0B', widthRatio: sold / totalMags },
            { label: 'Left', value: `${left}`, color: '#9333EA', hidden: true, widthRatio: left / totalMags },
          ],
        },
      };
    }
  }
}

export const BAR_MODEL_RUN_SIZE = 4;
export const BAR_MODEL_BASE_TOKENS = 30;
export const BAR_MODEL_PERFECT_BONUS = 10;

export function buildBarModelSession(
  modelId: BarModelKind,
  count = BAR_MODEL_RUN_SIZE,
  rng: () => number = Math.random,
): BarModelQuestion[] {
  const session: BarModelQuestion[] = [];
  const usedPrompts = new Set<string>();
  let guard = 0;
  while (session.length < count && guard < count * 12) {
    guard += 1;
    const q = generateBarModelQuestion(modelId, guard, rng);
    if (!usedPrompts.has(q.storyPrompt)) {
      usedPrompts.add(q.storyPrompt);
      session.push(q);
    }
  }
  return session;
}

export function calculateBarModelTokens(firstTryCorrect: number, total = BAR_MODEL_RUN_SIZE): number {
  return BAR_MODEL_BASE_TOKENS + (firstTryCorrect >= total ? BAR_MODEL_PERFECT_BONUS : 0);
}
