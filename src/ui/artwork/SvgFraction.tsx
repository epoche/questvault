import React from 'react';
import { parseMathTokens, type MathToken } from '../components/MathText';

interface SvgFractionProps {
  cx: number;
  cy: number;
  numerator: string | number;
  denominator: string | number;
  whole?: string | number;
  fontSize?: number;
  fill?: string;
  barStrokeWidth?: number;
}

/**
 * Estimates the horizontal width in SVG user units of a stacked fraction (with optional whole number).
 */
export function measureSvgFractionWidth(
  numerator: string | number,
  denominator: string | number,
  fontSize = 13,
  whole?: string | number,
): number {
  const fracFont = fontSize * 0.8;
  const maxDigits = Math.max(String(numerator).length, String(denominator).length);
  const stackW = Math.max(fracFont * 1.15, maxDigits * fracFont * 0.64 + 4);
  if (whole === undefined || whole === '') {
    return stackW;
  }
  const wholeW = String(whole).length * fontSize * 0.64 + fontSize * 0.28;
  return wholeW + stackW;
}

/**
 * Pure SVG textbook vertical stacked fraction (numerator / vinculum bar / denominator),
 * zero static SVG `id` attributes (AGENTS.md artwork compliant).
 */
export const SvgFraction: React.FC<SvgFractionProps> = ({
  cx,
  cy,
  numerator,
  denominator,
  whole,
  fontSize = 13,
  fill = '#1C1917',
  barStrokeWidth = 1.6,
}) => {
  const numStr = String(numerator);
  const denStr = String(denominator);
  const wholeStr = whole !== undefined && whole !== '' ? String(whole) : undefined;

  const fracFont = Number((fontSize * 0.8).toFixed(2));
  const maxDigits = Math.max(numStr.length, denStr.length);
  const barW = Math.max(fracFont * 1.15, maxDigits * fracFont * 0.64 + 4);
  const wholeW = wholeStr ? wholeStr.length * fontSize * 0.64 : 0;
  const gap = wholeStr ? fontSize * 0.24 : 0;
  const totalW = wholeW + gap + barW;

  const leftEdge = cx - totalW / 2;
  const wholeX = leftEdge + wholeW / 2;
  const fracCx = leftEdge + wholeW + gap + barW / 2;

  const barY = cy - fontSize * 0.04;
  const numY = barY - fontSize * 0.26;
  const denY = barY + fracFont * 0.96;

  return (
    <g data-svg-fraction={wholeStr ? `${wholeStr} ${numStr}/${denStr}` : `${numStr}/${denStr}`}>
      {wholeStr && (
        <text
          x={wholeX}
          y={cy + fontSize * 0.32}
          textAnchor="middle"
          fontSize={fontSize}
          fontWeight="800"
          fill={fill}
        >
          {wholeStr}
        </text>
      )}
      <text
        x={fracCx}
        y={numY}
        textAnchor="middle"
        fontSize={fracFont}
        fontWeight="800"
        fill={fill}
      >
        {numStr}
      </text>
      <line
        x1={fracCx - barW / 2}
        y1={barY}
        x2={fracCx + barW / 2}
        y2={barY}
        stroke={fill}
        strokeWidth={barStrokeWidth}
        strokeLinecap="round"
      />
      <text
        x={fracCx}
        y={denY}
        textAnchor="middle"
        fontSize={fracFont}
        fontWeight="800"
        fill={fill}
      >
        {denStr}
      </text>
    </g>
  );
};

function estimateTextWidth(text: string, fontSize: number): number {
  let w = 0;
  for (const ch of text) {
    if (ch === ' ') w += fontSize * 0.3;
    else if (/[.,:;!|()[\]']/.test(ch)) w += fontSize * 0.34;
    else if (/[\u4E00-\u9FFF]/.test(ch)) w += fontSize * 0.98;
    else w += fontSize * 0.6;
  }
  return w;
}

interface SvgMathLabelProps {
  text: string;
  cx: number;
  cy: number;
  fontSize?: number;
  fill?: string;
  maxWidth?: number;
}

/**
 * Renders mixed SVG text + stacked vertical fractions centered around `(cx, cy)`.
 * Automatically scales down cleanly if the expression exceeds `maxWidth`.
 */
export const SvgMathLabel: React.FC<SvgMathLabelProps> = ({
  text,
  cx,
  cy,
  fontSize = 13,
  fill = '#1C1917',
  maxWidth,
}) => {
  const tokens: MathToken[] = parseMathTokens(text);
  const hasFrac = tokens.some((t) => t.kind === 'fraction');

  if (!hasFrac) {
    return (
      <text
        x={cx}
        y={cy + fontSize * 0.34}
        textAnchor="middle"
        fontSize={fontSize}
        fontWeight="800"
        fill={fill}
      >
        {text}
      </text>
    );
  }

  const computeLayout = (fs: number) => {
    const segments = tokens.map((tok) => {
      if (tok.kind === 'text') {
        return { tok, width: estimateTextWidth(tok.text, fs) };
      }
      return {
        tok,
        width: measureSvgFractionWidth(tok.numerator, tok.denominator, fs, tok.whole) + fs * 0.16,
      };
    });
    const totalWidth = segments.reduce((sum, s) => sum + s.width, 0);
    return { segments, totalWidth };
  };

  let fs = fontSize;
  let layout = computeLayout(fs);
  if (maxWidth && layout.totalWidth > maxWidth && layout.totalWidth > 0) {
    fs = Math.max(8.5, Number(((fs * maxWidth) / layout.totalWidth).toFixed(2)));
    layout = computeLayout(fs);
  }

  let cursor = cx - layout.totalWidth / 2;

  return (
    <g data-svg-math-label={text}>
      {layout.segments.map((seg, idx) => {
        const segCx = cursor + seg.width / 2;
        cursor += seg.width;
        if (seg.tok.kind === 'text') {
          if (!seg.tok.text) return null;
          return (
            <text
              key={idx}
              x={segCx}
              y={cy + fs * 0.33}
              textAnchor="middle"
              fontSize={fs}
              fontWeight="800"
              fill={fill}
            >
              {seg.tok.text}
            </text>
          );
        }
        return (
          <SvgFraction
            key={idx}
            cx={segCx}
            cy={cy}
            whole={seg.tok.whole}
            numerator={seg.tok.numerator}
            denominator={seg.tok.denominator}
            fontSize={fs}
            fill={fill}
            barStrokeWidth={Math.max(1.2, fs * 0.12)}
          />
        );
      })}
    </g>
  );
};
