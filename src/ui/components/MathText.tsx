import React from 'react';

export type MathToken =
  | { kind: 'text'; text: string }
  | {
      kind: 'fraction';
      whole?: string;
      numerator: string;
      denominator: string;
      raw: string;
    };

/**
 * Matches either:
 * 1) Mixed numbers: `<1-3 digits> <1-3 digits>/<1-3 digits or comma-thousands>` (e.g. `2 3/4`, `12 1/2`)
 * 2) Plain/improper fractions: `<1-3 digits>/<1-3 digits or comma-thousands>` (e.g. `3/4`, `12/8`, `5/1,000`)
 *
 * Negative lookbehind/lookahead guards prevent false matches on dates (`2026/12/28`),
 * chained slashes (`1/2/3`), decimal numbers (`0.5 1/2` keeps `0.5` separate), or ratios (`1:2/3`).
 */
const MATH_FRACTION_RE =
  /(?<![\d.,:/-])(?:(\d{1,3}) (\d{1,3})\/(\d{1,3}(?:,\d{3})*)|(\d{1,3})\/(\d{1,3}(?:,\d{3})*))(?![\d/])/g;

export function parseMathTokens(text: string): MathToken[] {
  if (!text || !text.includes('/')) {
    return [{ kind: 'text', text }];
  }

  const tokens: MathToken[] = [];
  let lastIndex = 0;
  MATH_FRACTION_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = MATH_FRACTION_RE.exec(text)) !== null) {
    const start = match.index;
    const raw = match[0];
    const whole = match[1];
    const numerator = match[2] ?? match[4];
    const denominator = match[3] ?? match[5];

    const denNumeric = Number(denominator.replace(/,/g, ''));
    if (
      !Number.isFinite(denNumeric) ||
      (denNumeric <= 0 && (whole !== undefined || denominator !== '0'))
    ) {
      continue;
    }

    if (start > lastIndex) {
      tokens.push({ kind: 'text', text: text.slice(lastIndex, start) });
    }

    tokens.push({
      kind: 'fraction',
      ...(whole ? { whole } : {}),
      numerator,
      denominator,
      raw,
    });
    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ kind: 'text', text: text.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ kind: 'text', text }];
}

export function hasMathFraction(text: string): boolean {
  if (!text || !text.includes('/')) return false;
  return parseMathTokens(text).some((t) => t.kind === 'fraction');
}

interface MathTextProps {
  text: string;
  /** When false, renders raw text untouched (e.g. non-math Arcade questions). Defaults to true. */
  enabled?: boolean;
  className?: string;
}

/**
 * Renders mathematical text with textbook-style vertical stacked fractions
 * (numerator above horizontal vinculum bar above denominator, and centered whole number for mixed numbers).
 *
 * Preserves exact plain `textContent` (`3/4`, `2 1/4`) via `.sr-only` delimiters for screen readers,
 * copy-paste, and automated UI tests.
 */
export const MathText: React.FC<MathTextProps> = ({ text, enabled = true, className }) => {
  if (!enabled || !text || !text.includes('/')) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  const tokens = parseMathTokens(text);
  const containsFraction = tokens.some((t) => t.kind === 'fraction');
  if (!containsFraction) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  return (
    <span className={`qv-math-text qv-math-text-has-frac ${className ?? ''}`.trim()}>
      {tokens.map((tok, idx) => {
        if (tok.kind === 'text') {
          return <React.Fragment key={idx}>{tok.text}</React.Fragment>;
        }
        const stacked = (
          <span
            className="qv-frac"
            data-math-fraction={tok.whole ? undefined : tok.raw}
          >
            <span className="qv-frac-num">{tok.numerator}</span>
            <span className="sr-only">/</span>
            <span className="qv-frac-bar" aria-hidden="true" />
            <span className="qv-frac-den">{tok.denominator}</span>
          </span>
        );

        if (tok.whole) {
          return (
            <span key={idx} className="qv-mixed-frac" data-math-fraction={tok.raw}>
              <span className="qv-mixed-whole">{tok.whole}</span>
              <span className="sr-only"> </span>
              {stacked}
            </span>
          );
        }

        return <React.Fragment key={idx}>{stacked}</React.Fragment>;
      })}
    </span>
  );
};
