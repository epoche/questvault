import React, { createContext, useContext } from 'react';
import type { ChildUiLanguage } from '../../core/types';
import { getCommonChildLabels, type CommonChildLabels } from './childCopy';

const ChildLangContext = createContext<ChildUiLanguage>('en-bilingual');

export interface ChildLangProviderProps {
  value: ChildUiLanguage;
  children: React.ReactNode;
}

export const ChildLangProvider: React.FC<ChildLangProviderProps> = ({ value, children }) => (
  <ChildLangContext.Provider value={value}>{children}</ChildLangContext.Provider>
);

export function useChildUiLanguage(override?: ChildUiLanguage): ChildUiLanguage {
  const ctx = useContext(ChildLangContext);
  return override ?? ctx;
}

export function useIsChildZh(override?: ChildUiLanguage): boolean {
  return useChildUiLanguage(override) === 'zh-TW';
}

export function useChildLabels(override?: ChildUiLanguage): {
  lang: ChildUiLanguage;
  isZh: boolean;
  t: (en: string, zh: string) => string;
  labels: CommonChildLabels;
} {
  const lang = useChildUiLanguage(override);
  const isZh = lang === 'zh-TW';
  return {
    lang,
    isZh,
    t: (en: string, zh: string) => (isZh ? zh : en),
    labels: getCommonChildLabels(lang),
  };
}
