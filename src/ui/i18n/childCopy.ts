import type { ChildUiLanguage } from '../../core/types';

/**
 * Lightweight, zero-heavy-import bilingual copy helper for child-facing views.
 * - `'en-bilingual'` (default): English-first UI suited for US-raised Grade 4+ learners.
 * - `'zh-TW'`: Full Taiwan Traditional Chinese immersion (natural kid-friendly wording,
 *   zero Simplified Chinese, zero mainland idioms).
 */
export function isChildZh(lang?: ChildUiLanguage): boolean {
  return lang === 'zh-TW';
}

export function pickChildCopy<T = string>(
  lang: ChildUiLanguage | undefined,
  en: T,
  zh: T,
): T {
  return lang === 'zh-TW' ? zh : en;
}

export interface CommonChildLabels {
  exit: string;
  backHome: string;
  backToQuests: string;
  openPacks: string;
  hint: string;
  next: string;
  retry: string;
  playAgain: string;
  tokens: string;
  starDust: string;
  combo: string;
  maxCombo: string;
  packsReady: string;
  leftUnit: string;
  start: string;
  close: string;
  cancel: string;
  confirm: string;
  correct: string;
  tryAgain: string;
  all: string;
  ownedOnly: string;
  favorites: string;
  clearFilters: string;
}

const EN_LABELS: CommonChildLabels = {
  exit: 'Exit',
  backHome: 'Back to Home',
  backToQuests: 'Back to Quests',
  openPacks: 'Open Packs!',
  hint: 'Hint',
  next: 'Next',
  retry: 'Retry',
  playAgain: 'Play Again',
  tokens: 'Tokens',
  starDust: 'Star Dust',
  combo: 'Combo',
  maxCombo: 'Max Combo',
  packsReady: 'Packs Ready',
  leftUnit: 'left',
  start: 'Start',
  close: 'Close',
  cancel: 'Cancel',
  confirm: 'Confirm',
  correct: 'Correct!',
  tryAgain: 'Try Again',
  all: 'All',
  ownedOnly: 'Owned',
  favorites: 'Favorites',
  clearFilters: 'Clear Filters',
};

const ZH_LABELS: CommonChildLabels = {
  exit: '離開',
  backHome: '回到首頁',
  backToQuests: '回任務主頁',
  openPacks: '去抽盲盒！',
  hint: '解題提示',
  next: '下一題',
  retry: '再試一次',
  playAgain: '再玩一次',
  tokens: '代幣',
  starDust: '星塵',
  combo: '連擊',
  maxCombo: '最高連擊',
  packsReady: '可抽包數',
  leftUnit: '題剩餘',
  start: '開始挑戰',
  close: '關閉',
  cancel: '取消',
  confirm: '確定',
  correct: '答對了！',
  tryAgain: '再想想看！',
  all: '全部',
  ownedOnly: '只看已擁有',
  favorites: '我的最愛',
  clearFilters: '清除篩選',
};

export function getCommonChildLabels(lang?: ChildUiLanguage): CommonChildLabels {
  return lang === 'zh-TW' ? ZH_LABELS : EN_LABELS;
}
