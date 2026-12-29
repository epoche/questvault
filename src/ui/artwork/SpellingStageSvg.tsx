import React, { useId } from 'react';
import { BEE_LEVEL_META, type SpellingBeeLevel } from '../../subjects/english/spellingOrigins';
import { QV_INK_COLORS } from '../designTokens';

export type SpellingStageStatus = 'idle' | 'listening' | 'correct' | 'bell' | 'vocab';

interface SpellingStageSvgProps {
  status: SpellingStageStatus;
  beeLevel: SpellingBeeLevel | 'all-star';
  activeClueLabel?: string;
  roundBadge?: string;
  className?: string;
}

/**
 * Original Scripps-inspired Spelling Bee competition stage illustration.
 * Strictly isolates all SVG defs with React.useId() so concurrent instances never collide.
 */
export const SpellingStageSvg: React.FC<SpellingStageSvgProps> = ({
  status,
  beeLevel,
  activeClueLabel,
  roundBadge,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `${uid}-stage-bg`;
  const beamGradId = `${uid}-spot-beam`;
  const floorGradId = `${uid}-stage-floor`;
  const micGradId = `${uid}-mic-chrome`;
  const bellGradId = `${uid}-judge-bell`;

  const bannerTitle =
    beeLevel === 'all-star'
      ? 'SPELL-OFF FINALS'
      : `${BEE_LEVEL_META[beeLevel].label.toUpperCase()} STAGE`;
  const bannerColor =
    beeLevel === 'all-star' ? '#D97706' : BEE_LEVEL_META[beeLevel].accentHex;

  const statusText =
    status === 'correct'
      ? 'DING! SPOT-ON SPELLING!'
      : status === 'bell'
        ? 'JUDGE BELL · REVIEW & TRY AGAIN'
        : status === 'vocab'
          ? 'VOCABULARY ROUND · PICK DEFINITION'
          : status === 'listening'
            ? activeClueLabel
              ? `PRONOUNCER · ${activeClueLabel.toUpperCase()}`
              : 'PRONOUNCER SPEAKING...'
            : activeClueLabel
              ? `CLUE READY · ${activeClueLabel.toUpperCase()}`
              : 'STEP UP TO THE MICROPHONE';

  const statusBg =
    status === 'correct'
      ? '#059669'
      : status === 'bell'
        ? '#DC2626'
        : status === 'vocab'
          ? '#7C3AED'
          : QV_INK_COLORS.cocoaMid;

  return (
    <svg
      viewBox="0 0 360 152"
      role="img"
      aria-label={`Spelling Bee competition stage: ${statusText}`}
      className={`w-full h-auto max-h-[168px] select-none ${className}`}
    >
      <defs>
        <linearGradient id={bgGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="68%" stopColor="#FAF0DC" />
          <stop offset="100%" stopColor="#F3E2C1" />
        </linearGradient>
        <linearGradient id={beamGradId} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={status === 'correct' ? '#FDE047' : '#FDE68A'}
            stopOpacity={status === 'correct' ? '0.45' : '0.32'}
          />
          <stop
            offset="100%"
            stopColor={status === 'correct' ? '#F59E0B' : '#FEF3C7'}
            stopOpacity="0.04"
          />
        </linearGradient>
        <linearGradient id={floorGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D99B58" />
          <stop offset="100%" stopColor="#A96E38" />
        </linearGradient>
        <linearGradient id={micGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E7E0D3" />
          <stop offset="50%" stopColor="#FFFDF8" />
          <stop offset="100%" stopColor="#C8BCA8" />
        </linearGradient>
        <linearGradient id={bellGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      {/* Storybook Honey-Oak Stage Frame */}
      <rect x="4" y="4" width="352" height="144" rx="20" fill={`url(#${bgGradId})`} stroke={QV_INK_COLORS.cocoaMid} strokeWidth="2.5" />

      {/* Left & Right Warm Rose-Berry Theater Curtains */}
      <path d="M 6 20 Q 32 52 24 114 L 6 114 Z" fill="#BE4B5B" opacity="0.86" />
      <path d="M 6 16 Q 18 48 14 114 L 6 114 Z" fill="#D96B7A" opacity="0.72" />
      <path d="M 354 20 Q 328 52 336 114 L 354 114 Z" fill="#BE4B5B" opacity="0.86" />
      <path d="M 354 16 Q 342 48 346 114 L 354 114 Z" fill="#D96B7A" opacity="0.72" />

      {/* Dual Overhead Warm Stage Lantern Beams */}
      <polygon points="88,12 146,118 214,118 112,12" fill={`url(#${beamGradId})`} />
      <polygon points="272,12 214,118 146,118 248,12" fill={`url(#${beamGradId})`} />
      <rect x="86" y="8" width="22" height="8" rx="4" fill="#FDE047" stroke="#5C4033" strokeWidth="1.4" />
      <rect x="252" y="8" width="22" height="8" rx="4" fill="#FDE047" stroke="#5C4033" strokeWidth="1.4" />

      {/* Decorative Honeycomb Accent Dots */}
      <g opacity="0.34" fill="#F59E0B">
        <polygon points="52,42 58,38 64,42 64,49 58,53 52,49" />
        <polygon points="66,50 72,46 78,50 78,57 72,61 66,57" />
        <polygon points="294,42 300,38 306,42 306,49 300,53 294,49" />
        <polygon points="280,50 286,46 292,50 292,57 286,61 280,57" />
      </g>

      {/* Top Center Stage Banner */}
      <rect x="114" y="12" width="132" height="22" rx="11" fill={bannerColor} stroke="#5C4033" strokeWidth="1.6" />
      <text
        x="180"
        y="26.5"
        textAnchor="middle"
        fontSize="10"
        fontWeight="900"
        fill="#FFFFFF"
        letterSpacing="0.8"
      >
        {bannerTitle}
      </text>

      {/* Optional Round Badge Top-Right */}
      {roundBadge && (
        <g>
          <rect x="282" y="13" width="60" height="20" rx="10" fill="#FEF3C7" stroke="#5C4033" strokeWidth="1.3" />
          <text x="312" y="26.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#92400E">
            {roundBadge}
          </text>
        </g>
      )}

      {/* Warm Honey-Oak Stage Floor */}
      <path d="M 6 112 L 354 112 L 354 128 Q 354 146 336 146 L 24 146 Q 6 146 6 128 Z" fill={`url(#${floorGradId})`} />
      <line x1="6" y1="112" x2="354" y2="112" stroke="#855836" strokeWidth="2" />

      {/* Left: Pronouncer Desk & Clue Lamp */}
      <g transform="translate(56, 78)">
        <rect x="-30" y="14" width="60" height="20" rx="5" fill="#7C543A" stroke="#5C4033" strokeWidth="1.6" />
        <rect x="-22" y="19" width="44" height="5.5" rx="2.75" fill="#FEF3C7" />
        {/* Lamp dome */}
        <circle
          cx="0"
          cy="4"
          r="9"
          fill={status === 'listening' ? '#38BDF8' : status === 'vocab' ? '#C084FC' : '#FBBF24'}
          stroke="#5C4033"
          strokeWidth="1.5"
        />
        <text x="0" y="7.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#4A3426">
          {status === 'vocab' ? '📖' : '🎙'}
        </text>
        <text x="0" y="31.5" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#FFFDF7">
          PRONOUNCER
        </text>
      </g>

      {/* Center: Classic Standing Spelling Bee Microphone */}
      <g transform="translate(180, 44)">
        {/* Sound wave arcs when speaking or vocab */}
        {(status === 'listening' || status === 'vocab') && (
          <g fill="none" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round">
            <path d="M -22 10 Q -29 20 -22 30" opacity="0.9" />
            <path d="M -30 4 Q -40 20 -30 36" opacity="0.55" />
            <path d="M 22 10 Q 29 20 22 30" opacity="0.9" />
            <path d="M 30 4 Q 40 20 30 36" opacity="0.55" />
          </g>
        )}

        {/* Celebration stars when correct */}
        {status === 'correct' && (
          <g fill="#FDE047" stroke="#B45309" strokeWidth="1">
            <polygon points="-32,12 -29,18 -23,19 -28,23 -27,29 -32,26 -37,29 -36,23 -41,19 -35,18" />
            <polygon points="32,12 35,18 41,19 36,23 37,29 32,26 27,29 28,23 23,19 29,18" />
          </g>
        )}

        {/* Mic Capsule */}
        <rect x="-12" y="4" width="24" height="32" rx="12" fill={`url(#${micGradId})`} stroke="#5C4033" strokeWidth="2" />
        {/* Grille slits */}
        <line x1="-8" y1="12" x2="8" y2="12" stroke="#855836" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="-9" y1="17" x2="9" y2="17" stroke="#855836" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="-9" y1="22" x2="9" y2="22" stroke="#855836" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="-7" y1="27" x2="7" y2="27" stroke="#855836" strokeWidth="1.6" strokeLinecap="round" />

        {/* U-Bracket & Stand */}
        <path d="M -16 22 Q -16 42 0 42 Q 16 42 16 22" fill="none" stroke="#855836" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="-2.5" y="42" width="5" height="26" fill="#D6C7B2" stroke="#5C4033" strokeWidth="1.2" />
        <ellipse cx="0" cy="69" rx="18" ry="4.5" fill="#7C543A" stroke="#5C4033" strokeWidth="1.5" />
      </g>

      {/* Right: Head Judge Brass Bell (only bell dome tilts on ring; label remains crisp and horizontal) */}
      <g transform={`translate(304, 80) ${status === 'bell' ? 'rotate(-10)' : ''}`}>
        {status === 'bell' && (
          <g fill="none" stroke="#E11D48" strokeWidth="2" strokeLinecap="round">
            <path d="M -22 -10 Q -26 -2 -22 6" />
            <path d="M 22 -10 Q 26 -2 22 6" />
          </g>
        )}
        {/* Bell dome */}
        <path
          d="M -15 13 C -15 -6, -8 -13, 0 -13 C 8 -13, 15 -6, 15 13 Z"
          fill={`url(#${bellGradId})`}
          stroke="#5C4033"
          strokeWidth="1.8"
        />
        <circle cx="0" cy="-15" r="3" fill="#FDE047" stroke="#5C4033" strokeWidth="1.3" />
        <rect x="-18" y="13" width="36" height="5.5" rx="2.75" fill="#5C4033" />
      </g>
      <text x="304" y="108" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#5C4033">
        JUDGE BELL
      </text>

      {/* Bottom Status Pill (widened cleanly to fit longest uppercase status text with margin) */}
      <rect x="36" y="121" width="288" height="20" rx="10" fill={statusBg} stroke="#5C4033" strokeWidth="1.4" />
      <text
        x="180"
        y="134.2"
        textAnchor="middle"
        fontSize="8.8"
        fontWeight="900"
        fill="#FFFFFF"
        letterSpacing="0.3"
      >
        {statusText}
      </text>
    </svg>
  );
};
