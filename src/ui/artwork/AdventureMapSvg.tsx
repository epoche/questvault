import React, { useId } from 'react';
import type { AdventureDayCell } from '../../core/adventureMap';

interface AdventureMapSvgProps {
  days: AdventureDayCell[];
  isZh: boolean;
  makeupAvailable: boolean;
  onSelectMakeupDate?: (dateKey: string) => void;
}

const STOP_COORDS: readonly { x: number; y: number }[] = [
  { x: 74, y: 162 },
  { x: 168, y: 112 },
  { x: 266, y: 172 },
  { x: 364, y: 108 },
  { x: 462, y: 168 },
  { x: 556, y: 118 },
  { x: 646, y: 148 },
];

export const AdventureMapSvg: React.FC<AdventureMapSvgProps> = ({
  days,
  isZh,
  makeupAvailable,
  onSelectMakeupDate,
}) => {
  const uid = useId().replace(/:/g, '');
  const seaGradId = `adv-sea-${uid}`;
  const sandGradId = `adv-sand-${uid}`;
  const goldGradId = `adv-gold-${uid}`;

  const trailPath =
    'M 74 162 Q 118 106 168 112 Q 218 118 266 172 Q 316 186 364 108 Q 412 88 462 168 Q 510 182 556 118 Q 604 94 646 148';

  return (
    <svg
      viewBox="0 0 720 276"
      role="img"
      aria-label={isZh ? '本週 7 天尋寶冒險島地圖' : 'Weekly 7-Day Treasure Adventure Map'}
      data-scene-art="adventure-map"
      className="w-full h-auto rounded-2xl border-2 border-[#5C4033] select-none shadow-xs"
    >
      <defs>
        <linearGradient id={seaGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
        <linearGradient id={sandGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF9" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#FAF3E6" stopOpacity="0.24" />
        </linearGradient>
        <linearGradient id={goldGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Fallback Tropical Sea + Hand-Painted Watercolor Treasure Island WebP */}
      <rect x="0" y="0" width="720" height="276" fill={`url(#${seaGradId})`} />
      <image
        href="./art/scenes/adventure-map.webp"
        x="0"
        y="0"
        width="720"
        height="276"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect x="0" y="0" width="720" height="276" fill={`url(#${sandGradId})`} />

      {/* Winding Warm-Cocoa Treasure Trail with crisp cream halo for contrast */}
      <path
        d={trailPath}
        fill="none"
        stroke="#FFFDF9"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray="10 9"
        opacity="0.72"
      />
      <path
        d={trailPath}
        fill="none"
        stroke="#5C4033"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="10 9"
        opacity="0.82"
      />

      {/* 7 Daily Checkpoints (Mon–Sun) */}
      {days.map((day, idx) => {
        const pt = STOP_COORDS[idx] ?? STOP_COORDS[0];
        const isFinalDay = idx === 6;
        const canMakeupClick = makeupAvailable && day.isPast && !day.stamped && Boolean(onSelectMakeupDate);
        const radius = isFinalDay ? 26 : 22;

        const fillColor = day.stamped
          ? isFinalDay
            ? `url(#${goldGradId})`
            : '#10B981'
          : canMakeupClick
            ? '#FEF3C7'
            : day.isToday
              ? '#EFF6FF'
              : '#FFFDF9';

        const strokeColor = day.stamped
          ? '#4A3426'
          : canMakeupClick
            ? '#D97706'
            : day.isToday
              ? '#2563EB'
              : '#7C5D4A';

        return (
          <g
            key={day.dateKey}
            transform={`translate(${pt.x}, ${pt.y})`}
            style={canMakeupClick ? { cursor: 'pointer' } : undefined}
            onClick={canMakeupClick ? () => onSelectMakeupDate?.(day.dateKey) : undefined}
          >
            {/* Today / Makeup glow ring */}
            {(day.isToday || canMakeupClick) && !day.stamped && (
              <circle
                cx="0"
                cy="0"
                r={radius + 6}
                fill="none"
                stroke={canMakeupClick ? '#F59E0B' : '#3B82F6'}
                strokeWidth="2.5"
                strokeDasharray="4 4"
              />
            )}

            <circle
              cx="0"
              cy="0"
              r={radius}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={day.stamped || day.isToday ? 3 : 2}
            />

            {/* Crisp Vector Checkpoint Icons (zero OS emoji inconsistency) */}
            {day.stamped ? (
              isFinalDay ? (
                <path
                  d="M -10 7 L -12 -5 L -5 1 L 0 -8 L 5 1 L 12 -5 L 10 7 Z"
                  fill="#FFFBEB"
                  stroke="#78350F"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              ) : (
                <polygon
                  points="0,-10 3,-3 10,-3 4.5,1.5 6.5,9 0,4.5 -6.5,9 -4.5,1.5 -10,-3 -3,-3"
                  fill="#FFFFFF"
                  stroke="#065F46"
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
              )
            ) : canMakeupClick ? (
              <text x="0" y="5" textAnchor="middle" fontSize="14" fontWeight="800" fill="#B45309">
                +★
              </text>
            ) : isFinalDay ? (
              <g>
                <rect x="-9" y="-3" width="18" height="12" rx="2" fill="#FDE68A" stroke="#78350F" strokeWidth="1.5" />
                <rect x="-11" y="-7" width="22" height="5" rx="1.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.5" />
                <line x1="0" y1="-7" x2="0" y2="9" stroke="#B45309" strokeWidth="2.4" />
                <path d="M 0 -7 C -5 -13 -9 -9 -4 -7 M 0 -7 C 5 -13 9 -9 4 -7" fill="none" stroke="#B45309" strokeWidth="1.6" strokeLinecap="round" />
              </g>
            ) : (
              <text
                x="0"
                y="5"
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill={day.isToday ? '#1D4ED8' : '#78716C'}
              >
                {idx + 1}
              </text>
            )}

            {/* Day Pill Label beneath circle */}
            <rect
              x="-24"
              y={radius + 5}
              width="48"
              height="19"
              rx="9"
              fill={day.isToday ? '#1D4ED8' : day.stamped ? '#047857' : '#FFFFFF'}
              stroke="#4A3426"
              strokeWidth="1.2"
              opacity="0.96"
            />
            <text
              x="0"
              y={radius + 18}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="800"
              fill={day.isToday || day.stamped ? '#FFFFFF' : '#44403C'}
            >
              {isZh ? day.shortZh : day.shortEn}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
