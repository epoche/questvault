import React, { useId } from 'react';
import type { MathVisualSpec } from '../../subjects/math/types';
import { hasMathFraction } from '../components/MathText';
import { SvgFraction, SvgMathLabel } from './SvgFraction';

interface MathVisualProps {
  spec: MathVisualSpec;
  className?: string;
  revealed?: boolean;
}

export const MathVisual: React.FC<MathVisualProps> = ({
  spec,
  className = '',
  revealed = false,
}) => {
  const uid = useId().replace(/:/g, '');
  switch (spec.kind) {
    case 'array': {
      const gap = 22;
      const padX = 24;
      const padY = 20;
      const w = padX * 2 + (spec.cols - 1) * gap;
      const viewW = Math.max(w, 160);
      const startX = (viewW - w) / 2 + padX;
      const h = padY * 2 + (spec.rows - 1) * gap + (spec.caption ? 18 : 0);
      const col = spec.color ?? '#2563EB';
      return (
        <svg
          viewBox={`0 0 ${viewW} ${h}`}
          className={`mx-auto max-h-40 w-auto ${className}`}
          role="img"
          aria-label={`${spec.rows} by ${spec.cols} array`}
        >
          {Array.from({ length: spec.rows }).map((_, r) =>
            Array.from({ length: spec.cols }).map((__, c) => (
              <circle
                key={`${r}-${c}`}
                cx={startX + c * gap}
                cy={padY + r * gap}
                r={7}
                fill={col}
                stroke="#4A3426"
                strokeWidth={1.6}
              />
            )),
          )}
          {spec.caption && (
            <text
              x={viewW / 2}
              y={h - 4}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill="#1C1917"
            >
              {spec.caption}
            </text>
          )}
        </svg>
      );
    }

    case 'fraction-bar': {
      const barW = 280;
      const barH = 38;
      const segW = barW / spec.denominator;
      const col = spec.color ?? '#0D9488';
      const labelHasFrac = Boolean(spec.label && hasMathFraction(spec.label));
      return (
        <svg
          viewBox={`0 0 320 ${labelHasFrac ? 90 : 74}`}
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={
            revealed
              ? `Fraction bar ${spec.numerator} out of ${spec.denominator}`
              : 'Fraction bar diagram'
          }
        >
          <rect
            x="20"
            y="10"
            width={barW}
            height={barH}
            rx="10"
            fill="#F3EFE7"
            stroke="#4A3426"
            strokeWidth="2"
          />
          {Array.from({ length: spec.denominator }).map((_, i) => (
            <rect
              key={i}
              x={20 + i * segW}
              y="10"
              width={segW}
              height={barH}
              rx={i === 0 || i === spec.denominator - 1 ? 4 : 0}
              fill={i < spec.numerator ? col : '#FFFFFF'}
              stroke="#4A3426"
              strokeWidth="1.5"
            />
          ))}
          {spec.label && (
            <SvgMathLabel
              text={spec.label}
              cx={160}
              cy={labelHasFrac ? 69 : 62}
              fontSize={13.5}
              fill="#1C1917"
              maxWidth={284}
            />
          )}
        </svg>
      );
    }

    case 'fraction-compare': {
      const barW = 230;
      const leftSeg = barW / spec.leftDen;
      const rightSeg = barW / spec.rightDen;
      return (
        <svg
          viewBox="0 0 320 100"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={`Compare ${spec.leftNum}/${spec.leftDen} and ${spec.rightNum}/${spec.rightDen}`}
        >
          <SvgFraction
            cx={34}
            cy={27}
            numerator={spec.leftNum}
            denominator={spec.leftDen}
            fontSize={14}
            fill="#1D4ED8"
          />
          {Array.from({ length: spec.leftDen }).map((_, i) => (
            <rect
              key={`l-${i}`}
              x={64 + i * leftSeg}
              y="12"
              width={leftSeg}
              height="30"
              fill={i < spec.leftNum ? '#2563EB' : '#FFFFFF'}
              stroke="#4A3426"
              strokeWidth="1.5"
            />
          ))}

          <SvgFraction
            cx={34}
            cy={71}
            numerator={spec.rightNum}
            denominator={spec.rightDen}
            fontSize={14}
            fill="#0F766E"
          />
          {Array.from({ length: spec.rightDen }).map((_, i) => (
            <rect
              key={`r-${i}`}
              x={64 + i * rightSeg}
              y="56"
              width={rightSeg}
              height="30"
              fill={i < spec.rightNum ? '#0D9488' : '#FFFFFF'}
              stroke="#4A3426"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      );
    }

    case 'fraction-op': {
      const barW = 280;
      const segW = barW / spec.denominator;
      const result = spec.op === '+' ? spec.aNum + spec.bNum : Math.max(0, spec.aNum - spec.bNum);
      return (
        <svg
          viewBox="0 0 320 94"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={`${spec.aNum}/${spec.denominator} ${spec.op} ${spec.bNum}/${spec.denominator}`}
        >
          {Array.from({ length: spec.denominator }).map((_, i) => {
            let fill = '#FFFFFF';
            if (spec.op === '+') {
              if (i < spec.aNum) fill = '#2563EB';
              else if (i < spec.aNum + spec.bNum) fill = '#F59E0B';
            } else {
              if (i < result) fill = '#7C3AED';
              else if (i < spec.aNum) fill = '#FECDD3';
            }
            return (
              <rect
                key={i}
                x={20 + i * segW}
                y="12"
                width={segW}
                height="36"
                fill={fill}
                stroke="#4A3426"
                strokeWidth="1.5"
              />
            );
          })}
          <SvgMathLabel
            text={`${spec.aNum}/${spec.denominator} ${spec.op} ${spec.bNum}/${spec.denominator}`}
            cx={160}
            cy={71}
            fontSize={14}
            fill="#44403C"
            maxWidth={284}
          />
        </svg>
      );
    }

    case 'area-grid': {
      const unit = spec.unit ?? 'u';
      if (spec.showMissing) {
        // Unpartitioned bounding rectangle with dual-bound aspect scaling and caption below
        const maxW = 160;
        const maxH = 84;
        const safeW = Math.max(1, spec.width);
        const safeH = Math.max(1, spec.height);
        const scale = Math.min(maxW / safeW, maxH / safeH);
        const rectW = Math.max(54, Math.round(safeW * scale));
        const rectH = Math.max(48, Math.round(safeH * scale));
        const ox = (280 - rectW) / 2;
        const oy = 26;
        return (
          <svg
            viewBox={`0 0 280 ${oy + rectH + 34}`}
            className={`mx-auto max-h-40 w-auto ${className}`}
            role="img"
            aria-label={
              revealed
                ? `Rectangle with area ${spec.width * spec.height} square ${unit}`
                : 'Rectangle dimensions diagram'
            }
          >
            <text x="140" y="17" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1D4ED8">
              {spec.showMissing === 'width' ? '?' : `${spec.width} ${unit}`}
            </text>
            <text
              x={ox - 10}
              y={oy + rectH / 2 + 4}
              textAnchor="end"
              fontSize="13"
              fontWeight="800"
              fill="#0F766E"
            >
              {spec.showMissing === 'height' ? '?' : `${spec.height} ${unit}`}
            </text>
            <rect
              x={ox}
              y={oy}
              width={rectW}
              height={rectH}
              rx="6"
              fill="#DBEAFE"
              stroke="#4A3426"
              strokeWidth="2.5"
            />
            <text
              x="140"
              y={oy + rectH + 22}
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill="#1E3A8A"
            >
              Area = {spec.width * spec.height} sq {unit}
            </text>
          </svg>
        );
      }

      const cols = Math.min(spec.width, 12);
      const rows = Math.min(spec.height, 12);
      const cell = Math.min(24, Math.floor(176 / Math.max(cols, rows)));
      const gridW = cols * cell;
      const gridH = rows * cell;
      const ox = (280 - gridW) / 2;
      const oy = 26;
      return (
        <svg
          viewBox={`0 0 280 ${oy + gridH + 22}`}
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={`Area grid ${spec.width} by ${spec.height} ${unit}`}
        >
          <text x="140" y="17" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1D4ED8">
            {`${spec.width} ${unit}`}
          </text>
          <text
            x={ox - 10}
            y={oy + gridH / 2 + 4}
            textAnchor="end"
            fontSize="13"
            fontWeight="800"
            fill="#0F766E"
          >
            {`${spec.height} ${unit}`}
          </text>
          {Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => (
              <rect
                key={`${r}-${c}`}
                x={ox + c * cell}
                y={oy + r * cell}
                width={cell}
                height={cell}
                fill="#DBEAFE"
                stroke="#4A3426"
                strokeWidth="1.3"
              />
            )),
          )}
        </svg>
      );
    }

    case 'dual-area-grid': {
      const cell = 18;
      const lw = spec.leftW * cell;
      const lh = spec.leftH * cell;
      const rw = spec.rightW * cell;
      const rh = spec.rightH * cell;
      const maxH = Math.max(lh, rh);
      return (
        <svg
          viewBox={`0 0 320 ${maxH + 46}`}
          className={`mx-auto max-h-40 w-full max-w-xs ${className}`}
          role="img"
          aria-label={`${spec.leftCaption} compared to ${spec.rightCaption}`}
        >
          {Array.from({ length: spec.leftH }).map((_, r) =>
            Array.from({ length: spec.leftW }).map((__, c) => (
              <rect
                key={`l-${r}-${c}`}
                x={22 + c * cell}
                y={12 + (maxH - lh) / 2 + r * cell}
                width={cell}
                height={cell}
                fill="#DBEAFE"
                stroke="#4A3426"
                strokeWidth="1.2"
              />
            )),
          )}
          <text x={22 + lw / 2} y={maxH + 34} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#1D4ED8">
            {spec.leftCaption}
          </text>

          {Array.from({ length: spec.rightH }).map((_, r) =>
            Array.from({ length: spec.rightW }).map((__, c) => (
              <rect
                key={`r-${r}-${c}`}
                x={198 + c * cell}
                y={12 + (maxH - rh) / 2 + r * cell}
                width={cell}
                height={cell}
                fill="#CCFBF1"
                stroke="#4A3426"
                strokeWidth="1.2"
              />
            )),
          )}
          <text x={198 + rw / 2} y={maxH + 34} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#0F766E">
            {spec.rightCaption}
          </text>
        </svg>
      );
    }

    case 'dual-factor-pairs': {
      const leftRows = Math.max(1, Math.ceil(spec.leftPairs.length / 2));
      const rightRows = Math.max(1, Math.ceil(spec.rightPairs.length / 2));
      const maxRows = Math.max(leftRows, rightRows);
      const vbHeight = Math.max(100, 48 + maxRows * 30);
      return (
        <svg
          viewBox={`0 0 340 ${vbHeight}`}
          className={`mx-auto max-w-sm w-full ${className}`}
          role="img"
          aria-label={`${spec.leftValue} ${spec.leftTag} vs ${spec.rightValue} ${spec.rightTag}`}
        >
          <rect x="26" y="6" width="112" height="26" rx="13" fill="#059669" stroke="#4A3426" strokeWidth="1.8" />
          <text x="82" y="24" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#FFFFFF">
            {spec.leftValue} · {spec.leftTag}
          </text>
          {spec.leftPairs.map(([a, b], i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const singleInRow = spec.leftPairs.length === 1;
            const x = singleInRow ? 47 : 12 + col * 74;
            const y = 44 + row * 30;
            return (
              <g key={`lp-${i}`}>
                <rect x={x} y={y} width="68" height="24" rx="8" fill="#ECFDF5" stroke="#059669" strokeWidth="1.6" />
                <text x={x + 34} y={y + 16.5} textAnchor="middle" fontSize="12" fontWeight="800" fill="#065F46">
                  {a} × {b}
                </text>
              </g>
            );
          })}

          <line x1="170" y1="10" x2="170" y2={vbHeight - 10} stroke="#E5DFD3" strokeWidth="2" strokeDasharray="4 4" />

          <rect x="200" y="6" width="112" height="26" rx="13" fill="#7C3AED" stroke="#4A3426" strokeWidth="1.8" />
          <text x="256" y="24" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#FFFFFF">
            {spec.rightValue} · {spec.rightTag}
          </text>
          {spec.rightPairs.map(([a, b], i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const singleInRow = spec.rightPairs.length === 1;
            const x = singleInRow ? 222 : 184 + col * 74;
            const y = 44 + row * 30;
            return (
              <g key={`rp-${i}`}>
                <rect x={x} y={y} width="68" height="24" rx="8" fill="#F5F3FF" stroke="#7C3AED" strokeWidth="1.6" />
                <text x={x + 34} y={y + 16.5} textAnchor="middle" fontSize="12" fontWeight="800" fill="#4C1D95">
                  {a} × {b}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    case 'perimeter-rect': {
      const unit = spec.unit ?? 'ft';
      const isSquare = spec.width === spec.height;
      let w: number;
      let h: number;
      if (isSquare) {
        // True 1:1 geometric square
        w = 88;
        h = 88;
      } else {
        const maxW = 168;
        const maxH = 88;
        const ratio = spec.width / Math.max(spec.height, 1);
        if (ratio >= maxW / maxH) {
          w = maxW;
          h = Math.max(46, Math.round(maxW / ratio));
        } else if (ratio >= 1) {
          h = maxH;
          w = Math.min(maxW, Math.round(maxH * ratio));
        } else {
          h = maxH;
          w = Math.max(46, Math.round(maxH * ratio));
        }
      }
      const ox = (280 - w) / 2;
      const oy = 26;
      return (
        <svg
          viewBox={`0 0 280 ${oy + h + 28}`}
          className={`mx-auto max-h-36 w-auto ${className}`}
          role="img"
          aria-label={
            spec.unknownSide && !revealed
              ? `Rectangle with width ${spec.width} ${unit} and unknown height`
              : `${isSquare ? 'Square' : 'Rectangle'} ${spec.width} by ${spec.height} ${unit}`
          }
        >
          <rect
            x={ox}
            y={oy}
            width={w}
            height={h}
            rx="6"
            fill="#FEF3C7"
            stroke="#EA580C"
            strokeWidth="3.5"
          />
          <text x="140" y="18" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1C1917">
            {spec.width} {unit}
          </text>
          <text x="140" y={oy + h + 18} textAnchor="middle" fontSize="13" fontWeight="800" fill="#1C1917">
            {spec.width} {unit}
          </text>
          <text x={ox - 8} y={oy + h / 2 + 4} textAnchor="end" fontSize="13" fontWeight="800" fill="#C2410C">
            {spec.unknownSide ? '?' : `${spec.height} ${unit}`}
          </text>
          <text x={ox + w + 8} y={oy + h / 2 + 4} textAnchor="start" fontSize="13" fontWeight="800" fill="#C2410C">
            {spec.unknownSide ? '?' : `${spec.height} ${unit}`}
          </text>
        </svg>
      );
    }

    case 'factor-pairs': {
      return (
        <svg
          viewBox="0 0 320 90"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={`Factor pairs of ${spec.value}`}
        >
          <rect x="130" y="6" width="60" height="28" rx="14" fill="#7C3AED" stroke="#4A3426" strokeWidth="2" />
          <text x="160" y="25" textAnchor="middle" fontSize="15" fontWeight="800" fill="#FFFFFF">
            {spec.value}
          </text>
          {spec.pairs.map(([a, b], idx) => {
            const spacing = 300 / Math.max(spec.pairs.length, 1);
            const cx = 10 + spacing * idx + spacing / 2;
            return (
              <g key={`${a}-${b}`}>
                <line x1="160" y1="34" x2={cx} y2="54" stroke="#A78BFA" strokeWidth="2" />
                <rect
                  x={cx - 30}
                  y="54"
                  width="60"
                  height="28"
                  rx="10"
                  fill="#F5F3FF"
                  stroke="#7C3AED"
                  strokeWidth="1.8"
                />
                <text x={cx} y="73" textAnchor="middle" fontSize="13" fontWeight="800" fill="#4C1D95">
                  {a} × {b}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    case 'area-model': {
      const totalBoxW = 228;
      const rawRatio = spec.tens / Math.max(spec.tens + spec.ones, 1);
      // Proportionally reflect tens vs ones while keeping ones box readable
      const tensW = Math.round(totalBoxW * Math.min(0.75, Math.max(0.58, rawRatio)));
      const onesW = totalBoxW - tensW;
      const startX = 48;
      const tensCx = startX + tensW / 2;
      const onesCx = startX + tensW + onesW / 2;
      return (
        <svg
          viewBox="0 0 300 106"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={`Area model ${spec.tens + spec.ones} times ${spec.multiplier}`}
        >
          <text x={tensCx} y="18" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1D4ED8">
            {spec.tens}
          </text>
          <text x={onesCx} y="18" textAnchor="middle" fontSize="14" fontWeight="800" fill="#D97706">
            + {spec.ones}
          </text>
          <text x="36" y="64" textAnchor="end" fontSize="15" fontWeight="800" fill="#1C1917">
            × {spec.multiplier}
          </text>
          <rect x={startX} y="26" width={tensW} height="62" rx="6" fill="#DBEAFE" stroke="#4A3426" strokeWidth="2" />
          <rect x={startX + tensW} y="26" width={onesW} height="62" rx="6" fill="#FEF3C7" stroke="#4A3426" strokeWidth="2" />
          <text x={tensCx} y="62" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1E3A8A">
            {spec.tens} × {spec.multiplier}
          </text>
          <text x={onesCx} y="62" textAnchor="middle" fontSize={onesW < 64 ? '12.5' : '14'} fontWeight="800" fill="#92400E">
            {spec.ones} × {spec.multiplier}
          </text>
        </svg>
      );
    }

    case 'bar-model': {
      const barW = 280;
      const totalWeight = spec.parts.reduce((s, p) => s + (p.weight ?? 1), 0) || 1;
      const topHasFrac = hasMathFraction(spec.totalLabel);
      const barY = topHasFrac ? 36 : 26;
      const barH = 40;
      return (
        <svg
          viewBox={`0 0 320 ${barY + barH + 12}`}
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={spec.totalLabel}
        >
          <SvgMathLabel
            text={spec.totalLabel}
            cx={160}
            cy={topHasFrac ? 17 : 14}
            fontSize={12.5}
            fill="#1C1917"
            maxWidth={292}
          />
          {(() => {
            const rawWidths = spec.parts.map((p) => (barW * Math.max(0.05, p.weight ?? 1)) / totalWeight);
            const minSeg = spec.parts.length <= 3 ? 58 : 34;
            const adjusted = [...rawWidths];
            if (spec.parts.length <= 4) {
              let deficit = 0;
              let flexSum = 0;
              for (let i = 0; i < adjusted.length; i += 1) {
                if (adjusted[i] < minSeg) {
                  deficit += minSeg - adjusted[i];
                  adjusted[i] = minSeg;
                } else {
                  flexSum += adjusted[i] - minSeg;
                }
              }
              if (deficit > 0 && flexSum > 0) {
                for (let i = 0; i < adjusted.length; i += 1) {
                  if (adjusted[i] > minSeg) {
                    const share = ((adjusted[i] - minSeg) / flexSum) * deficit;
                    adjusted[i] = Math.max(minSeg, adjusted[i] - share);
                  }
                }
              }
            }
            let cx = 20;
            return spec.parts.map((part, idx) => {
              const segW = adjusted[idx];
              const x = cx;
              cx += segW;
              const displayLabel = segW < 50 && part.label.includes('?') ? '?' : part.label;
              const textFill = part.color === '#E5DFD3' ? '#1C1917' : '#FFFFFF';
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={barY}
                    width={segW}
                    height={barH}
                    fill={part.color}
                    stroke="#4A3426"
                    strokeWidth="1.8"
                  />
                  <SvgMathLabel
                    text={displayLabel}
                    cx={x + segW / 2}
                    cy={barY + barH / 2}
                    fontSize={spec.parts.length > 4 || segW < 64 ? 10.5 : 12}
                    fill={textFill}
                    maxWidth={Math.max(26, segW - 8)}
                  />
                </g>
              );
            });
          })()}
        </svg>
      );
    }

    case 'decimal-grid': {
      const cell = 11;
      const ox = 85;
      const oy = 8;
      const labelHasFrac = hasMathFraction(spec.label);
      return (
        <svg
          viewBox={`0 0 280 ${labelHasFrac ? 152 : 140}`}
          className={`mx-auto max-h-36 w-auto ${className}`}
          role="img"
          aria-label={spec.label}
        >
          {Array.from({ length: 10 }).map((_, r) =>
            Array.from({ length: 10 }).map((__, c) => {
              const idx = c * 10 + r;
              return (
                <rect
                  key={`${r}-${c}`}
                  x={ox + c * cell}
                  y={oy + r * cell}
                  width={cell}
                  height={cell}
                  fill={idx < spec.shaded ? '#F59E0B' : '#FFFFFF'}
                  stroke="#4A3426"
                  strokeWidth="0.8"
                />
              );
            }),
          )}
          <SvgMathLabel
            text={spec.label}
            cx={140}
            cy={labelHasFrac ? 135 : 130}
            fontSize={13}
            fill="#1C1917"
            maxWidth={260}
          />
        </svg>
      );
    }

    case 'angle-view': {
      const deg = Math.max(10, Math.min(180, spec.degrees));
      const rad = (deg * Math.PI) / 180;
      const vx = 140;
      const vy = 104;
      const rayLen = 84;
      const x2 = vx + Math.cos(rad) * rayLen;
      const y2 = vy - Math.sin(rad) * rayLen;
      const arcR = 28;
      const ax = vx + Math.cos(rad) * arcR;
      const ay = vy - Math.sin(rad) * arcR;
      const color = deg === 90 ? '#059669' : deg < 90 ? '#2563EB' : '#EA580C';
      const labelRad = rad / 2;
      const lx = vx + Math.cos(labelRad) * 46;
      const ly = vy - Math.sin(labelRad) * 46;
      const ariaLabel = spec.label
        ? spec.label
        : spec.showDegrees
          ? `Angle measuring ${deg} degrees`
          : 'Angle diagram';
      const angleLabelHasFrac = Boolean(spec.label && hasMathFraction(spec.label));
      return (
        <svg
          viewBox={`0 0 280 ${angleLabelHasFrac ? 144 : 130}`}
          className={`mx-auto max-h-36 w-auto ${className}`}
          role="img"
          aria-label={ariaLabel}
        >
          {/* Protractor faint guide */}
          <path
            d={`M ${vx - 76} ${vy} A 76 76 0 0 1 ${vx + 76} ${vy}`}
            fill="none"
            stroke="#E7E2D8"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          {deg === 90 ? (
            <rect
              x={vx}
              y={vy - 18}
              width="18"
              height="18"
              fill="#ECFDF5"
              stroke={color}
              strokeWidth="2.4"
            />
          ) : (
            <path
              d={`M ${vx + arcR} ${vy} A ${arcR} ${arcR} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)}`}
              fill="none"
              stroke={color}
              strokeWidth="3"
            />
          )}
          {/* Horizontal base ray */}
          <line x1={vx} y1={vy} x2={vx + rayLen} y2={vy} stroke="#4A3426" strokeWidth="3.2" strokeLinecap="round" />
          {/* Second ray */}
          <line x1={vx} y1={vy} x2={x2} y2={y2} stroke={color} strokeWidth="3.4" strokeLinecap="round" />
          <circle cx={vx} cy={vy} r="4.5" fill="#1C1917" />
          {spec.showDegrees && (
            <text x={lx} y={ly} textAnchor="middle" fontSize="13" fontWeight="800" fill={color}>
              {deg}°
            </text>
          )}
          {spec.label && (
            <SvgMathLabel
              text={spec.label}
              cx={140}
              cy={angleLabelHasFrac ? 124 : 120}
              fontSize={12.5}
              fill="#44403C"
              maxWidth={260}
            />
          )}
        </svg>
      );
    }

    case 'line-relation': {
      return (
        <svg
          viewBox="0 0 280 112"
          className={`mx-auto max-h-32 w-auto ${className}`}
          role="img"
          aria-label={spec.label ?? 'Line pair diagram'}
        >
          {spec.relation === 'parallel' && (
            <g stroke="#2563EB" strokeWidth="3.4" strokeLinecap="round">
              <line x1="48" y1="34" x2="232" y2="34" />
              <line x1="48" y1="68" x2="232" y2="68" />
              <polyline points="134,28 144,34 134,40" fill="none" stroke="#1D4ED8" strokeWidth="2.4" />
              <polyline points="134,62 144,68 134,74" fill="none" stroke="#1D4ED8" strokeWidth="2.4" />
            </g>
          )}
          {spec.relation === 'perpendicular' && (
            <g>
              <line x1="56" y1="54" x2="224" y2="54" stroke="#4A3426" strokeWidth="3.4" strokeLinecap="round" />
              <line x1="140" y1="14" x2="140" y2="90" stroke="#059669" strokeWidth="3.4" strokeLinecap="round" />
              <rect x="140" y="38" width="16" height="16" fill="#ECFDF5" stroke="#059669" strokeWidth="2.4" />
            </g>
          )}
          {spec.relation === 'intersecting' && (
            <g strokeLinecap="round" strokeWidth="3.4">
              <line x1="54" y1="78" x2="226" y2="26" stroke="#EA580C" />
              <line x1="54" y1="28" x2="226" y2="76" stroke="#7C3AED" />
              <circle cx="140" cy="52" r="4.5" fill="#1C1917" />
            </g>
          )}
          {spec.label && (
            <text x="140" y="106" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#44403C">
              {spec.label}
            </text>
          )}
        </svg>
      );
    }

    case 'rectangle-angles': {
      const rx = 64;
      const ry = 18;
      const rw = 152;
      const rh = 72;
      const sq = 13;
      return (
        <svg
          viewBox="0 0 280 116"
          className={`mx-auto max-h-36 w-auto ${className}`}
          role="img"
          aria-label={spec.label ?? 'Rectangle with 4 right angles and 2 pairs of parallel sides'}
        >
          <rect x={rx} y={ry} width={rw} height={rh} fill="#F8FAFC" />
          {/* 4 green 90° right-angle corner squares */}
          <rect x={rx} y={ry} width={sq} height={sq} fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
          <rect x={rx + rw - sq} y={ry} width={sq} height={sq} fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
          <rect x={rx} y={ry + rh - sq} width={sq} height={sq} fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
          <rect x={rx + rw - sq} y={ry + rh - sq} width={sq} height={sq} fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
          {/* Top & bottom parallel pair (blue) */}
          <line x1={rx} y1={ry} x2={rx + rw} y2={ry} stroke="#2563EB" strokeWidth="3.2" strokeLinecap="round" />
          <line x1={rx} y1={ry + rh} x2={rx + rw} y2={ry + rh} stroke="#2563EB" strokeWidth="3.2" strokeLinecap="round" />
          <polyline points="136,13 144,18 136,23" fill="none" stroke="#1D4ED8" strokeWidth="2.2" />
          <polyline points="136,85 144,90 136,95" fill="none" stroke="#1D4ED8" strokeWidth="2.2" />
          {/* Left & right parallel pair (teal) */}
          <line x1={rx} y1={ry} x2={rx} y2={ry + rh} stroke="#0D9488" strokeWidth="3.2" strokeLinecap="round" />
          <line x1={rx + rw} y1={ry} x2={rx + rw} y2={ry + rh} stroke="#0D9488" strokeWidth="3.2" strokeLinecap="round" />
          <polyline points="59,58 64,50 69,58" fill="none" stroke="#0F766E" strokeWidth="2.2" />
          <polyline points="211,58 216,50 221,58" fill="none" stroke="#0F766E" strokeWidth="2.2" />
          {spec.label && (
            <text x="140" y="110" textAnchor="middle" fontSize="12" fontWeight="800" fill="#44403C">
              {spec.label}
            </text>
          )}
        </svg>
      );
    }

    case 'number-line-round': {
      const span = Math.max(1e-9, spec.high - spec.low);
      const frac = Math.max(0, Math.min(1, (spec.value - spec.low) / span));
      const x1 = 36;
      const x2 = 284;
      const px = x1 + frac * (x2 - x1);
      const mx = (x1 + x2) / 2;
      return (
        <svg
          viewBox="0 0 320 82"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={
            revealed
              ? `Number line from ${spec.low} to ${spec.high} showing ${spec.value}`
              : `Number line from ${spec.low} to ${spec.high}`
          }
        >
          <line x1={x1} y1="46" x2={x2} y2="46" stroke="#4A3426" strokeWidth="3" strokeLinecap="round" />
          <line x1={x1} y1="38" x2={x1} y2="54" stroke="#4A3426" strokeWidth="2.5" />
          <line x1={x2} y1="38" x2={x2} y2="54" stroke="#4A3426" strokeWidth="2.5" />
          {spec.showMid !== false && (
            <g>
              <line x1={mx} y1="40" x2={mx} y2="52" stroke="#78716C" strokeWidth="2" />
              <text x={mx} y="72" textAnchor="middle" fontSize="11" fontWeight="700" fill="#78716C">
                {spec.mid.toLocaleString()}
              </text>
            </g>
          )}
          <text x={x1} y="72" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1C1917">
            {spec.low.toLocaleString()}
          </text>
          <text x={x2} y="72" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1C1917">
            {spec.high.toLocaleString()}
          </text>
          <circle cx={px} cy="46" r="6.5" fill="#2563EB" stroke="#4A3426" strokeWidth="2" />
          <rect x={px - 28} y="10" width="56" height="22" rx="8" fill="#EFF6FF" stroke="#2563EB" strokeWidth="1.6" />
          <text x={px} y="25" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#1D4ED8">
            {spec.value.toLocaleString()}
          </text>
        </svg>
      );
    }

    case 'place-value': {
      const raw = String(Math.max(0, Math.floor(spec.value)));
      const digits = raw.length < 3 ? raw.padStart(3, '0') : raw.length > 5 ? raw.slice(-5) : raw;
      const allPlaces: { key: 'ten-thousands' | 'thousands' | 'hundreds' | 'tens' | 'ones'; label: string }[] = [
        { key: 'ten-thousands', label: 'TTh' },
        { key: 'thousands', label: 'Th' },
        { key: 'hundreds', label: 'H' },
        { key: 'tens', label: 'T' },
        { key: 'ones', label: 'O' },
      ];
      const activePlaces = allPlaces.slice(allPlaces.length - digits.length);
      const cols = activePlaces.map((p, idx) => ({ ...p, digit: digits[idx] }));
      const boxW = cols.length === 5 ? 54 : 60;
      const gap = cols.length === 5 ? 6 : 8;
      const totalW = cols.length * boxW + (cols.length - 1) * gap;
      const startX = (320 - totalW) / 2;
      return (
        <svg
          viewBox="0 0 320 84"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={`Place value chart for ${spec.value}`}
        >
          {cols.map((c, idx) => {
            const x = startX + idx * (boxW + gap);
            const active = c.key === spec.highlightPlace;
            return (
              <g key={c.key}>
                <rect
                  x={x}
                  y="10"
                  width={boxW}
                  height="64"
                  rx="12"
                  fill={active ? '#FEF3C7' : '#FAF7F2'}
                  stroke={active ? '#D97706' : '#D8D0C1'}
                  strokeWidth={active ? '2.6' : '1.8'}
                />
                <text x={x + boxW / 2} y="28" textAnchor="middle" fontSize="11" fontWeight="800" fill={active ? '#B45309' : '#78716C'}>
                  {c.label}
                </text>
                <text x={x + boxW / 2} y="60" textAnchor="middle" fontSize="24" fontWeight="800" fill="#1C1917">
                  {c.digit}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    case 'time-jump': {
      const count = Math.max(1, spec.jumps.length);
      const xStart = 36;
      const xEnd = 284;
      const step = (xEnd - xStart) / count;
      return (
        <svg
          viewBox="0 0 320 86"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={`Time jumps starting at ${spec.startLabel}`}
        >
          <line x1={xStart} y1="54" x2={xEnd} y2="54" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" />
          {spec.jumps.map((jmp, i) => {
            const a = xStart + i * step;
            const b = xStart + (i + 1) * step;
            const mid = (a + b) / 2;
            return (
              <g key={i}>
                <path
                  d={`M ${a} 54 Q ${mid} 16 ${b} 54`}
                  fill="none"
                  stroke={i % 2 === 0 ? '#2563EB' : '#0D9488'}
                  strokeWidth="2.8"
                />
                <text x={mid} y="24" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={i % 2 === 0 ? '#1D4ED8' : '#0F766E'}>
                  {jmp}
                </text>
                <circle cx={a} cy="54" r="4" fill="#1C1917" />
              </g>
            );
          })}
          <circle cx={xEnd} cy="54" r="4.5" fill="#EA580C" stroke="#4A3426" strokeWidth="1.5" />
          <text x={xStart} y="76" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1C1917">
            {spec.startLabel}
          </text>
          <text x={xEnd} y="76" textAnchor="middle" fontSize="12" fontWeight="800" fill="#C2410C">
            {spec.endLabel ?? '?'}
          </text>
        </svg>
      );
    }

    case 'line-plot': {
      const n = Math.max(1, spec.marks.length);
      const x1 = 36;
      const x2 = 284;
      const step = n > 1 ? (x2 - x1) / (n - 1) : 0;
      const maxStack = Math.max(1, ...spec.marks.map((m) => m.count));
      const baseLineY = 26 + maxStack * 16 + 10;
      const anyMarkHasFrac = spec.marks.some((m) => hasMathFraction(m.label));
      return (
        <svg
          viewBox={`0 0 320 ${baseLineY + (anyMarkHasFrac ? 40 : 26)}`}
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={spec.title}
        >
          <text x="160" y="15" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1C1917">
            {spec.title}
          </text>
          <line x1="22" y1={baseLineY} x2="298" y2={baseLineY} stroke="#4A3426" strokeWidth="2.6" strokeLinecap="round" />
          {spec.marks.map((m, idx) => {
            const cx = n > 1 ? x1 + idx * step : 160;
            const markHasFrac = hasMathFraction(m.label);
            return (
              <g key={m.label}>
                <line x1={cx} y1={baseLineY - 4} x2={cx} y2={baseLineY + 5} stroke="#4A3426" strokeWidth="2" />
                <SvgMathLabel
                  text={m.label}
                  cx={cx}
                  cy={baseLineY + (markHasFrac ? 22 : 16)}
                  fontSize={11.5}
                  fill="#44403C"
                  maxWidth={n > 1 ? Math.max(42, step - 6) : 120}
                />
                {Array.from({ length: m.count }).map((_, k) => (
                  <text
                    key={k}
                    x={cx}
                    y={baseLineY - 10 - k * 15}
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="900"
                    fill="#2563EB"
                  >
                    ✕
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      );
    }

    case 'symmetry-shape': {
      const cx = 140;
      const cy = 62;
      const showLines = spec.showLines !== false;
      const renderShape = () => {
        switch (spec.shape) {
          case 'square':
            return (
              <g>
                <rect x={cx - 42} y={cy - 42} width="84" height="84" rx="4" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="3" />
                {showLines && (
                  <g stroke="#E11D48" strokeWidth="2.2" strokeDasharray="5 4">
                    <line x1={cx} y1={cy - 52} x2={cx} y2={cy + 52} />
                    <line x1={cx - 52} y1={cy} x2={cx + 52} y2={cy} />
                    <line x1={cx - 50} y1={cy - 50} x2={cx + 50} y2={cy + 50} />
                    <line x1={cx - 50} y1={cy + 50} x2={cx + 50} y2={cy - 50} />
                  </g>
                )}
              </g>
            );
          case 'rectangle':
            return (
              <g>
                <rect x={cx - 60} y={cy - 34} width="120" height="68" rx="4" fill="#DCFCE7" stroke="#15803D" strokeWidth="3" />
                {showLines && (
                  <g stroke="#E11D48" strokeWidth="2.2" strokeDasharray="5 4">
                    <line x1={cx} y1={cy - 46} x2={cx} y2={cy + 46} />
                    <line x1={cx - 72} y1={cy} x2={cx + 72} y2={cy} />
                  </g>
                )}
              </g>
            );
          case 'equilateral-triangle': {
            const r = 48;
            const pts = [0, 1, 2].map((i) => {
              const ang = (-90 + i * 120) * (Math.PI / 180);
              return [cx + r * Math.cos(ang), cy + 6 + r * Math.sin(ang)] as const;
            });
            return (
              <g>
                <polygon
                  points={pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
                  fill="#FEF3C7"
                  stroke="#D97706"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {showLines && (
                  <g stroke="#E11D48" strokeWidth="2.2" strokeDasharray="5 4">
                    {pts.map((p, i) => {
                      const opp1 = pts[(i + 1) % 3];
                      const opp2 = pts[(i + 2) % 3];
                      const mx = (opp1[0] + opp2[0]) / 2;
                      const my = (opp1[1] + opp2[1]) / 2;
                      return <line key={i} x1={p[0]} y1={p[1]} x2={mx} y2={my} />;
                    })}
                  </g>
                )}
              </g>
            );
          }
          case 'isosceles-triangle':
            return (
              <g>
                <polygon
                  points={`${cx},${cy - 44} ${cx - 32},${cy + 42} ${cx + 32},${cy + 42}`}
                  fill="#F3E8FF"
                  stroke="#7C3AED"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {showLines && (
                  <line x1={cx} y1={cy - 52} x2={cx} y2={cy + 50} stroke="#E11D48" strokeWidth="2.4" strokeDasharray="5 4" />
                )}
              </g>
            );
          case 'regular-hexagon': {
            const r = 44;
            const pts = Array.from({ length: 6 }, (_, i) => {
              const ang = (-90 + i * 60) * (Math.PI / 180);
              return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)] as const;
            });
            return (
              <g>
                <polygon
                  points={pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
                  fill="#CCFBF1"
                  stroke="#0D9488"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {showLines && (
                  <g stroke="#E11D48" strokeWidth="2" strokeDasharray="4 4">
                    {[0, 1, 2].map((i) => (
                      <line key={`v-${i}`} x1={pts[i][0]} y1={pts[i][1]} x2={pts[i + 3][0]} y2={pts[i + 3][1]} />
                    ))}
                    {[0, 1, 2].map((i) => {
                      const m1x = (pts[i][0] + pts[(i + 1) % 6][0]) / 2;
                      const m1y = (pts[i][1] + pts[(i + 1) % 6][1]) / 2;
                      const m2x = (pts[i + 3][0] + pts[(i + 4) % 6][0]) / 2;
                      const m2y = (pts[i + 3][1] + pts[(i + 4) % 6][1]) / 2;
                      return <line key={`m-${i}`} x1={m1x} y1={m1y} x2={m2x} y2={m2y} />;
                    })}
                  </g>
                )}
              </g>
            );
          }
          case 'heart':
          default:
            return (
              <g>
                <path
                  d={`M ${cx} ${cy + 40} C ${cx - 56} ${cy + 6} ${cx - 46} ${cy - 44} ${cx} ${cy - 18} C ${cx + 46} ${cy - 44} ${cx + 56} ${cy + 6} ${cx} ${cy + 40} Z`}
                  fill="#FCE7F3"
                  stroke="#DB2777"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {showLines && (
                  <line x1={cx} y1={cy - 44} x2={cx} y2={cy + 48} stroke="#E11D48" strokeWidth="2.4" strokeDasharray="5 4" />
                )}
              </g>
            );
        }
      };

      return (
        <svg
          viewBox="0 0 280 134"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={
            spec.showLines
              ? `Symmetry diagram of ${spec.shape}`
              : 'Polygon symmetry diagram'
          }
        >
          {renderShape()}
          {spec.label && (
            <text x="140" y="126" textAnchor="middle" fontSize="12" fontWeight="800" fill="#44403C">
              {spec.label}
            </text>
          )}
        </svg>
      );
    }

    case 'area-model-2x2': {
      const p11 = spec.aTens * spec.bTens;
      const p12 = spec.aOnes * spec.bTens;
      const p21 = spec.aTens * spec.bOnes;
      const p22 = spec.aOnes * spec.bOnes;
      const hide = Boolean(spec.hideProducts);
      return (
        <svg
          viewBox="0 0 320 148"
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={`2x2 area model for ${spec.aTens + spec.aOnes} times ${spec.bTens + spec.bOnes}`}
        >
          {/* Top headers */}
          <text x="128" y="20" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1D4ED8">
            {spec.aTens}
          </text>
          <text x="197" y="20" textAnchor="middle" fontSize="13" fontWeight="800" fill="#78716C">
            +
          </text>
          <text x="242" y="20" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0D9488">
            {spec.aOnes}
          </text>

          {/* Left headers */}
          <text x="42" y="64" textAnchor="end" fontSize="13" fontWeight="800" fill="#D97706">
            {spec.bTens}
          </text>
          <text x="42" y="114" textAnchor="end" fontSize="13" fontWeight="800" fill="#9333EA">
            {spec.bOnes}
          </text>

          {/* 4 boxes */}
          <rect x="54" y="30" width="146" height="52" fill="#EFF6FF" stroke="#4A3426" strokeWidth="2.4" />
          <rect x="200" y="30" width="84" height="52" fill="#F0FDFA" stroke="#4A3426" strokeWidth="2.4" />
          <rect x="54" y="82" width="146" height="46" fill="#FFFBEB" stroke="#4A3426" strokeWidth="2.4" />
          <rect x="200" y="82" width="84" height="46" fill="#FAF5FF" stroke="#4A3426" strokeWidth="2.4" />

          <text x="127" y="61" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1E3A8A">
            {hide ? `${spec.bTens}×${spec.aTens}` : p11.toLocaleString('en-US')}
          </text>
          <text x="242" y="61" textAnchor="middle" fontSize="14" fontWeight="800" fill="#115E59">
            {hide ? `${spec.bTens}×${spec.aOnes}` : p12.toLocaleString('en-US')}
          </text>
          <text x="127" y="110" textAnchor="middle" fontSize="14" fontWeight="800" fill="#92400E">
            {hide ? `${spec.bOnes}×${spec.aTens}` : p21.toLocaleString('en-US')}
          </text>
          <text x="242" y="110" textAnchor="middle" fontSize="14" fontWeight="800" fill="#6B21A8">
            {hide ? `${spec.bOnes}×${spec.aOnes}` : p22.toLocaleString('en-US')}
          </text>
        </svg>
      );
    }

    case 'coord-grid': {
      const maxC = Math.max(4, Math.min(8, spec.maxCoord));
      const padLeft = 36;
      const padTop = 18;
      const gridSize = 144; // True 1:1 square grid!
      const step = gridSize / maxC;
      const toX = (x: number) => padLeft + x * step;
      const toY = (y: number) => padTop + gridSize - y * step;
      const [px, py] = spec.point;
      return (
        <svg
          viewBox="0 0 216 196"
          className={`mx-auto max-w-[230px] w-full ${className}`}
          role="img"
          aria-label={
            spec.showCoords
              ? `Coordinate grid showing point (${px}, ${py})`
              : 'Coordinate grid with point A'
          }
        >
          {/* Grid lines */}
          {Array.from({ length: maxC + 1 }, (_, i) => {
            const gx = toX(i);
            const gy = toY(i);
            return (
              <g key={i}>
                <line x1={gx} y1={padTop} x2={gx} y2={padTop + gridSize} stroke="#E5DFD3" strokeWidth="1.4" />
                <line x1={padLeft} y1={gy} x2={padLeft + gridSize} y2={gy} stroke="#E5DFD3" strokeWidth="1.4" />
                <text x={gx} y={padTop + gridSize + 15} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#57534E">
                  {i}
                </text>
                {i > 0 && (
                  <text x={padLeft - 10} y={gy + 4} textAnchor="end" fontSize="10.5" fontWeight="800" fill="#57534E">
                    {i}
                  </text>
                )}
              </g>
            );
          })}

          {/* Axes */}
          <line x1={padLeft} y1={padTop + gridSize} x2={padLeft + gridSize + 8} y2={padTop + gridSize} stroke="#4A3426" strokeWidth="2.4" />
          <line x1={padLeft} y1={padTop - 8} x2={padLeft} y2={padTop + gridSize} stroke="#4A3426" strokeWidth="2.4" />
          <text x={padLeft + gridSize + 14} y={padTop + gridSize + 4} fontSize="11" fontWeight="900" fill="#2563EB">
            x
          </text>
          <text x={padLeft - 2} y={padTop - 10} textAnchor="middle" fontSize="11" fontWeight="900" fill="#DB2777">
            y
          </text>

          {/* Optional second point & Manhattan guide */}
          {spec.secondPoint && (() => {
            const [bx, by] = spec.secondPoint;
            const bLabelX = toX(bx) > padLeft + gridSize - 38 ? toX(bx) - 8 : toX(bx) + 8;
            const bAnchor = toX(bx) > padLeft + gridSize - 38 ? 'end' : 'start';
            return (
              <g>
                <polyline
                  points={`${toX(px)},${toY(py)} ${toX(bx)},${toY(py)} ${toX(bx)},${toY(by)}`}
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                />
                <circle cx={toX(bx)} cy={toY(by)} r="6" fill="#0D9488" stroke="#4A3426" strokeWidth="2" />
                <text
                  x={bLabelX}
                  y={Math.max(padTop + 12, toY(by) - 8)}
                  textAnchor={bAnchor}
                  fontSize="11"
                  fontWeight="900"
                  fill="#0F766E"
                >
                  {spec.showCoords ? `B (${bx}, ${by})` : 'B'}
                </text>
              </g>
            );
          })()}

          {/* Primary Point */}
          <circle cx={toX(px)} cy={toY(py)} r="6.5" fill="#E11D48" stroke="#4A3426" strokeWidth="2" />
          <text
            x={toX(px) > padLeft + gridSize - 42 ? toX(px) - 9 : toX(px) + 9}
            textAnchor={toX(px) > padLeft + gridSize - 42 ? 'end' : 'start'}
            y={Math.max(padTop + 12, toY(py) - 8)}
            fontSize="11"
            fontWeight="900"
            fill="#BE123C"
          >
            {spec.showCoords ? `A (${px}, ${py})` : 'A'}
          </text>

          {spec.label && (
            <text x="108" y="191" textAnchor="middle" fontSize="11" fontWeight="800" fill="#44403C">
              {spec.label}
            </text>
          )}
        </svg>
      );
    }

    case 'us-money': {
      const bills = spec.bills ?? [];
      const coins = spec.coins ?? [];
      const width = 360;
      const headerH = 30;
      const billW = 84;
      const billH = 40;
      const billGap = 12;
      const billCols = 3;
      const billRows = bills.length > 0 ? Math.ceil(bills.length / billCols) : 0;
      const billsSectionH = billRows > 0 ? billRows * (billH + 10) + 6 : 0;

      const coinPitchX = 54;
      const coinPitchY = 52;
      const coinCols = 6;
      const coinRows = coins.length > 0 ? Math.ceil(coins.length / coinCols) : 0;
      const coinsSectionH = coinRows > 0 ? coinRows * coinPitchY + 8 : 0;

      const height = Math.max(92, headerH + billsSectionH + coinsSectionH + 14);
      const billsTopY = headerH + 8;
      const coinsTopY = billsTopY + billsSectionH + (billRows > 0 && coinRows > 0 ? 4 : 0);

      const coinStyle = (c: 'quarter' | 'dime' | 'nickel' | 'penny') => {
        switch (c) {
          case 'quarter':
            return { r: 22, label: '25¢', sub: 'Q', fill: `url(#${uid}-silver)`, rim: '#64748B', text: '#1E293B', fs: 11.5 };
          case 'nickel':
            return { r: 19, label: '5¢', sub: 'N', fill: `url(#${uid}-silver)`, rim: '#64748B', text: '#1E293B', fs: 11 };
          case 'penny':
            return { r: 17.5, label: '1¢', sub: 'P', fill: `url(#${uid}-copper)`, rim: '#92400E', text: '#451A03', fs: 10.5 };
          case 'dime':
            return { r: 15.5, label: '10¢', sub: 'D', fill: `url(#${uid}-silver)`, rim: '#64748B', text: '#1E293B', fs: 9.5 };
        }
      };

      const ariaDesc =
        spec.mode === 'change'
          ? `U.S. money payment visual with ${bills.length} bill${bills.length === 1 ? '' : 's'}${spec.priceLabel ? ` for price ${spec.priceLabel}` : ''}`
          : `U.S. money counting visual with ${bills.length} bill${bills.length === 1 ? '' : 's'} and ${coins.length} coin${coins.length === 1 ? '' : 's'}`;

      return (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className={`mx-auto max-w-md w-full h-auto select-none ${className}`}
          role="img"
          aria-label={ariaDesc}
        >
          <defs>
            <radialGradient id={`${uid}-silver`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="60%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#94A3B8" />
            </radialGradient>
            <radialGradient id={`${uid}-copper`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="55%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#B45309" />
            </radialGradient>
            <linearGradient id={`${uid}-bill`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DCFCE7" />
              <stop offset="50%" stopColor="#BBF7D0" />
              <stop offset="100%" stopColor="#86EFAC" />
            </linearGradient>
          </defs>

          {/* Outer Tray */}
          <rect
            x="2"
            y="2"
            width={width - 4}
            height={height - 4}
            rx="16"
            fill="#FFFFFF"
            stroke="#E5DFD3"
            strokeWidth="1.8"
          />

          {/* Top Banner (Zero Spoiler) */}
          <rect x="10" y="8" width={width - 20} height="22" rx="11" fill="#FEF3C7" />
          <text
            x={width / 2}
            y="22.5"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill="#92400E"
          >
            {spec.mode === 'change' && spec.priceLabel
              ? `Item Price: ${spec.priceLabel}   ·   Paid With:`
              : 'Count the U.S. Bills & Coins'}
          </text>

          {/* U.S. Bills */}
          {bills.map((denom, idx) => {
            const row = Math.floor(idx / billCols);
            const col = idx % billCols;
            const rowItems = Math.min(billCols, bills.length - row * billCols);
            const rowTotalW = rowItems * billW + (rowItems - 1) * billGap;
            const x = (width - rowTotalW) / 2 + col * (billW + billGap);
            const y = billsTopY + row * (billH + 10);
            return (
              <g key={`bill-${idx}`}>
                <rect
                  x={x}
                  y={y}
                  width={billW}
                  height={billH}
                  rx="6"
                  fill={`url(#${uid}-bill)`}
                  stroke="#166534"
                  strokeWidth="1.8"
                />
                <rect
                  x={x + 4}
                  y={y + 4}
                  width={billW - 8}
                  height={billH - 8}
                  rx="3"
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="1"
                  strokeDasharray="2 1.5"
                />
                <ellipse
                  cx={x + billW / 2}
                  cy={y + billH / 2}
                  rx="16"
                  ry="12"
                  fill="#F0FDF4"
                  stroke="#15803D"
                  strokeWidth="1.2"
                />
                <text
                  x={x + billW / 2}
                  y={y + billH / 2 + 4.5}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="900"
                  fill="#14532D"
                >
                  ${denom}
                </text>
                <text x={x + 8} y={y + 13} fontSize="8" fontWeight="800" fill="#166534">
                  ${denom}
                </text>
                <text
                  x={x + billW - 8}
                  y={y + billH - 7}
                  textAnchor="end"
                  fontSize="8"
                  fontWeight="800"
                  fill="#166534"
                >
                  ${denom}
                </text>
              </g>
            );
          })}

          {/* U.S. Coins */}
          {coins.map((c, idx) => {
            const st = coinStyle(c);
            const row = Math.floor(idx / coinCols);
            const col = idx % coinCols;
            const rowItems = Math.min(coinCols, coins.length - row * coinCols);
            const rowW = (rowItems - 1) * coinPitchX;
            const cx = width / 2 - rowW / 2 + col * coinPitchX;
            const cy = coinsTopY + 24 + row * coinPitchY;
            return (
              <g key={`coin-${idx}`}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={st.r}
                  fill={st.fill}
                  stroke={st.rim}
                  strokeWidth="1.8"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={st.r - 3}
                  fill="none"
                  stroke={st.rim}
                  strokeWidth="0.8"
                  opacity="0.55"
                />
                <text
                  x={cx}
                  y={cy + 1.5}
                  textAnchor="middle"
                  fontSize={st.fs}
                  fontWeight="900"
                  fill={st.text}
                >
                  {st.label}
                </text>
                <text
                  x={cx}
                  y={cy + 10.5}
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="800"
                  fill={st.text}
                  opacity="0.75"
                >
                  {st.sub}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    case 'volume-prism': {
      const L = Math.max(1, Math.min(8, Math.round(spec.length)));
      const W = Math.max(1, Math.min(6, Math.round(spec.width)));
      const H = Math.max(1, Math.min(6, Math.round(spec.height)));
      const unitLabel = spec.unit ?? 'units';
      const svgW = 320;
      const svgH = spec.showVolume ? 204 : 186;
      const topOffset = spec.showVolume ? 26 : 12;
      const availH = svgH - topOffset - 30;
      const baseUx = 18;
      const baseUy = 9.5;
      const baseUz = 18;
      const scale = Math.min(
        1,
        210 / ((L + W) * baseUx),
        availH / (H * baseUz + (L + W) * baseUy),
      );
      const ux = baseUx * scale;
      const uy = baseUy * scale;
      const uz = baseUz * scale;

      // Bounding box of prism [0..L] x [0..W] x [0..H] around origin (0, 0)
      const rawMinX = -W * ux;
      const rawMaxX = L * ux;
      const rawMinY = -H * uz;
      const rawMaxY = (L + W) * uy;
      const ox = svgW / 2 - (rawMinX + rawMaxX) / 2 - 8;
      const oy = topOffset + (availH - (rawMaxY - rawMinY)) / 2 - rawMinY;

      const proj = (x: number, y: number, z: number): [number, number] => [
        ox + (x - y) * ux,
        oy + (x + y) * uy - z * uz,
      ];
      const pts = (coords: [number, number][]) =>
        coords.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');

      const cubes: React.ReactNode[] = [];
      for (let iz = 0; iz < H; iz += 1) {
        for (let ix = 0; ix < L; ix += 1) {
          for (let iy = 0; iy < W; iy += 1) {
            const topFace = pts([
              proj(ix, iy, iz + 1),
              proj(ix + 1, iy, iz + 1),
              proj(ix + 1, iy + 1, iz + 1),
              proj(ix, iy + 1, iz + 1),
            ]);
            const leftFace = pts([
              proj(ix, iy + 1, iz + 1),
              proj(ix + 1, iy + 1, iz + 1),
              proj(ix + 1, iy + 1, iz),
              proj(ix, iy + 1, iz),
            ]);
            const rightFace = pts([
              proj(ix + 1, iy, iz + 1),
              proj(ix + 1, iy + 1, iz + 1),
              proj(ix + 1, iy + 1, iz),
              proj(ix + 1, iy, iz),
            ]);
            cubes.push(
              <g key={`c-${ix}-${iy}-${iz}`}>
                <polygon points={leftFace} fill={`url(#${uid}-vp-left)`} stroke="#1E3A8A" strokeWidth="1" strokeLinejoin="round" />
                <polygon points={rightFace} fill={`url(#${uid}-vp-right)`} stroke="#1E3A8A" strokeWidth="1" strokeLinejoin="round" />
                <polygon points={topFace} fill={`url(#${uid}-vp-top)`} stroke="#1E3A8A" strokeWidth="1" strokeLinejoin="round" />
              </g>,
            );
          }
        }
      }

      // Edge label midpoints positioned cleanly outside the 3D silhouette
      const [lx1, ly1] = proj(0, W, 0);
      const [lx2, ly2] = proj(L, W, 0);
      const [wx1, wy1] = proj(L, 0, 0);
      const [wx2, wy2] = proj(L, W, 0);
      const [hx1, hy1] = proj(L, 0, 0);
      const [hx2, hy2] = proj(L, 0, H);

      return (
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className={`mx-auto max-w-xs w-full ${className}`}
          role="img"
          aria-label={
            spec.showVolume
              ? `3D rectangular prism ${L} by ${W} by ${H} ${unitLabel}, volume ${L * W * H} cubic ${unitLabel}`
              : `3D rectangular prism with length ${L}, width ${W}, and height ${H} ${unitLabel}`
          }
        >
          <defs>
            <linearGradient id={`${uid}-vp-top`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#7DD3FC" />
            </linearGradient>
            <linearGradient id={`${uid}-vp-left`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <linearGradient id={`${uid}-vp-right`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>

          {spec.showVolume && (
            <g>
              <rect x="44" y="4" width="232" height="20" rx="10" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.2" />
              <text x="160" y="18" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1E3A8A">
                V = {L} × {W} × {H} = {L * W * H} cubic {unitLabel}
              </text>
            </g>
          )}

          {cubes}

          {/* Length label (front-left bottom edge) */}
          <text
            x={(lx1 + lx2) / 2 - 14}
            y={(ly1 + ly2) / 2 + 16}
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            fill="#0F766E"
          >
            L = {L}
          </text>

          {/* Width label (front-right bottom edge) */}
          <text
            x={(wx1 + wx2) / 2 + 18}
            y={(wy1 + wy2) / 2 + 16}
            textAnchor="middle"
            fontSize="11"
            fontWeight="900"
            fill="#B45309"
          >
            W = {W}
          </text>

          {/* Height label (far-right vertical edge) */}
          <text
            x={(hx1 + hx2) / 2 + 14}
            y={(hy1 + hy2) / 2 + 4}
            textAnchor="start"
            fontSize="11"
            fontWeight="900"
            fill="#6D28D9"
          >
            H = {H}
          </text>
        </svg>
      );
    }

    case 'circle-parts': {
      const unit = spec.unit ?? 'cm';
      const r = spec.radius;
      const d = r * 2;
      const showR = spec.hideMeasure !== 'radius' || revealed;
      const showD = spec.hideMeasure !== 'diameter' || revealed;
      const aria =
        showR && showD
          ? `Circle with radius ${r} ${unit} and diameter ${d} ${unit}`
          : 'Circle geometry diagram';
      return (
        <svg
          viewBox="0 0 320 190"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={aria}
          data-math-visual="circle-parts"
        >
          <rect x="8" y="8" width="304" height="174" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="1.8" />
          <circle cx="160" cy="92" r="58" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
          {/* Diameter line (horizontal) */}
          {(spec.highlight === 'diameter' || spec.highlight === 'both') && (
            <g>
              <line x1="102" y1="92" x2="218" y2="92" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" />
              <text x="160" y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill="#B45309">
                {showD ? `d = ${d} ${unit} (直徑)` : '?'}
              </text>
            </g>
          )}
          {/* Radius line (center to upper-right) */}
          {(spec.highlight === 'radius' || spec.highlight === 'both') && (
            <g>
              <line x1="160" y1="92" x2="201" y2="51" stroke="#DC2626" strokeWidth="3.2" strokeLinecap="round" />
              <text x="214" y="48" textAnchor="start" fontSize="11" fontWeight="900" fill="#B91C1C">
                {showR ? `r = ${r} ${unit}` : '?'}
              </text>
            </g>
          )}
          {/* Center point O */}
          <circle cx="160" cy="92" r="4.5" fill="#1E3A8A" />
          <text x="150" y="84" textAnchor="end" fontSize="10.5" fontWeight="900" fill="#1E3A8A">
            O (圓心)
          </text>
          {spec.caption && (
            <text x="160" y="170" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1E40AF">
              {spec.caption}
            </text>
          )}
        </svg>
      );
    }

    case 'quadrilateral-card': {
      const showLabel = Boolean(spec.showName) || revealed;
      const meta: Record<
        'parallelogram' | 'rhombus' | 'trapezoid' | 'rectangle' | 'square',
        { points: string; fill: string; stroke: string; name: string; trait: string }
      > = {
        parallelogram: {
          points: '96,46 244,46 218,128 70,128',
          fill: '#DBEAFE',
          stroke: '#2563EB',
          name: 'Parallelogram 平行四邊形',
          trait: '2 pairs of parallel opposite sides',
        },
        rhombus: {
          points: '160,34 236,88 160,142 84,88',
          fill: '#FCE7F3',
          stroke: '#DB2777',
          name: 'Rhombus 菱形',
          trait: '4 equal sides, opposite sides parallel',
        },
        trapezoid: {
          points: '112,46 208,46 246,128 74,128',
          fill: '#FEF3C7',
          stroke: '#D97706',
          name: 'Trapezoid 梯形',
          trait: 'Exactly 1 pair of parallel sides',
        },
        rectangle: {
          points: '84,48 236,48 236,128 84,128',
          fill: '#DCFCE7',
          stroke: '#16A34A',
          name: 'Rectangle 長方形',
          trait: '4 right angles, opposite sides equal',
        },
        square: {
          points: '114,42 206,42 206,134 114,134',
          fill: '#EDE9FE',
          stroke: '#7C3AED',
          name: 'Square 正方形',
          trait: '4 equal sides + 4 right angles',
        },
      };
      const m = meta[spec.shape];
      return (
        <svg
          viewBox="0 0 320 185"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={showLabel ? m.name : 'Quadrilateral shape diagram'}
          data-math-visual="quadrilateral-card"
        >
          <rect x="8" y="8" width="304" height="169" rx="16" fill="#FAF8F4" stroke="#E2E8F0" strokeWidth="1.8" />
          <polygon points={m.points} fill={m.fill} stroke={m.stroke} strokeWidth="3.2" strokeLinejoin="round" />
          {/* Right-angle markers for rectangle/square */}
          {(spec.shape === 'rectangle' || spec.shape === 'square') && (
            <path
              d={spec.shape === 'rectangle' ? 'M 84 116 L 96 116 L 96 128' : 'M 114 122 L 126 122 L 126 134'}
              fill="none"
              stroke={m.stroke}
              strokeWidth="2"
            />
          )}
          {/* Equal-side tick marks for rhombus/square */}
          {spec.shape === 'rhombus' && (
            <g stroke="#9D174D" strokeWidth="2.4">
              <line x1="118" y1="56" x2="126" y2="66" />
              <line x1="194" y1="66" x2="202" y2="56" />
              <line x1="194" y1="110" x2="202" y2="120" />
              <line x1="118" y1="120" x2="126" y2="110" />
            </g>
          )}
          {/* Parallel arrows on top & bottom for trapezoid / parallelogram */}
          {(spec.shape === 'trapezoid' || spec.shape === 'parallelogram') && (
            <g fill={m.stroke}>
              <polygon points="164,46 155,41 155,51" />
              <polygon points="164,128 155,123 155,133" />
            </g>
          )}
          {/* Second pair of parallel double-chevrons on left & right slanted sides for parallelogram */}
          {spec.shape === 'parallelogram' && (
            <g fill="none" stroke={m.stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M 78.8 83.6 L 85.7 78.4 L 88.3 86.6" />
              <path d="M 75.8 93.2 L 82.7 88.0 L 85.3 96.2" />
              <path d="M 226.8 83.6 L 233.7 78.4 L 236.3 86.6" />
              <path d="M 223.8 93.2 L 230.7 88.0 L 233.3 96.2" />
            </g>
          )}
          <text x="160" y="162" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#4A3426">
            {showLabel ? m.name : spec.caption ?? 'Which quadrilateral is this?'}
          </text>
        </svg>
      );
    }

    case 'polygon-area': {
      const unit = spec.unit ?? 'cm';
      const showAns = Boolean(spec.showArea) || revealed;
      const areaVal =
        spec.shape === 'parallelogram'
          ? spec.base * spec.height
          : spec.shape === 'triangle'
            ? (spec.base * spec.height) / 2
            : (((spec.topBase ?? spec.base) + spec.base) * spec.height) / 2;
      const polyPoints =
        spec.shape === 'parallelogram'
          ? '96,42 248,42 216,130 64,130'
          : spec.shape === 'triangle'
            ? '140,38 262,130 62,130'
            : '112,42 208,42 246,130 74,130';
      const hx = spec.shape === 'parallelogram' ? 96 : spec.shape === 'triangle' ? 140 : 112;
      const hy = spec.shape === 'triangle' ? 106 : 90;
      const hLabelX = spec.shape === 'triangle' ? hx + 10 : hx + 16;
      return (
        <svg
          viewBox="0 0 320 190"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={`${spec.shape} with base ${spec.base} ${unit} and height ${spec.height} ${unit}`}
          data-math-visual="polygon-area"
        >
          <rect x="8" y="8" width="304" height="174" rx="16" fill="#FAF8F4" stroke="#E2D9CE" strokeWidth="1.8" />
          <polygon points={polyPoints} fill="#DBEAFE" stroke="#2563EB" strokeWidth="3" strokeLinejoin="round" />
          {/* Dashed perpendicular height */}
          <line x1={hx} y1={spec.shape === 'triangle' ? 38 : 42} x2={hx} y2="130" stroke="#DC2626" strokeWidth="2.4" strokeDasharray="5 4" />
          <path d={`M ${hx} 118 L ${hx + 12} 118 L ${hx + 12} 130`} fill="none" stroke="#DC2626" strokeWidth="2" />
          <text x={hLabelX} y={hy} textAnchor="start" fontSize="11.5" fontWeight="900" fill="#B91C1C">
            h = {spec.height} {unit}
          </text>
          {spec.shape === 'parallelogram' && spec.slantSide !== undefined && (
            <text x="240" y="92" textAnchor="start" fontSize="10.5" fontWeight="800" fill="#B45309">
              side = {spec.slantSide} {unit}
            </text>
          )}
          {spec.shape === 'trapezoid' && spec.topBase !== undefined && (
            <text x="160" y="34" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1D4ED8">
              top a = {spec.topBase} {unit}
            </text>
          )}
          <text x="160" y="148" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1E3A8A">
            base b = {spec.base} {unit}
          </text>
          <text x="160" y="170" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F766E">
            {showAns ? `Area = ${areaVal} sq ${unit}` : 'Area = ?'}
          </text>
        </svg>
      );
    }

    case 'triangular-prism': {
      const unit = spec.unit ?? 'cm';
      const isSurface = spec.mode === 'surface-area';
      const showAns = Boolean(spec.showVolume) || revealed;
      const computedBase =
        spec.triBase !== undefined && spec.triHeight !== undefined
          ? (spec.triBase * spec.triHeight) / 2
          : (spec.baseArea ?? 12);
      const vol = computedBase * spec.length;
      const sa =
        spec.basePerimeter !== undefined
          ? 2 * computedBase + spec.basePerimeter * spec.length
          : undefined;
      return (
        <svg
          viewBox="0 0 320 198"
          className={`mx-auto max-h-48 w-auto ${className}`}
          role="img"
          aria-label={
            isSurface
              ? showAns && sa !== undefined
                ? `Triangular prism with base area ${computedBase} square ${unit}, length ${spec.length} ${unit}, surface area ${sa} square ${unit}`
                : `Triangular prism surface area diagram with length ${spec.length} ${unit}`
              : showAns
                ? `Triangular prism with base area ${computedBase} square ${unit}, height ${spec.length} ${unit}, volume ${vol} cubic ${unit}`
                : `Triangular prism with length ${spec.length} ${unit}`
          }
          data-math-visual="triangular-prism"
        >
          <defs>
            <linearGradient id={`${uid}-tp-front`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A5F3FC" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
            <linearGradient id={`${uid}-tp-side`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="304" height="182" rx="16" fill="#FAF8F4" stroke="#E2D9CE" strokeWidth="1.8" />
          {/* Top formula pill */}
          <rect x="26" y="16" width="268" height="22" rx="11" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.3" />
          <text x="160" y="31" textAnchor="middle" fontSize="10.4" fontWeight="900" fill="#1E3A8A">
            {isSurface
              ? showAns && sa !== undefined
                ? `SA = 2×${computedBase} + ${spec.basePerimeter}×${spec.length} = ${sa} ${unit}²`
                : 'SA = 2 Bases + Lateral Faces = ?'
              : showAns
                ? `V = Base × H = ${computedBase} × ${spec.length} = ${vol} ${unit}³`
                : 'V = Base Area × Height = ?'}
          </text>
          {/* Hidden back edges */}
          <line x1="166" y1="120" x2="262" y2="120" stroke="#78716C" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="166" y1="120" x2="210" y2="54" stroke="#78716C" strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="66" y1="152" x2="166" y2="120" stroke="#78716C" strokeWidth="1.5" strokeDasharray="4 4" />
          {/* Side roof face */}
          <polygon points="110,74 210,54 262,120 162,152" fill={`url(#${uid}-tp-side)`} stroke="#4A3426" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Front triangular base face */}
          <polygon points="66,152 162,152 110,74" fill={`url(#${uid}-tp-front)`} stroke="#4A3426" strokeWidth="2.6" strokeLinejoin="round" />
          {spec.triBase !== undefined && spec.triHeight !== undefined ? (
            <g>
              <line x1="110" y1="74" x2="110" y2="152" stroke="#DC2626" strokeWidth="2" strokeDasharray="4 3" />
              <path d="M 110 142 L 120 142 L 120 152" fill="none" stroke="#DC2626" strokeWidth="1.8" />
              <text x="116" y="122" textAnchor="start" fontSize="10.5" fontWeight="900" fill="#B91C1C">
                h={spec.triHeight}
              </text>
              <text x="114" y="170" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F766E">
                base = {spec.triBase} {unit}
              </text>
            </g>
          ) : (
            <g>
              <rect x="74" y="118" width="76" height="22" rx="7" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.4" />
              <text x="112" y="133" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">
                Base {computedBase} {unit}²
              </text>
            </g>
          )}
          {/* Extruded prism length/height dimension */}
          <line x1="168" y1="158" x2="266" y2="126" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" />
          <text x="230" y="158" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#B45309">
            {spec.triBase !== undefined ? `L = ${spec.length} ${unit}` : `H = ${spec.length} ${unit}`}
          </text>
        </svg>
      );
    }

    case 'cylinder-volume': {
      const unit = spec.unit ?? 'cm';
      const isSurface = spec.mode === 'surface-area';
      const showAns = Boolean(spec.showVolume) || revealed;
      const fmtScaled100 = (n: number) => {
        const w = Math.floor(n / 100);
        const r = n % 100;
        return r === 0 ? String(w) : `${w}.${String(r).padStart(2, '0').replace(/0+$/, '')}`;
      };
      const volH = spec.radius * spec.radius * 314 * spec.height;
      const cleanVol = fmtScaled100(volH);
      const saH = (2 * spec.radius * spec.radius + 2 * spec.radius * spec.height) * 314;
      const cleanSa = fmtScaled100(saH);
      return (
        <svg
          viewBox="0 0 320 202"
          className={`mx-auto max-h-48 w-auto ${className}`}
          role="img"
          aria-label={
            isSurface
              ? showAns
                ? `Cylinder with radius ${spec.radius} ${unit}, height ${spec.height} ${unit}, surface area ${cleanSa} square ${unit}`
                : `Cylinder surface area diagram with radius ${spec.radius} ${unit} and height ${spec.height} ${unit}`
              : showAns
                ? `Cylinder with radius ${spec.radius} ${unit}, height ${spec.height} ${unit}, volume ${cleanVol} cubic ${unit}`
                : `Cylinder with radius ${spec.radius} ${unit} and height ${spec.height} ${unit}`
          }
          data-math-visual="cylinder-volume"
        >
          <defs>
            <linearGradient id={`${uid}-cyl-body`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="42%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <linearGradient id={`${uid}-cyl-top`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="304" height="186" rx="16" fill="#FAF8F4" stroke="#E2D9CE" strokeWidth="1.8" />
          <rect x="20" y="16" width="280" height="22" rx="11" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.3" />
          <text x="160" y="31" textAnchor="middle" fontSize="10.4" fontWeight="900" fill="#1E3A8A">
            {isSurface
              ? showAns
                ? `SA = 2 Circles + Curved Side = ${cleanSa} ${unit}²`
                : 'SA = 2 Circles + Curved Side = ?'
              : showAns
                ? `V = ${spec.radius}×${spec.radius}×3.14×${spec.height} = ${cleanVol} ${unit}³`
                : 'V = r × r × 3.14 × h = ?'}
          </text>
          {/* Cylinder side body */}
          <path
            d="M 96 72 L 96 154 A 56 18 0 0 0 208 154 L 208 72 Z"
            fill={`url(#${uid}-cyl-body)`}
            stroke="#4A3426"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Hidden bottom back arc */}
          <path
            d="M 96 154 A 56 18 0 0 1 208 154"
            fill="none"
            stroke="#1E3A8A"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          {/* Top circular base */}
          <ellipse cx="152" cy="72" rx="56" ry="18" fill={`url(#${uid}-cyl-top)`} stroke="#4A3426" strokeWidth="2.5" />
          {/* Center & radius */}
          <circle cx="152" cy="72" r="3.8" fill="#DC2626" />
          <line x1="152" y1="72" x2="208" y2="72" stroke="#DC2626" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="158" y="47" width="60" height="19" rx="8" fill="#FEF2F2" stroke="#FCA5A5" strokeWidth="1.2" />
          <text x="188" y="60" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B91C1C">
            r = {spec.radius} {unit}
          </text>
          {/* Height dimension bracket on the right */}
          <line x1="226" y1="72" x2="226" y2="154" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="220" y1="72" x2="232" y2="72" stroke="#B45309" strokeWidth="2" />
          <line x1="220" y1="154" x2="232" y2="154" stroke="#B45309" strokeWidth="2" />
          <text x="236" y="117" textAnchor="start" fontSize="11.5" fontWeight="900" fill="#B45309">
            h = {spec.height} {unit}
          </text>
          <text x="152" y="184" textAnchor="middle" fontSize="10" fontWeight="800" fill="#5C4033">
            {isSurface
              ? '2 Circles (兩底圓) + Curved Side (側面展開長方形)'
              : 'Circle Base (圓底面積) × Height (柱高)'}
          </text>
        </svg>
      );
    }

    case 'tree-interval': {
      const unit = spec.unit ?? 'm';
      const showAns = Boolean(spec.showCount) || revealed;
      const intervals = Math.max(1, Math.round(spec.totalLength / Math.max(1, spec.gap)));
      const count =
        spec.ends === 'both' ? intervals + 1 : spec.ends === 'neither' ? Math.max(0, intervals - 1) : intervals;
      const ruleText =
        spec.ends === 'both'
          ? 'Both ends → gaps + 1'
          : spec.ends === 'neither'
            ? 'Neither end → gaps − 1'
            : 'One end only → gaps';
      const conditionText =
        spec.ends === 'both'
          ? 'Both ends planted'
          : spec.ends === 'neither'
            ? 'No light at either end'
            : 'One end only';
      // Always render a schematic 3-gap + ellipsis + 1-gap road so visual never leaks exact count or crowds
      const markers = [
        { x: 42, idx: 0, label: '0', hasItem: spec.ends === 'both' || spec.ends === 'one' },
        { x: 102, idx: 1, label: `${spec.gap}`, hasItem: true },
        { x: 162, idx: 2, label: `${spec.gap * 2}`, hasItem: true },
        { x: 278, idx: 3, label: `${spec.totalLength} ${unit}`, hasItem: spec.ends === 'both' },
      ];
      const isLights = spec.ends === 'neither';
      return (
        <svg
          viewBox="0 0 320 190"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={
            showAns
              ? `Interval road of ${spec.totalLength} ${unit} spaced every ${spec.gap} ${unit}, ${count} items`
              : `Interval road of ${spec.totalLength} ${unit} spaced every ${spec.gap} ${unit}`
          }
          data-math-visual="tree-interval"
        >
          <rect x="8" y="8" width="304" height="174" rx="16" fill="#FAF8F4" stroke="#E2D9CE" strokeWidth="1.8" />
          <rect x="26" y="16" width="268" height="22" rx="11" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="1.3" />
          <text x="160" y="31" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#065F46">
            {showAns
              ? `${intervals} gaps → ${count} ${isLights ? 'lights' : 'trees'} (${ruleText})`
              : `Road ${spec.totalLength} ${unit} · Every ${spec.gap} ${unit} · ${conditionText}`}
          </text>
          {/* Road strip */}
          <rect x="34" y="116" width="252" height="16" rx="8" fill="#E7E5E4" stroke="#5C4033" strokeWidth="1.8" />
          <line x1="46" y1="124" x2="274" y2="124" stroke="#A8A29E" strokeWidth="1.6" strokeDasharray="8 6" />
          {/* Gap bracket */}
          <path d="M 42 138 L 42 146 L 102 146 L 102 138" fill="none" stroke="#D97706" strokeWidth="2" />
          <text x="72" y="161" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B45309">
            gap = {spec.gap} {unit}
          </text>
          {/* Ellipsis in middle */}
          <text x="220" y="102" textAnchor="middle" fontSize="18" fontWeight="900" fill="#78716C">
            · · ·
          </text>
          {/* Representative markers */}
          {markers.map((m) => (
            <g key={m.idx}>
              <line x1={m.x} y1="112" x2={m.x} y2="134" stroke="#4A3426" strokeWidth="2" />
              {m.hasItem ? (
                isLights ? (
                  <g>
                    <line x1={m.x} y1="112" x2={m.x} y2="68" stroke="#5C4033" strokeWidth="3" strokeLinecap="round" />
                    <circle cx={m.x} cy="64" r="9" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
                  </g>
                ) : (
                  <g>
                    <rect x={m.x - 3} y="92" width="6" height="22" rx="2" fill="#92400E" />
                    <circle cx={m.x} cy="80" r="14" fill="#22C55E" stroke="#15803D" strokeWidth="2.2" />
                  </g>
                )
              ) : (
                <g>
                  <circle cx={m.x} cy="88" r="10" fill="#FEE2E2" stroke="#DC2626" strokeWidth="2" strokeDasharray="3 2" />
                  <line x1={m.x - 4} y1="84" x2={m.x + 4} y2="92" stroke="#DC2626" strokeWidth="2" />
                  <line x1={m.x + 4} y1="84" x2={m.x - 4} y2="92" stroke="#DC2626" strokeWidth="2" />
                </g>
              )}
              <text x={m.x} y="176" textAnchor="middle" fontSize="10" fontWeight="800" fill="#4A3426">
                {m.label}
              </text>
            </g>
          ))}
        </svg>
      );
    }

    case 'tw-en-place-value': {
      const raw = String(Math.max(0, Math.floor(spec.value)));
      const padded = raw.padStart(Math.max(8, raw.length), '0');
      const yiPart = padded.slice(0, padded.length - 8).replace(/^0+/, '');
      const wanPart = padded.slice(padded.length - 8, padded.length - 4);
      const gePart = padded.slice(padded.length - 4);
      const enFormatted = spec.value.toLocaleString('en-US');
      return (
        <svg
          viewBox="0 0 340 185"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={`Taiwan 4-digit and English 3-digit grouping for ${enFormatted}`}
          data-math-visual="tw-en-place-value"
        >
          <rect x="8" y="8" width="324" height="169" rx="16" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="1.8" />
          <text x="170" y="30" textAnchor="middle" fontSize="11" fontWeight="900" fill="#92400E">
            台灣 4 位一節（億｜萬｜個）
          </text>
          {/* 3 Taiwanese 4-digit group boxes */}
          <rect x="26" y="40" width="84" height="48" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
          <text x="68" y="60" textAnchor="middle" fontSize="15" fontWeight="900" fill="#B45309">
            {yiPart || '0'}
          </text>
          <text x="68" y="79" textAnchor="middle" fontSize="10" fontWeight="900" fill="#92400E">億級 (10⁸)</text>

          <rect x="128" y="40" width="84" height="48" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
          <text x="170" y="60" textAnchor="middle" fontSize="15" fontWeight="900" fill="#1D4ED8">
            {wanPart}
          </text>
          <text x="170" y="79" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1E40AF">萬級 (10⁴)</text>

          <rect x="230" y="40" width="84" height="48" rx="10" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
          <text x="272" y="60" textAnchor="middle" fontSize="15" fontWeight="900" fill="#15803D">
            {gePart}
          </text>
          <text x="272" y="79" textAnchor="middle" fontSize="10" fontWeight="900" fill="#166534">個級 (1)</text>

          {spec.mode === 'compare' && (
            <g>
              <rect x="34" y="102" width="272" height="42" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.6" />
              <text x="170" y="120" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#475569">
                English 3-Digit Grouping (M / K / Ones)
              </text>
              <text x="170" y="137" textAnchor="middle" fontSize="14" fontWeight="900" fill="#0F172A">
                {enFormatted}
              </text>
            </g>
          )}
          {spec.caption && (
            <text x="170" y="164" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#78350F">
              {spec.caption}
            </text>
          )}
        </svg>
      );
    }

    case 'pie-percent': {
      const cx = 104;
      const cy = 98;
      const r = 64;
      let acc = -90;
      const paths = spec.slices.map((s, idx) => {
        const angle = (s.pct / 100) * 360;
        const startRad = (acc * Math.PI) / 180;
        const endRad = ((acc + angle) * Math.PI) / 180;
        acc += angle;
        const x1 = cx + r * Math.cos(startRad);
        const y1 = cy + r * Math.sin(startRad);
        const x2 = cx + r * Math.cos(endRad);
        const y2 = cy + r * Math.sin(endRad);
        const largeArc = angle > 180 ? 1 : 0;
        const d =
          s.pct >= 100
            ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
            : `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
        return { d, slice: s, idx };
      });
      return (
        <svg
          viewBox="0 0 340 190"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={spec.title ?? 'Percent pie chart'}
          data-math-visual="pie-percent"
        >
          <rect x="8" y="8" width="324" height="174" rx="16" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.8" />
          {spec.title && (
            <text x="170" y="27" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1E293B">
              {spec.title} (Total = 100%)
            </text>
          )}
          {paths.map((p) => (
            <path key={p.idx} d={p.d} fill={p.slice.color} stroke="#FFFFFF" strokeWidth="2" />
          ))}
          {spec.slices.map((s, idx) => {
            const hidden = spec.hidePctIndex === idx && !revealed;
            const ly = 56 + idx * 28;
            return (
              <g key={idx}>
                <rect x="190" y={ly - 10} width="14" height="14" rx="4" fill={s.color} />
                <text x="212" y={ly + 1} textAnchor="start" fontSize="11.5" fontWeight="900" fill="#1E293B">
                  {s.label}: {hidden ? '?%' : `${s.pct}%`}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    case 'protractor-dual': {
      const cx = 170;
      const cy = 152;
      const outerR = 112;
      const innerR = 84;
      const showDeg = Boolean(spec.showDegrees || revealed);
      // Angle math: side === 'right' opens counter-clockwise from 0° (right ray); side === 'left' opens clockwise from 180° (left ray)
      const rayAngleDeg = spec.side === 'right' ? spec.degrees : 180 - spec.degrees;
      const rayRad = (rayAngleDeg * Math.PI) / 180;
      const rx = cx + (outerR + 8) * Math.cos(rayRad);
      const ry = cy - (outerR + 8) * Math.sin(rayRad);
      const baseEndX = spec.side === 'right' ? cx + outerR + 10 : cx - outerR - 10;
      const ticks = [0, 30, 60, 90, 120, 150, 180];
      return (
        <svg
          viewBox="0 0 340 190"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={
            showDeg
              ? `Dual-scale protractor showing ${spec.degrees} degrees`
              : 'Dual-scale protractor measuring an unknown angle'
          }
          data-math-visual="protractor-dual"
        >
          <rect x="8" y="8" width="324" height="174" rx="16" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.8" />
          {/* Protractor translucent semicircle */}
          <path
            d={`M ${cx - outerR} ${cy} A ${outerR} ${outerR} 0 0 1 ${cx + outerR} ${cy} Z`}
            fill="#EFF6FF"
            stroke="#3B82F6"
            strokeWidth="2"
          />
          <path
            d={`M ${cx - innerR} ${cy} A ${innerR} ${innerR} 0 0 1 ${cx + innerR} ${cy}`}
            fill="none"
            stroke="#93C5FD"
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          {/* Tick marks every 10° and dual-ring labels every 30° */}
          {Array.from({ length: 19 }, (_, i) => i * 10).map((ang) => {
            const rad = (ang * Math.PI) / 180;
            const isMajor = ang % 30 === 0;
            const r1 = isMajor ? outerR - 10 : outerR - 5;
            return (
              <line
                key={ang}
                x1={(cx + r1 * Math.cos(rad)).toFixed(1)}
                y1={(cy - r1 * Math.sin(rad)).toFixed(1)}
                x2={(cx + outerR * Math.cos(rad)).toFixed(1)}
                y2={(cy - outerR * Math.sin(rad)).toFixed(1)}
                stroke="#4A3426"
                strokeWidth={isMajor ? 1.8 : 1}
              />
            );
          })}
          {ticks.map((ang) => {
            const rad = (ang * Math.PI) / 180;
            const outerVal = 180 - ang; // outer ring: 0° on left -> 180° on right
            const innerVal = ang; // inner ring: 0° on right -> 180° on left
            const isBaseAngle = ang === 0 || ang === 180;
            const ox = cx + (outerR - 17) * Math.cos(rad);
            const oy = isBaseAngle ? cy - 6 : cy - (outerR - 17) * Math.sin(rad) + 3;
            const ix = cx + (innerR - 12) * Math.cos(rad);
            const iy = isBaseAngle ? cy - 6 : cy - (innerR - 12) * Math.sin(rad) + 3;
            return (
              <g key={ang}>
                <text x={ox.toFixed(1)} y={oy.toFixed(1)} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#1D4ED8">
                  {outerVal}
                </text>
                {ang !== 90 && (
                  <text x={ix.toFixed(1)} y={iy.toFixed(1)} textAnchor="middle" fontSize="8" fontWeight="800" fill="#B45309">
                    {innerVal}
                  </text>
                )}
              </g>
            );
          })}
          {/* Baseline ray (highlighted amber) and measured ray (crimson) */}
          <line x1={cx} y1={cy} x2={baseEndX} y2={cy} stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={rx.toFixed(1)} y2={ry.toFixed(1)} stroke="#E11D48" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx={cx} cy={cy} r="4.5" fill="#4A3426" />
          {/* Ring legend */}
          <text x="170" y="25" textAnchor="middle" fontSize="10" fontWeight="900" fill="#4A3426">
            {showDeg
              ? `Measured Angle = ${spec.degrees}° (${spec.side === 'right' ? 'Inner 0°' : 'Outer 0°'})`
              : spec.label ?? 'Outer ring = Blue (Left 0°) · Inner ring = Amber (Right 0°)'}
          </text>
          <text x="170" y="174" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#64748B">
            Outer (Blue): Left 0° → 180° · Inner (Amber): Right 0° → 180°
          </text>
        </svg>
      );
    }

    case 'line-graph': {
      const left = 54;
      const right = 304;
      const top = 42;
      const bottom = 148;
      const maxVal = spec.maxY ?? Math.max(...spec.points.map((p) => p.value), 10);
      const minVal = Math.max(0, Math.floor((Math.min(...spec.points.map((p) => p.value)) - 4) / 4) * 4);
      const spanY = Math.max(4, maxVal - minVal);
      const stepX = spec.points.length > 1 ? (right - left) / (spec.points.length - 1) : 0;
      const coords = spec.points.map((p, i) => ({
        ...p,
        x: left + i * stepX,
        y: bottom - ((p.value - minVal) / spanY) * (bottom - top),
      }));
      const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
      return (
        <svg
          viewBox="0 0 340 190"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={`Line graph: ${spec.title}`}
          data-math-visual="line-graph"
        >
          <rect x="8" y="8" width="324" height="174" rx="16" fill="#FAF8F4" stroke="#E2D9CE" strokeWidth="1.8" />
          <text x="170" y="27" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#4A3426">
            {spec.title}
          </text>
          {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
            const y = bottom - t * (bottom - top);
            const labelVal = Math.round(minVal + t * spanY);
            return (
              <g key={idx}>
                <line x1={left} y1={y} x2={right} y2={y} stroke="#E2E8F0" strokeWidth="1.2" />
                <text x={left - 8} y={y + 3.5} textAnchor="end" fontSize="9.5" fontWeight="800" fill="#64748B">
                  {labelVal}
                </text>
              </g>
            );
          })}
          <line x1={left} y1={top} x2={left} y2={bottom} stroke="#5C4033" strokeWidth="2" />
          <line x1={left} y1={bottom} x2={right + 8} y2={bottom} stroke="#5C4033" strokeWidth="2" />
          <path d={pathD} fill="none" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {coords.map((c, idx) => (
            <g key={idx}>
              <circle
                cx={c.x}
                cy={c.y}
                r={spec.highlightIndex === idx ? 6 : 4.5}
                fill={spec.highlightIndex === idx ? '#E11D48' : '#0284C7'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <text x={c.x} y={c.y - 9} textAnchor="middle" fontSize="10" fontWeight="900" fill="#0F766E">
                {c.value}{spec.yUnit ?? ''}
              </text>
              <text x={c.x} y={bottom + 16} textAnchor="middle" fontSize="10" fontWeight="800" fill="#4A3426">
                {c.label}
              </text>
            </g>
          ))}
        </svg>
      );
    }

    case 'fraction-area-grid': {
      const gx = 68;
      const gy = 40;
      const gw = 180;
      const gh = 112;
      const cw = gw / spec.aDen;
      const ch = gh / spec.bDen;
      const showProd = Boolean(spec.showProduct || revealed);
      const overlapCount = spec.aNum * spec.bNum;
      const totalCells = spec.aDen * spec.bDen;
      return (
        <svg
          viewBox="0 0 320 190"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={
            showProd
              ? `Fraction area model ${spec.aNum}/${spec.aDen} times ${spec.bNum}/${spec.bDen} equals ${overlapCount}/${totalCells}`
              : `Fraction area model showing ${spec.aNum}/${spec.aDen} by ${spec.bNum}/${spec.bDen}`
          }
          data-math-visual="fraction-area-grid"
        >
          <rect x="8" y="8" width="304" height="174" rx="16" fill="#FAF8F4" stroke="#E2D9CE" strokeWidth="1.8" />
          <text x="160" y="27" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
            {showProd
              ? `${spec.aNum}/${spec.aDen} × ${spec.bNum}/${spec.bDen} = ${overlapCount}/${totalCells}`
              : spec.label ?? `Columns: ${spec.aNum}/${spec.aDen} · Rows: ${spec.bNum}/${spec.bDen}`}
          </text>
          {Array.from({ length: spec.bDen }, (_, row) =>
            Array.from({ length: spec.aDen }, (_, col) => {
              const inA = col < spec.aNum;
              const inB = row < spec.bNum;
              const fill =
                inA && inB
                  ? '#10B981'
                  : inA
                    ? '#BFDBFE'
                    : inB
                      ? '#FDE68A'
                      : '#FFFFFF';
              return (
                <rect
                  key={`${row}-${col}`}
                  x={(gx + col * cw).toFixed(1)}
                  y={(gy + row * ch).toFixed(1)}
                  width={cw.toFixed(1)}
                  height={ch.toFixed(1)}
                  fill={fill}
                  stroke="#5C4033"
                  strokeWidth="1.5"
                />
              );
            }),
          )}
          <rect x={gx} y={gy} width={gw} height={gh} fill="none" stroke="#4A3426" strokeWidth="2.4" />
          <text x={gx + gw / 2} y={gy + gh + 18} textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#1D4ED8">
            {spec.aNum}/{spec.aDen} (columns)
          </text>
          <text x="34" y={gy + gh / 2 + 4} textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B45309">
            {spec.bNum}/{spec.bDen}
          </text>
          <rect x="258" y="64" width="12" height="12" rx="3" fill="#10B981" stroke="#4A3426" strokeWidth="1" />
          <text x="275" y="74" fontSize="9.5" fontWeight="900" fill="#065F46">Both</text>
        </svg>
      );
    }

    case 'thick-container': {
      const unit = spec.unit ?? 'cm';
      const showIn = Boolean(spec.showInner || revealed);
      const inL = spec.outerL - 2 * spec.thickness;
      const inW = spec.outerW - 2 * spec.thickness;
      const inH = spec.openTop ? spec.outerH - spec.thickness : spec.outerH - 2 * spec.thickness;
      return (
        <svg
          viewBox="0 0 340 190"
          className={`mx-auto max-h-44 w-auto ${className}`}
          role="img"
          aria-label={
            showIn
              ? `${spec.openTop ? 'Open-top' : 'Closed'} container outer ${spec.outerL} by ${spec.outerW} by ${spec.outerH} ${unit}, inner ${inL} by ${inW} by ${inH} ${unit}`
              : `${spec.openTop ? 'Open-top' : 'Closed'} container outer ${spec.outerL} by ${spec.outerW} by ${spec.outerH} ${unit} with ${spec.thickness} ${unit} thick walls`
          }
          data-math-visual="thick-container"
        >
          <rect x="8" y="8" width="324" height="174" rx="16" fill="#F0FDFA" stroke="#99F6E4" strokeWidth="1.8" />
          <rect x="28" y="16" width="284" height="22" rx="11" fill={spec.openTop ? '#FEF3C7' : '#DBEAFE'} stroke={spec.openTop ? '#F59E0B' : '#3B82F6'} strokeWidth="1.4" />
          <text x="170" y="31" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4A3426">
            {spec.openTop ? 'OPEN TOP (無蓋 · H − 1t)' : 'CLOSED LID (有蓋 · H − 2t)'} · Wall t = {spec.thickness} {unit}
          </text>
          {/* Outer cutaway walls */}
          <rect x="70" y="54" width="150" height="86" rx="4" fill="#CBD5E1" stroke="#4A3426" strokeWidth="2.2" />
          {/* Inner cavity */}
          <rect
            x="86"
            y={spec.openTop ? 54 : 68}
            width="118"
            height={spec.openTop ? 72 : 58}
            fill="#E0F2FE"
            stroke="#0284C7"
            strokeWidth="1.8"
            strokeDasharray={spec.openTop ? undefined : '4 2'}
          />
          {/* Open-top rim cutout so no solid lid bar crosses the opening */}
          {spec.openTop && (
            <line x1="87" y1="54" x2="203" y2="54" stroke="#F0FDFA" strokeWidth="3.2" />
          )}
          {/* Water level hint (flush with inner bottom y = 126) */}
          <rect x="87" y="84" width="116" height="41" fill="#38BDF8" opacity="0.35" />
          {/* Wall thickness callout */}
          <line x1="70" y1="92" x2="86" y2="92" stroke="#E11D48" strokeWidth="2.4" />
          <text x="48" y="96" textAnchor="middle" fontSize="10" fontWeight="900" fill="#E11D48">
            t={spec.thickness}
          </text>
          {/* Outer dimensions */}
          <text x="145" y="156" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
            Outer L = {spec.outerL} {unit} · W = {spec.outerW} {unit}
          </text>
          <text x="232" y="102" textAnchor="start" fontSize="10.5" fontWeight="900" fill="#4A3426">
            H = {spec.outerH} {unit}
          </text>
          <text x="170" y="173" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0F766E">
            {showIn
              ? `Inner = ${inL} × ${inW} × ${inH} = ${(inL * inW * inH).toLocaleString('en-US')} ${unit}³`
              : 'Find inner L, inner W, and inner H first!'}
          </text>
        </svg>
      );
    }

    case 'four-quadrant-grid': {
      const cx = 170;
      const cy = 90;
      const half = 62;
      const step = half / spec.maxCoord;
      const [px, py] = spec.point;
      const showPt = Boolean(spec.showCoords || revealed);
      const sx = cx + px * step;
      const sy = cy - py * step;
      const coordText = `(${px < 0 ? `−${Math.abs(px)}` : px}, ${py < 0 ? `−${Math.abs(py)}` : py})`;
      const labelBelow = py < 0 && py >= -2;
      return (
        <svg
          viewBox="0 0 340 194"
          className={`mx-auto max-h-48 w-auto ${className}`}
          role="img"
          aria-label={
            showPt
              ? `Four-quadrant coordinate plane with point at ${coordText}`
              : 'Four-quadrant coordinate plane with an unlabeled plotted point'
          }
          data-math-visual="four-quadrant-grid"
        >
          <rect x="8" y="6" width="324" height="182" rx="16" fill="#FAF8F4" stroke="#E2D9CE" strokeWidth="1.8" />
          {/* Gridlines */}
          {Array.from({ length: spec.maxCoord * 2 + 1 }, (_, i) => i - spec.maxCoord).map((v) => {
            const gx = cx + v * step;
            const gy = cy - v * step;
            return (
              <g key={v}>
                <line x1={gx} y1={cy - half} x2={gx} y2={cy + half} stroke="#E2E8F0" strokeWidth="1" />
                <line x1={cx - half} y1={gy} x2={cx + half} y2={gy} stroke="#E2E8F0" strokeWidth="1" />
              </g>
            );
          })}
          {/* Quadrant watermarks */}
          <text x={cx + half - 12} y={cy - half + 13} textAnchor="middle" fontSize="11" fontWeight="900" fill="#94A3B8">I</text>
          <text x={cx - half + 12} y={cy - half + 13} textAnchor="middle" fontSize="11" fontWeight="900" fill="#94A3B8">II</text>
          <text x={cx - half + 12} y={cy + half - 5} textAnchor="middle" fontSize="11" fontWeight="900" fill="#94A3B8">III</text>
          <text x={cx + half - 12} y={cy + half - 5} textAnchor="middle" fontSize="11" fontWeight="900" fill="#94A3B8">IV</text>
          {/* Axes */}
          <line x1={cx - half - 8} y1={cy} x2={cx + half + 10} y2={cy} stroke="#4A3426" strokeWidth="2.2" />
          <line x1={cx} y1={cy + half + 8} x2={cx} y2={cy - half - 10} stroke="#4A3426" strokeWidth="2.2" />
          <text x={cx + half + 16} y={cy + 4} fontSize="11" fontWeight="900" fill="#4A3426">x</text>
          <text x={cx + 6} y={cy - half - 4} fontSize="11" fontWeight="900" fill="#4A3426">y</text>
          {/* Numeric axis ticks (every 2 units) */}
          {[-4, -2, 2, 4].filter((v) => Math.abs(v) <= spec.maxCoord).map((v) => (
            <g key={v}>
              <text x={cx + v * step} y={cy + 12} textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#64748B">
                {v < 0 ? `−${Math.abs(v)}` : v}
              </text>
              <text x={cx - 8} y={cy - v * step + 3} textAnchor="end" fontSize="8.5" fontWeight="800" fill="#64748B">
                {v < 0 ? `−${Math.abs(v)}` : v}
              </text>
            </g>
          ))}
          {/* Plotted glowing point */}
          <circle cx={sx} cy={sy} r="9" fill="#FDE047" opacity="0.45" />
          <circle cx={sx} cy={sy} r="5.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="2" />
          {showPt && (
            <text
              x={sx + (px >= 0 ? 10 : -10)}
              y={labelBelow ? sy + 16 : sy - 9}
              textAnchor={px >= 0 ? 'start' : 'end'}
              fontSize="10.5"
              fontWeight="900"
              fill="#4338CA"
            >
              {coordText}
            </text>
          )}
          <text x="170" y="179" textAnchor="middle" fontSize="10" fontWeight="800" fill="#4A3426">
            {showPt ? `Coordinates: ${coordText}` : spec.label ?? 'Origin O = (0, 0)'}
          </text>
        </svg>
      );
    }

    case 'number-line-signed': {
      const left = 36;
      const right = 304;
      const y = 96;
      const span = Math.max(1, spec.max - spec.min);
      const xOf = (val: number) => left + ((val - spec.min) / span) * (right - left);
      const step = span > 12 ? 2 : 1;
      const ticks: number[] = [];
      const firstTick = step === 1 ? spec.min : Math.ceil(spec.min / step) * step;
      for (let v = firstTick; v <= spec.max; v += step) ticks.push(v);
      return (
        <svg
          viewBox="0 0 340 170"
          className={`mx-auto max-h-40 w-auto ${className}`}
          role="img"
          aria-label={spec.caption ?? `Signed number line from ${spec.min} to ${spec.max}`}
          data-math-visual="number-line-signed"
        >
          <rect x="8" y="8" width="324" height="154" rx="16" fill="#FAF8F4" stroke="#E2D9CE" strokeWidth="1.8" />
          <text x="170" y="29" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4A3426">
            {spec.caption ?? 'Signed Number Line (Left = Smaller · Right = Greater)'}
          </text>
          {/* Main line + arrow heads */}
          <line x1={left - 12} y1={y} x2={right + 12} y2={y} stroke="#4A3426" strokeWidth="2.4" />
          <path d={`M ${left - 14} ${y} L ${left - 6} ${y - 5} L ${left - 6} ${y + 5} Z`} fill="#4A3426" />
          <path d={`M ${right + 14} ${y} L ${right + 6} ${y - 5} L ${right + 6} ${y + 5} Z`} fill="#4A3426" />
          {ticks.map((v) => {
            const tx = xOf(v);
            const isZero = v === 0;
            return (
              <g key={v}>
                <line x1={tx} y1={isZero ? y - 10 : y - 6} x2={tx} y2={isZero ? y + 10 : y + 6} stroke={isZero ? '#D97706' : '#5C4033'} strokeWidth={isZero ? 2.6 : 1.5} />
                <text x={tx} y={y + 24} textAnchor="middle" fontSize={isZero ? '10.5' : '9'} fontWeight={isZero ? '900' : '800'} fill={isZero ? '#B45309' : '#4A3426'}>
                  {v < 0 ? `−${Math.abs(v)}` : String(v)}
                </text>
              </g>
            );
          })}
          {spec.markers.map((m, idx) => {
            const mx = xOf(m.value);
            const hidden = spec.hideValueIndex === idx && !revealed;
            const color = m.color ?? '#2563EB';
            return (
              <g key={idx}>
                <circle cx={mx} cy={y} r="6.5" fill={color} stroke="#FFFFFF" strokeWidth="2" />
                <text x={mx} y={y - 14} textAnchor="middle" fontSize="11" fontWeight="900" fill={color}>
                  {hidden ? '?' : m.label ?? (m.value < 0 ? `−${Math.abs(m.value)}` : `+${m.value}`)}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }
  }
};
