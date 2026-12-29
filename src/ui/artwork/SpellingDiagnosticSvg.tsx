import React, { useId } from 'react';
import { BEE_LEVEL_META, type SpellingBeeLevel } from '../../subjects/english/spellingOrigins';

export type SpellingDiagnosticVisualMode = 'quick' | 'sweep' | 'certified';

interface SpellingDiagnosticSvgProps {
  level: SpellingBeeLevel;
  testedCount: number;
  verifiedCount: number;
  totalWords: number;
  testedPct: number;
  verifiedPct: number;
  earnedTier: 'trophy' | 'crown' | null;
  mode?: SpellingDiagnosticVisualMode;
  className?: string;
}

/**
 * Original Spelling Bee Diagnostic & Full-Level Sweep Trophy Radar SVG.
 * - All `<defs>` IDs are strictly isolated via `React.useId()` (zero static IDs).
 * - All animated elements strictly separate outer `<g transform="...">` from inner CSS animation classes.
 */
export const SpellingDiagnosticSvg: React.FC<SpellingDiagnosticSvgProps> = ({
  level,
  testedCount,
  verifiedCount,
  totalWords,
  testedPct,
  verifiedPct,
  earnedTier,
  mode = 'sweep',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `${uid}-diag-bg`;
  const goldGradId = `${uid}-diag-gold`;
  const ringGradId = `${uid}-diag-ring`;
  const glowGradId = `${uid}-diag-glow`;

  const beeMeta = BEE_LEVEL_META[level];
  const safeTested = Math.max(0, Math.min(100, testedPct));
  const safeVerified = Math.max(0, Math.min(100, verifiedPct));

  // Dual concentric progress gauge geometry (center at 82, 74)
  const outerR = 48;
  const innerR = 37;
  const outerCirc = 2 * Math.PI * outerR;
  const innerCirc = 2 * Math.PI * innerR;
  const outerOffset = outerCirc * (1 - safeTested / 100);
  const innerOffset = innerCirc * (1 - safeVerified / 100);

  // Compute 85% (Trophy) and 95% (Crown) tick marker positions on outer gauge
  const tickPos = (pct: number, r: number) => {
    const angleRad = ((pct / 100) * 360 - 90) * (Math.PI / 180);
    return {
      x: 82 + Math.cos(angleRad) * r,
      y: 74 + Math.sin(angleRad) * r,
    };
  };
  const tick85In = tickPos(85, outerR - 4);
  const tick85Out = tickPos(85, outerR + 5);
  const tick95In = tickPos(95, outerR - 4);
  const tick95Out = tickPos(95, outerR + 5);

  const badgeText =
    earnedTier === 'crown'
      ? '👑 GOLD CROWN CERTIFIED'
      : earnedTier === 'trophy'
        ? '🏅 TROPHY CERTIFIED'
        : mode === 'quick'
          ? '🩺 QUICK CHECK RADAR'
          : '🏁 FULL-LEVEL SWEEP';

  const statusPillBg =
    earnedTier === 'crown'
      ? '#D97706'
      : earnedTier === 'trophy'
        ? '#059669'
        : mode === 'quick'
          ? '#7C3AED'
          : '#2563EB';

  return (
    <svg
      viewBox="0 0 360 148"
      role="img"
      aria-label={`${beeMeta.label} diagnostic radar: ${testedCount} of ${totalWords} tested (${safeTested}%), ${verifiedCount} verified (${safeVerified}%)`}
      className={`w-full h-auto max-h-[168px] select-none ${className}`}
    >
      <defs>
        <linearGradient id={bgGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="55%" stopColor="#FAF0DC" />
          <stop offset="100%" stopColor="#F3E2C1" />
        </linearGradient>
        <linearGradient id={goldGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={ringGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <radialGradient id={glowGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#FDE047" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Warm Parchment Card Frame */}
      <rect
        x="4"
        y="4"
        width="352"
        height="140"
        rx="20"
        fill={`url(#${bgGradId})`}
        stroke="#5C4033"
        strokeWidth="2.5"
      />

      {/* Subtle Honeycomb Decorative Accents */}
      <g opacity="0.28" fill="#F59E0B">
        <polygon points="316,18 326,24 326,36 316,42 306,36 306,24" />
        <polygon points="336,30 346,36 346,48 336,54 326,48 326,36" />
        <polygon points="296,30 306,36 306,48 296,54 286,48 286,36" />
      </g>

      {/* Ambient Glow Behind Gauge (separated wrapper avoids transform+animation conflict) */}
      <g transform="translate(82, 74)">
        <g className="qv-room-glow">
          <circle cx="0" cy="0" r="56" fill={`url(#${glowGradId})`} />
        </g>
      </g>

      {/* Dual Concentric Progress Gauge */}
      {/* Outer Track: Tested Coverage */}
      <circle cx="82" cy="74" r={outerR} fill="none" stroke="#E5D5BA" strokeWidth="8" />
      <circle
        cx="82"
        cy="74"
        r={outerR}
        fill="none"
        stroke="#3B82F6"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={outerCirc}
        strokeDashoffset={outerOffset}
        transform="rotate(-90 82 74)"
      />

      {/* Inner Track: Combat Verified Mastery */}
      <circle cx="82" cy="74" r={innerR} fill="none" stroke="#EADCC5" strokeWidth="7" />
      <circle
        cx="82"
        cy="74"
        r={innerR}
        fill="none"
        stroke={earnedTier ? `url(#${goldGradId})` : `url(#${ringGradId})`}
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray={innerCirc}
        strokeDashoffset={innerOffset}
        transform="rotate(-90 82 74)"
      />

      {/* 85% Trophy & 95% Crown Goal Ticks */}
      <line
        x1={tick85In.x}
        y1={tick85In.y}
        x2={tick85Out.x}
        y2={tick85Out.y}
        stroke="#D97706"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <line
        x1={tick95In.x}
        y1={tick95In.y}
        x2={tick95Out.x}
        y2={tick95Out.y}
        stroke="#B45309"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Center Medallion: Crown / Trophy / Bee Crest */}
      <circle cx="82" cy="74" r="27" fill="#FFFDF7" stroke="#C59657" strokeWidth="1.8" />
      {earnedTier === 'crown' ? (
        <g transform="translate(82, 74)">
          <path
            d="M -14 8 L -17 -7 L -6 1 L 0 -11 L 6 1 L 17 -7 L 14 8 Z"
            fill={`url(#${goldGradId})`}
            stroke="#855836"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="-14" y="8" width="28" height="4.5" rx="2" fill="#F59E0B" />
          <circle cx="0" cy="-11" r="2.2" fill="#FEF08A" />
          <circle cx="-17" cy="-7" r="2" fill="#FEF08A" />
          <circle cx="17" cy="-7" r="2" fill="#FEF08A" />
        </g>
      ) : earnedTier === 'trophy' ? (
        <g transform="translate(82, 74)">
          <path
            d="M -10 -11 H 10 V -1 C 10 5 5 9 0 9 C -5 9 -10 5 -10 -1 Z"
            fill={`url(#${goldGradId})`}
            stroke="#855836"
            strokeWidth="1.2"
          />
          <path d="M -10 -8 C -16 -8 -16 0 -10 1" fill="none" stroke="#D97706" strokeWidth="2.2" />
          <path d="M 10 -8 C 16 -8 16 0 10 1" fill="none" stroke="#D97706" strokeWidth="2.2" />
          <rect x="-2.5" y="9" width="5" height="5" fill="#D97706" />
          <rect x="-8" y="13" width="16" height="3.5" rx="1.5" fill="#F59E0B" />
        </g>
      ) : (
        <g transform="translate(82, 74)">
          <text
            x="0"
            y="2"
            textAnchor="middle"
            fill="#4A3426"
            fontSize="16"
            fontWeight="900"
          >
            {safeVerified}%
          </text>
          <text
            x="0"
            y="14"
            textAnchor="middle"
            fill="#855836"
            fontSize="8"
            fontWeight="800"
          >
            VERIFIED
          </text>
        </g>
      )}

      {/* Animated Sparkles on Certified Emblem (outer positioning <g>, inner CSS animation <g>) */}
      {earnedTier && (
        <>
          <g transform="translate(34, 30)">
            <g className="qv-room-twinkle">
              <path d="M 0 -6 L 1.6 -1.6 L 6 0 L 1.6 1.6 L 0 6 L -1.6 1.6 L -6 0 L -1.6 -1.6 Z" fill="#F59E0B" />
            </g>
          </g>
          <g transform="translate(130, 32)">
            <g className="qv-room-twinkle">
              <path d="M 0 -5 L 1.3 -1.3 L 5 0 L 1.3 1.3 L 0 5 L -1.3 1.3 L -5 0 L -1.3 -1.3 Z" fill="#D97706" />
            </g>
          </g>
        </>
      )}

      {/* Right Scorecard Area */}
      <rect x="148" y="18" width="192" height="22" rx="11" fill={statusPillBg} />
      <text
        x="244"
        y="33"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="10"
        fontWeight="900"
      >
        {badgeText}
      </text>

      <text
        x="148"
        y="62"
        fill="#4A3426"
        fontSize="13.5"
        fontWeight="900"
      >
        {beeMeta.bees} {beeMeta.label}
      </text>
      <text
        x="342"
        y="62"
        textAnchor="end"
        fill="#92400E"
        fontSize="11"
        fontWeight="800"
      >
        {totalWords} 詞庫
      </text>

      {/* Two Compact Telemetry Bars */}
      {/* Tested Progress */}
      <text
        x="150"
        y="82"
        fill="#1D4ED8"
        fontSize="10"
        fontWeight="800"
      >
        已考過 {testedCount}/{totalWords} ({safeTested}%)
      </text>
      <rect x="150" y="87" width="190" height="7" rx="3.5" fill="#E5D5BA" />
      <rect
        x="150"
        y="87"
        width={Math.max(safeTested > 0 ? 6 : 0, Math.round((190 * safeTested) / 100))}
        height="7"
        rx="3.5"
        fill="#3B82F6"
      />

      {/* Verified Mastery */}
      <text
        x="150"
        y="110"
        fill="#047857"
        fontSize="10"
        fontWeight="800"
      >
        考過已會 {verifiedCount}/{totalWords} ({safeVerified}%)
      </text>
      <rect x="150" y="115" width="190" height="7" rx="3.5" fill="#E5D5BA" />
      <rect
        x="150"
        y="115"
        width={Math.max(safeVerified > 0 ? 6 : 0, Math.round((190 * safeVerified) / 100))}
        height="7"
        rx="3.5"
        fill={earnedTier ? `url(#${goldGradId})` : '#059669'}
      />

      <text
        x="150"
        y="135"
        fill="#785A43"
        fontSize="9"
        fontWeight="700"
      >
        全部考完＋85% 拿金盃 · 95% 升皇冠
      </text>
    </svg>
  );
};
