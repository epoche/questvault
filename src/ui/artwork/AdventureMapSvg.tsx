import React, { useId } from 'react';
import type { AdventureDayCell } from '../../core/adventureMap';

interface AdventureMapSvgProps {
  days: AdventureDayCell[];
  isZh: boolean;
  makeupAvailable: boolean;
  onSelectMakeupDate?: (dateKey: string) => void;
}

const STOP_COORDS: readonly { x: number; y: number }[] = [
  { x: 74, y: 126 },
  { x: 168, y: 82 },
  { x: 266, y: 132 },
  { x: 364, y: 78 },
  { x: 462, y: 130 },
  { x: 556, y: 86 },
  { x: 646, y: 112 },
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
    'M 74 126 Q 118 76 168 82 Q 218 88 266 132 Q 316 146 364 78 Q 412 58 462 130 Q 510 144 556 86 Q 604 64 646 112';

  return (
    <svg
      viewBox="0 0 720 205"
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
          <stop offset="0%" stopColor="#FFFDF9" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FAF3E6" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id={goldGradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Fallback Tropical Sea + Hand-Painted Watercolor Treasure Island WebP */}
      <rect x="0" y="0" width="720" height="205" fill={`url(#${seaGradId})`} />
      <image
        href="./art/scenes/adventure-map.webp"
        x="0"
        y="0"
        width="720"
        height="205"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect x="0" y="0" width="720" height="205" fill={`url(#${sandGradId})`} />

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
        const radius = isFinalDay ? 25 : 21;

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

            {/* Checkpoint Icon */}
            {day.stamped ? (
              <text
                x="0"
                y="6"
                textAnchor="middle"
                fontSize={isFinalDay ? '20' : '17'}
                fontWeight="800"
                fill={isFinalDay ? '#78350F' : '#FFFFFF'}
              >
                {isFinalDay ? '👑' : '★'}
              </text>
            ) : canMakeupClick ? (
              <text x="0" y="5" textAnchor="middle" fontSize="14" fontWeight="800" fill="#B45309">
                +★
              </text>
            ) : isFinalDay ? (
              <text x="0" y="6" textAnchor="middle" fontSize="16" fill="#92400E">
                🎁
              </text>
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
