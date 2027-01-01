/**
 * Deterministic Fisher-Yates choice-order shuffler keyed by question ID.
 * Eliminates static option-position bias (e.g. Option B over-representation or Option D = 0%)
 * while keeping the order stable across re-renders and repeatable for tests.
 */
export function shuffleChoiceIndices(seedStr: string, count = 4): number[] {
  const safeCount = Math.max(0, Math.floor(count));
  const arr = Array.from({ length: safeCount }, (_, i) => i);
  if (safeCount <= 1) return arr;

  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
    const j = (hash >>> 0) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}
