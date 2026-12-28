import React from 'react';

interface RubyWordProps {
  word: string;
  zhuyin?: string;
  showZhuyin: boolean;
  className?: string;
  zhuyinClassName?: string;
}

/**
 * Renders a Traditional Chinese word with optional clean per-character Zhuyin above each character
 * when showZhuyin is toggled on.
 */
const CJK_CHAR_RE = /[\u4E00-\u9FFF]/;

export const RubyWord: React.FC<RubyWordProps> = ({
  word,
  zhuyin,
  showZhuyin,
  className = '',
  zhuyinClassName = '',
}) => {
  if (!showZhuyin || !zhuyin || !zhuyin.trim()) {
    return <span className={className}>{word}</span>;
  }

  const chars = Array.from(word);
  const syllables = zhuyin.trim().split(/\s+/);

  if (chars.length === syllables.length) {
    return (
      <span className={`inline-flex items-end gap-1 ${className}`}>
        {chars.map((ch, idx) => (
          <ruby key={`${ch}-${idx}`} className="inline-flex flex-col-reverse items-center leading-none">
            <span>{ch}</span>
            <rt
              className={`text-[11px] font-bold tracking-tight leading-tight pb-0.5 select-none whitespace-nowrap ${zhuyinClassName}`}
            >
              {syllables[idx]}
            </rt>
          </ruby>
        ))}
      </span>
    );
  }

  const cjkCount = chars.filter((ch) => CJK_CHAR_RE.test(ch)).length;
  if (cjkCount > 0 && cjkCount === syllables.length) {
    const tokens: Array<{ text: string; syl?: string }> = [];
    let sylIdx = 0;
    for (const ch of chars) {
      if (CJK_CHAR_RE.test(ch)) {
        tokens.push({ text: ch, syl: syllables[sylIdx] });
        sylIdx += 1;
      } else if (tokens.length > 0 && !tokens[tokens.length - 1].syl) {
        tokens[tokens.length - 1].text += ch;
      } else {
        tokens.push({ text: ch });
      }
    }
    return (
      <span className={`inline-flex items-end gap-1 ${className}`}>
        {tokens.map((tok, idx) =>
          tok.syl ? (
            <ruby key={`${tok.text}-${idx}`} className="inline-flex flex-col-reverse items-center leading-none">
              <span>{tok.text}</span>
              <rt
                className={`text-[11px] font-bold tracking-tight leading-tight pb-0.5 select-none whitespace-nowrap ${zhuyinClassName}`}
              >
                {tok.syl}
              </rt>
            </ruby>
          ) : (
            <span key={`${tok.text}-${idx}`} className="leading-none tabular-nums">
              {tok.text}
            </span>
          ),
        )}
      </span>
    );
  }

  return (
    <span className={`inline-flex flex-col items-center leading-tight ${className}`}>
      <span className={`text-[11px] font-bold opacity-85 ${zhuyinClassName}`}>{zhuyin}</span>
      <span>{word}</span>
    </span>
  );
};
