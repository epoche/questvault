/**
 * Curated Taiwan MOE Traditional Chinese high-similarity confusable distractors
 * for all 12 `易錯辨析` sets (60 target words).
 *
 * Design invariants (enforced by tests/chineseConfusableUpgrades.test.ts):
 * - Every word has exactly 3 unique Traditional Chinese distractors.
 * - Every distractor matches the target character length, differs from the target word,
 *   differs from the prompt's `upgradePlainSpan`, and is NOT an accepted valid variant
 *   (e.g., never using valid standard homophones like 紀錄 / 須要 / 清朗 / 幽雅 as wrong answers).
 */
export const CONFUSABLE_DISTRACTORS: Readonly<Record<string, readonly [string, string, string]>> = {
  // 1. zh-t2-tricky-de-zai (在／再／的／得／地)
  在: ['載', '栽', '存'],
  再: ['載', '栽', '兩'],
  的: ['地', '底', '白'],
  得: ['地', '底', '待'],
  地: ['得', '底', '池'],

  // 2. zh-t2-tricky-homophone-1
  因為: ['音為', '陰為', '困為'],
  應該: ['音該', '鷹該', '應刻'],
  時候: ['時侯', '實候', '石候'],
  後面: ['侯面', '厚面', '後麵'],
  帶領: ['代領', '待領', '帶冷'],

  // 3. zh-t2-tricky-homophone-2
  戴帽: ['代帽', '待帽', '載帽'],
  需要: ['虛要', '需耍', '雷要'],
  生氣: ['生器', '生契', '生棄'],
  汽水: ['器水', '棄水', '泣水'],
  入座: ['入做', '入作', '入左'],

  // 4. zh-t2-tricky-radicals
  晴朗: ['請朗', '情朗', '精朗'],
  眼睛: ['眼清', '眼請', '眼精'],
  挑選: ['桃選', '逃選', '兆選'],
  乾燥: ['乾操', '乾澡', '乾噪'],
  緩慢: ['緩曼', '緩蔓', '暖慢'],

  // 5. zh-t4-tricky-confusable-1
  反應: ['反印', '反硬', '返應'],
  記錄: ['紀綠', '記綠', '技錄'],
  刻苦: ['客苦', '課苦', '該苦'],
  居然: ['拘然', '距然', '居燃'],
  堅定: ['艱定', '兼定', '尖定'],

  // 6. zh-t4-tricky-confusable-2
  反映: ['反印', '反影', '返映'],
  鑑定: ['監定', '建定', '籃定'],
  啟發: ['企發', '豈發', '啟撥'],
  激發: ['積發', '基發', '邀發'],
  檢討: ['撿討', '減討', '臉討'],

  // 7. zh-p2d-t2-tricky-1
  習慣: ['習灌', '襲慣', '習貴'],
  珍惜: ['珍昔', '珍息', '珍錯'],
  負責: ['負擇', '負澤', '付責'],
  清楚: ['晴楚', '請楚', '清礎'],
  拜訪: ['拜仿', '拜紡', '拜芳'],

  // 8. zh-p2d-t2-tricky-2
  必需品: ['必虛品', '必雷品', '祕需品'],
  健康: ['鍵康', '健庸', '見康'],
  注意: ['柱意', '駐意', '注億'],
  安排: ['安徘', '安非', '按排'],
  介紹: ['介招', '介詔', '界紹'],

  // 9. zh-p2d-t3-tricky-3
  禮貌: ['里貌', '裡貌', '禮兒'],
  回憶: ['回意', '回藝', '回乙'],
  羨慕: ['羨暮', '羨墓', '羨莫'],
  佩服: ['沛服', '倍服', '佩復'],
  立刻: ['立克', '立課', '力刻'],

  // 10. zh-p2d-t4-tricky-4
  謹慎: ['僅慎', '錦慎', '盡慎'],
  彌補: ['謎補', '米補', '彌捕'],
  優雅: ['優鴉', '尤雅', '優牙'],
  忙碌: ['忙綠', '忙路', '忘碌'],
  震撼: ['鎮撼', '陣撼', '震感'],

  // 11. zh-p11-g5-confusables
  再接再厲: ['再接再歷', '再接再力', '在接再厲'],
  迫不及待: ['迫不及帶', '迫不及代', '拍不及待'],
  川流不息: ['串流不息', '川留不息', '川流不惜'],
  一籌莫展: ['一綢莫展', '一疇莫展', '一籌莫斬'],
  墨守成規: ['陌守成規', '沒守成規', '墨手成規'],

  // 12. zh-g6-typo-traps (Grade 6; distinct from prompt upgradePlainSpan 摧璨/蘊釀/籌躇/凜烈/暫新)
  璀璨: ['催璨', '崔璨', '璀贊'],
  醞釀: ['溫釀', '醞讓', '慍釀'],
  躊躇: ['躊儲', '儔躇', '躊廚'],
  凜冽: ['廩冽', '懍冽', '凜例'],
  嶄新: ['巉新', '嶄辛', '漸新'],
};

/**
 * Returns up to `count` curated high-similarity confusable distractors for a Chinese target word,
 * excluding the target word itself and optional `excludeSpan` (e.g., the typo shown in the prompt).
 */
export function getConfusableDistractors(
  targetWord: string,
  excludeSpan?: string,
  count = 3,
): string[] {
  const list = CONFUSABLE_DISTRACTORS[targetWord.trim()];
  if (!list) return [];
  const excluded = excludeSpan?.trim();
  const out: string[] = [];
  for (const item of list) {
    if (out.length >= count) break;
    if (item === targetWord || (excluded && item === excluded)) continue;
    if (!out.includes(item)) out.push(item);
  }
  return out;
}

/**
 * Strips parenthetical character-shape answer spoilers from Chinese `plainBridge` strings
 * (e.g. "說明原因（用「因」原因，不是「應」）" -> "說明原因") before displaying pre-answer clues
 * in Arcades and Mixed Warm-Up / Mistake Clinic.
 */
export function stripHanziSpoilerHint(
  plainBridge: string,
  targetWord: string,
): string | undefined {
  const cleaned = plainBridge
    .replace(/[（(][^）)]*(?:用「|注意是|不是「|部首|字旁|字頭|字底|同音|讀[一二三四輕]聲|「[^」]+」)[^）)]*[）)]/g, '')
    .trim();
  if (!cleaned) return undefined;
  const targetChars = Array.from(targetWord.trim());
  if (cleaned.includes(targetWord.trim())) return undefined;
  // For single-character targets (e.g. 在/再/的/得/地), ensure the exact character isn't quoted in clue
  if (targetChars.length === 1 && cleaned.includes(`「${targetChars[0]}」`)) return undefined;
  return cleaned;
}
