import React, { useId } from 'react';
import type { ExploreScienceVisualSpec } from '../../subjects/explore/exploreTypes';

export interface ExploreScienceSvgProps {
  spec: ExploreScienceVisualSpec;
  revealed?: boolean;
  className?: string;
}

const CaptionPill: React.FC<{ text?: string; y?: number; bg?: string; fg?: string }> = ({
  text,
  y = 192,
  bg = '#FFFBEB',
  fg = '#78350F',
}) => {
  if (!text) return null;
  const approxW = Math.min(332, Math.max(108, text.length * 12 + 24));
  return (
    <g>
      <rect
        x={180 - approxW / 2}
        y={y - 13}
        width={approxW}
        height={22}
        rx={11}
        fill={bg}
        stroke="#E7E2D8"
        strokeWidth={1.2}
      />
      <text
        x={180}
        y={y + 2}
        textAnchor="middle"
        fontSize={11.5}
        fontWeight={800}
        fill={fg}
      >
        {text}
      </text>
    </g>
  );
};

export const ExploreScienceSvg: React.FC<ExploreScienceSvgProps> = ({
  spec,
  revealed = false,
  className = '',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const badgeText = revealed ? (spec.answerLabel ?? spec.caption) : spec.caption;

  switch (spec.kind) {
    case 'circuit-board': {
      const glowId = `${uid}-bulb-glow`;
      const isLit =
        revealed &&
        (spec.mode === 'closed' ||
          spec.mode === 'series' ||
          spec.mode === 'parallel' ||
          spec.mode === 'conductor-metal');
      const isDimSeries = revealed && spec.mode === 'series';
      const isParallel = spec.mode === 'parallel';
      const isSeries = spec.mode === 'series';
      const isTestItem = spec.mode === 'conductor-metal' || spec.mode === 'insulator-wood';

      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`科學電路圖：${spec.caption ?? spec.mode}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
              <stop offset="60%" stopColor="#FACC15" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FACC15" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill="#FFFDF9" stroke="#E5DAC8" strokeWidth="2" />

          {/* Main wire loop */}
          {isParallel ? (
            <g stroke="#4A3426" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {/* Outer branch */}
              <path d="M 62 124 L 62 42 L 298 42 L 298 148 L 62 148 L 62 124" />
              {/* Middle parallel branch */}
              <path d="M 118 42 L 118 98 L 246 98 L 246 42" />
            </g>
          ) : (
            <g stroke="#4A3426" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M 62 132 L 62 54 L 298 54 L 298 148 L 222 148" />
              <path d="M 150 148 L 62 148 L 62 132" />
              {/* Switch or test gap */}
              {spec.mode === 'open' ? (
                <path d="M 150 148 L 210 124" stroke="#DC2626" strokeWidth="4" />
              ) : isTestItem ? null : (
                <path d="M 150 148 L 222 148" stroke="#059669" strokeWidth="4" />
              )}
            </g>
          )}

          {/* Battery on left */}
          <g transform="translate(36, 78)">
            <rect x="0" y="0" width="52" height="50" rx="8" fill="#4A3426" stroke="#3B271B" strokeWidth="2" />
            <rect x="16" y="-7" width="20" height="7" rx="2" fill="#F59E0B" />
            <rect x="4" y="5" width="44" height="16" rx="4" fill="#F59E0B" />
            <text x="26" y="17" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1C1917">
              + 電池
            </text>
            <text x="26" y="42" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FEF3C7">
              −
            </text>
          </g>

          {/* Bulbs */}
          {isSeries ? (
            [148, 226].map((bx, idx) => (
              <g key={idx} transform={`translate(${bx}, 54)`}>
                {isLit && (
                  <circle
                    cx="0"
                    cy="0"
                    r={isDimSeries ? 26 : 32}
                    fill={`url(#${glowId})`}
                    opacity={isDimSeries ? 0.65 : 1}
                  />
                )}
                <circle
                  cx="0"
                  cy="0"
                  r="17"
                  fill={isLit ? (isDimSeries ? '#FEF08A' : '#FDE047') : '#F3EFE7'}
                  stroke="#5C4033"
                  strokeWidth="2.2"
                />
                <path d="M -6 3 L -2 -5 L 2 3 L 6 -5" fill="none" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <text x="0" y="31" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#4A3426">
                  {revealed ? `燈泡${idx + 1}` : `燈泡${idx + 1} ?`}
                </text>
              </g>
            ))
          ) : isParallel ? (
            [
              { x: 182, y: 42, label: '燈泡1', ly: -20 },
              { x: 182, y: 98, label: '燈泡2', ly: 29 },
            ].map((b, idx) => (
              <g key={idx} transform={`translate(${b.x}, ${b.y})`}>
                {isLit && <circle cx="0" cy="0" r="26" fill={`url(#${glowId})`} />}
                <circle
                  cx="0"
                  cy="0"
                  r="15.5"
                  fill={isLit ? '#FDE047' : '#F3EFE7'}
                  stroke="#5C4033"
                  strokeWidth="2.2"
                />
                <path d="M -5 3 L -2 -4 L 2 3 L 5 -4" fill="none" stroke="#92400E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <text x="0" y={b.ly} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#4A3426">
                  {b.label}
                </text>
              </g>
            ))
          ) : (
            <g transform="translate(186, 54)">
              {isLit && <circle cx="0" cy="0" r="34" fill={`url(#${glowId})`} />}
              <circle
                cx="0"
                cy="0"
                r="19"
                fill={isLit ? '#FDE047' : '#E2E8F0'}
                stroke="#475569"
                strokeWidth="2.2"
              />
              {revealed ? (
                <path d="M -6 4 L -2 -5 L 2 4 L 6 -5" fill="none" stroke="#92400E" strokeWidth="2.2" />
              ) : (
                <text x="0" y="6" textAnchor="middle" fontSize="16" fontWeight="900" fill="#475569">
                  ?
                </text>
              )}
            </g>
          )}

          {/* Switch terminals or conductor/insulator test clip */}
          {!isParallel && (
            <g>
              <circle cx="150" cy="148" r="5" fill="#0F172A" />
              <circle cx="222" cy="148" r="5" fill="#0F172A" />
              {isTestItem && (
                <g>
                  <rect
                    x="154"
                    y="136"
                    width="64"
                    height="24"
                    rx="6"
                    fill={spec.mode === 'conductor-metal' ? '#CBD5E1' : '#D97706'}
                    stroke="#334155"
                    strokeWidth="2"
                  />
                  <text
                    x="186"
                    y="152"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="900"
                    fill={spec.mode === 'conductor-metal' ? '#0F172A' : '#FFFBEB'}
                  >
                    {spec.testItemLabel ?? (spec.mode === 'conductor-metal' ? '迴紋針' : '木棒')}
                  </text>
                </g>
              )}
              {!isTestItem && (
                <text x="186" y="167" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#475569">
                  {spec.mode === 'open' ? '開關斷開' : '開關接通'}
                </text>
              )}
            </g>
          )}

          <CaptionPill
            text={badgeText}
            y={188}
            bg={revealed ? '#FEF3C7' : '#EFF6FF'}
            fg={revealed ? '#92400E' : '#1E3A8A'}
          />
        </svg>
      );
    }

    case 'magnet-poles': {
      const bgId = `${uid}-mag-bg`;
      const isAttract = spec.mode === 'attract';
      const isRepelNN = spec.mode === 'repel-nn';
      const isRepelSS = spec.mode === 'repel-ss';
      const isRing = spec.mode === 'ring-levitate';
      const isClip = spec.mode === 'iron-paperclip';

      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`磁鐵實驗圖：${spec.caption ?? spec.mode}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#FDF2F8" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#BFDBFE" strokeWidth="2" />

          {isRing ? (
            <g>
              {/* Wooden stand & rod */}
              <rect x="132" y="150" width="96" height="12" rx="4" fill="#B45309" />
              <rect x="174" y="42" width="12" height="110" rx="4" fill="#D97706" />
              {/* Bottom ring: bottom S (blue), top face N (red) */}
              <ellipse cx="180" cy="142" rx="42" ry="10" fill={revealed ? '#2563EB' : '#94A3B8'} stroke="#4A3426" strokeWidth="1.8" />
              <ellipse cx="180" cy="134" rx="42" ry="10" fill={revealed ? '#EF4444' : '#CBD5E1'} stroke="#4A3426" strokeWidth="1.8" />
              <text x="180" y="138" textAnchor="middle" fontSize="10.5" fontWeight="900" fill={revealed ? '#FFFFFF' : '#4A3426'}>
                {revealed ? '上面：N極' : '上面：？極'}
              </text>
              {/* Floating top ring (flipped): top S (blue), bottom face N (red) facing down */}
              <ellipse cx="180" cy="82" rx="42" ry="10" fill={revealed ? '#EF4444' : '#94A3B8'} stroke="#4A3426" strokeWidth="1.8" />
              <ellipse cx="180" cy="74" rx="42" ry="10" fill={revealed ? '#2563EB' : '#CBD5E1'} stroke="#4A3426" strokeWidth="1.8" />
              <text x="180" y="78" textAnchor="middle" fontSize="10.5" fontWeight="900" fill={revealed ? '#FFFFFF' : '#4A3426'}>
                {revealed ? '下面：N極' : '下面：？極'}
              </text>
              {/* Air gap indicator safely inside right margin */}
              {revealed ? (
                <g>
                  <text x="234" y="102" textAnchor="start" fontSize="11" fontWeight="900" fill="#7C3AED">
                    紅面對紅面
                  </text>
                  <text x="234" y="118" textAnchor="start" fontSize="11" fontWeight="900" fill="#7C3AED">
                    同極相斥懸浮！
                  </text>
                </g>
              ) : (
                <text x="234" y="112" textAnchor="start" fontSize="11.5" fontWeight="900" fill="#5C4033">
                  為什麼浮起？
                </text>
              )}
            </g>
          ) : isClip ? (
            <g>
              {/* Bar magnet */}
              <rect x="54" y="76" width="66" height="36" rx="4" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
              <rect x="120" y="76" width="66" height="36" rx="4" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2" />
              <text x="87" y="99" textAnchor="middle" fontSize="15" fontWeight="900" fill="#FFFFFF">N</text>
              <text x="153" y="99" textAnchor="middle" fontSize="15" fontWeight="900" fill="#FFFFFF">S</text>
              {/* Test items: iron paperclip vs plastic eraser */}
              <g transform="translate(230, 56)">
                <rect x="0" y="0" width="84" height="30" rx="8" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
                <text x="42" y="19" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0F172A">
                  鐵迴紋針
                </text>
              </g>
              <g transform="translate(230, 102)">
                <rect x="0" y="0" width="84" height="30" rx="8" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
                <text x="42" y="19" textAnchor="middle" fontSize="12" fontWeight="800" fill="#78350F">
                  塑膠尺
                </text>
              </g>
              {revealed ? (
                <>
                  <path d="M 226 71 L 194 86" stroke="#059669" strokeWidth="3.5" strokeLinecap="round" />
                  <text x="206" y="66" textAnchor="middle" fontSize="12" fontWeight="900" fill="#059669">✓</text>
                  <text x="210" y="122" textAnchor="middle" fontSize="12" fontWeight="900" fill="#DC2626">✕</text>
                </>
              ) : (
                <text x="208" y="98" textAnchor="middle" fontSize="16" fontWeight="900" fill="#475569">?</text>
              )}
            </g>
          ) : (
            <g>
              {/* Left Magnet */}
              <rect x="34" y="76" width="54" height="40" rx="4" fill={isRepelSS ? '#EF4444' : '#2563EB'} stroke="#1E293B" strokeWidth="2" />
              <rect x="88" y="76" width="54" height="40" rx="4" fill={isRepelSS ? '#2563EB' : '#EF4444'} stroke="#1E293B" strokeWidth="2" />
              <text x="61" y="102" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">
                {isRepelSS ? 'N' : 'S'}
              </text>
              <text x="115" y="102" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">
                {isRepelSS ? 'S' : 'N'}
              </text>

              {/* Right Magnet */}
              <rect x="218" y="76" width="54" height="40" rx="4" fill={isRepelNN ? '#EF4444' : '#2563EB'} stroke="#1E293B" strokeWidth="2" />
              <rect x="272" y="76" width="54" height="40" rx="4" fill={isRepelNN ? '#2563EB' : '#EF4444'} stroke="#1E293B" strokeWidth="2" />
              <text x="245" y="102" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">
                {isRepelNN ? 'N' : 'S'}
              </text>
              <text x="299" y="102" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">
                {isRepelNN ? 'S' : 'N'}
              </text>

              {/* Middle interaction (anti-spoiler until revealed) */}
              {revealed ? (
                isAttract ? (
                  <g>
                    <path d="M 152 96 L 174 96 M 208 96 L 186 96" stroke="#059669" strokeWidth="4" strokeLinecap="round" />
                    <polygon points="175,96 167,90 167,102" fill="#059669" />
                    <polygon points="185,96 193,90 193,102" fill="#059669" />
                    <text x="180" y="66" textAnchor="middle" fontSize="12" fontWeight="900" fill="#059669">
                      異極相吸！
                    </text>
                  </g>
                ) : (
                  <g>
                    <path d="M 172 96 L 150 96 M 188 96 L 210 96" stroke="#DC2626" strokeWidth="4" strokeLinecap="round" />
                    <polygon points="148,96 156,90 156,102" fill="#DC2626" />
                    <polygon points="212,96 204,90 204,102" fill="#DC2626" />
                    <text x="180" y="66" textAnchor="middle" fontSize="12" fontWeight="900" fill="#DC2626">
                      同極相斥！
                    </text>
                  </g>
                )
              ) : (
                <g>
                  <circle cx="180" cy="96" r="18" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" strokeDasharray="4 3" />
                  <text x="180" y="102" textAnchor="middle" fontSize="17" fontWeight="900" fill="#334155">
                    ?
                  </text>
                </g>
              )}
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg={revealed ? '#DCFCE7' : '#FFFFFF'} fg={revealed ? '#166534' : '#1E3A8A'} />
        </svg>
      );
    }

    case 'moon-phase': {
      const skyId = `${uid}-night-sky`;
      const clipId = `${uid}-moon-clip`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`月相觀察圖：${spec.caption ?? spec.phase}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <clipPath id={clipId}>
              <circle cx="180" cy="96" r="44" />
            </clipPath>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${skyId})`} stroke="#334155" strokeWidth="2" />
          {/* Decorative stars */}
          {[
            [42, 36],
            [86, 52],
            [290, 38],
            [322, 74],
            [56, 134],
            [304, 140],
          ].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r={i % 2 === 0 ? 2 : 1.5} fill="#FEF08A" opacity="0.85" />
          ))}

          {spec.phase === 'orbit-overview' ? (
            <g>
              {/* Sun & parallel rays from the right */}
              <circle cx="316" cy="96" r="24" fill="#FACC15" />
              <text x="316" y="100" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">太陽</text>
              <g stroke="#FDE047" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7">
                <line x1="286" y1="68" x2="254" y2="68" />
                <line x1="286" y1="96" x2="254" y2="96" />
                <line x1="286" y1="124" x2="254" y2="124" />
              </g>
              {/* Earth in center */}
              <circle cx="154" cy="96" r="22" fill="#2563EB" stroke="#93C5FD" strokeWidth="2" />
              <path d="M 146 86 Q 156 80 162 94 Q 152 104 144 96 Z" fill="#22C55E" />
              <text x="154" y="132" textAnchor="middle" fontSize="11" fontWeight="800" fill="#E2E8F0">地球</text>
              {/* Moon orbit */}
              <circle cx="154" cy="96" r="62" fill="none" stroke="#94A3B8" strokeWidth="1.8" strokeDasharray="5 4" />
              {/* All 4 orbital moons consistently lit on Sun-facing right half, dark on left half (space view) */}
              <circle cx="216" cy="96" r="10" fill="#FEF08A" stroke="#94A3B8" strokeWidth="1.2" />
              <path d="M 216 86 A 10 10 0 0 0 216 106 Z" fill="#334155" />
              <circle cx="92" cy="96" r="10" fill="#FEF08A" stroke="#94A3B8" strokeWidth="1.2" />
              <path d="M 92 86 A 10 10 0 0 0 92 106 Z" fill="#334155" />
              <circle cx="154" cy="34" r="10" fill="#FEF08A" />
              <path d="M 154 24 A 10 10 0 0 0 154 44 Z" fill="#334155" />
              <circle cx="154" cy="158" r="10" fill="#FEF08A" />
              <path d="M 154 148 A 10 10 0 0 0 154 168 Z" fill="#334155" />
              {revealed && (
                <>
                  <text x="234" y="48" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#E2E8F0">初一（新月）</text>
                  <text x="234" y="60" textAnchor="middle" fontSize="9" fontWeight="700" fill="#CBD5E1">背光面朝地</text>
                  <text x="24" y="84" fontSize="10" fontWeight="800" fill="#FEF08A">十五滿月</text>
                </>
              )}
            </g>
          ) : (
            <g>
              <circle cx="180" cy="96" r="44" fill="#334155" stroke="#64748B" strokeWidth="2" />
              <g clipPath={`url(#${clipId})`}>
                {spec.phase === 'full' && <circle cx="180" cy="96" r="44" fill="#FEF08A" />}
                {spec.phase === 'first-quarter' && (
                  <rect x="180" y="52" width="44" height="88" fill="#FEF08A" />
                )}
                {spec.phase === 'last-quarter' && (
                  <rect x="136" y="52" width="44" height="88" fill="#FEF08A" />
                )}
                {spec.phase === 'new' && (
                  <circle cx="180" cy="96" r="43" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
                )}
              </g>
              {/* Subtle crater marks */}
              <circle cx="166" cy="84" r="5" fill="#94A3B8" opacity="0.25" />
              <circle cx="195" cy="108" r="7" fill="#94A3B8" opacity="0.25" />
              <text x="58" y="96" fontSize="11" fontWeight="800" fill="#94A3B8">左（東）</text>
              <text x="262" y="96" fontSize="11" fontWeight="800" fill="#94A3B8">右（西）</text>
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg="#1E293B" fg="#FEF08A" />
        </svg>
      );
    }

    case 'water-physics': {
      const waterGrad = `${uid}-water`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`水與空氣實驗圖：${spec.caption ?? spec.mode}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={waterGrad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill="#F0F9FF" stroke="#BAE6FD" strokeWidth="2" />

          {spec.mode === 'capillary' && (
            <g>
              {/* Beaker with colored water */}
              <rect x="112" y="106" width="136" height="58" rx="8" fill="#FFFFFF" stroke="#0369A1" strokeWidth="2.5" />
              <rect x="115" y="128" width="130" height="33" rx="5" fill={`url(#${waterGrad})`} />
              {/* Paper towel strip dipped into water */}
              <rect x="164" y="34" width="32" height="114" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
              <rect x="166" y={revealed ? 56 : 114} width="28" height={revealed ? 90 : 32} fill="#38BDF8" opacity="0.65" />
              {revealed ? (
                <>
                  <path d="M 180 116 L 180 68" stroke="#0369A1" strokeWidth="3" strokeLinecap="round" />
                  <polygon points="180,62 174,72 186,72" fill="#0369A1" />
                  <text x="210" y="76" fontSize="11.5" fontWeight="900" fill="#0369A1">細縫吸水上升</text>
                </>
              ) : (
                <text x="210" y="80" fontSize="12" fontWeight="900" fill="#475569">衛生紙遇水 → ?</text>
              )}
            </g>
          )}

          {spec.mode === 'siphon' && (
            <g>
              {/* High tank shifted slightly down so label pill sits cleanly below/clear of tube */}
              <rect x="34" y="54" width="84" height="58" rx="8" fill="#FFFDF9" stroke="#0369A1" strokeWidth="2.4" />
              <rect x="37" y="74" width="78" height="35" rx="4" fill={`url(#${waterGrad})`} />
              <rect x="26" y="118" width="100" height="20" rx="10" fill="#FFFDF9" stroke="#38BDF8" strokeWidth="1.3" />
              <text x="76" y="132" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">高水位魚缸</text>
              {/* Low bucket */}
              <rect x="234" y="106" width="88" height="56" rx="8" fill="#FFFDF9" stroke="#0369A1" strokeWidth="2.4" />
              <rect x="237" y="136" width="82" height="23" rx="4" fill={`url(#${waterGrad})`} />
              <rect x="256" y="76" width="84" height="20" rx="10" fill="#FFFDF9" stroke="#38BDF8" strokeWidth="1.3" />
              <text x="298" y="90" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">低位置水桶</text>
              {/* Water-filled tube arched cleanly clear of both labels */}
              <path
                d="M 94 92 L 94 34 Q 170 16 244 54 L 244 134"
                fill="none"
                stroke="#0284C7"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M 94 92 L 94 34 Q 170 16 244 54 L 244 134"
                fill="none"
                stroke="#BAE6FD"
                strokeWidth="4"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />
              {revealed ? (
                <text x="176" y="150" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0369A1">
                  高處 → 低處流出！
                </text>
              ) : (
                <text x="176" y="150" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#5C4033">
                  水流方向 = ?
                </text>
              )}
            </g>
          )}

          {spec.mode === 'communicating' && (
            <g>
              {/* U-tube / teapot communicating vessels */}
              <path
                d="M 96 42 L 96 146 Q 96 160 112 160 L 248 160 Q 264 160 264 146 L 264 42"
                fill="none"
                stroke="#0369A1"
                strokeWidth="22"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 96 42 L 96 146 Q 96 160 112 160 L 248 160 Q 264 160 264 146 L 264 42"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="16"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {revealed ? (
                <>
                  <path
                    d="M 96 92 L 96 146 Q 96 160 112 160 L 248 160 Q 264 160 264 92"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="14"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="76"
                    y1="92"
                    x2="284"
                    y2="92"
                    stroke="#DC2626"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                  <text x="180" y="82" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#DC2626">
                    兩邊水面一樣高！
                  </text>
                </>
              ) : (
                <>
                  {/* Base water only — hide equal height until answered */}
                  <path
                    d="M 96 140 L 96 146 Q 96 160 112 160 L 248 160 Q 264 160 264 146 L 264 140"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="14"
                    strokeLinejoin="round"
                  />
                  <text x="96" y="102" textAnchor="middle" fontSize="14" fontWeight="900" fill="#0369A1">?</text>
                  <text x="264" y="102" textAnchor="middle" fontSize="14" fontWeight="900" fill="#0369A1">?</text>
                  <text x="180" y="96" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#475569">
                    兩邊水面高度 = ?
                  </text>
                </>
              )}
            </g>
          )}

          {spec.mode === 'water-cycle' && (
            <g>
              {/* Warm sunlit storybook sun */}
              <g transform="translate(56, 46)">
                <circle cx="0" cy="0" r="24" fill="#FEF08A" opacity="0.45" />
                <circle cx="0" cy="0" r="16" fill="#FBBF24" stroke="#D97706" strokeWidth="1.6" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <line key={deg} x1="0" y1="-20" x2="0" y2="-24" transform={`rotate(${deg})`} stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
                ))}
              </g>
              {/* Fluffy layered storybook cloud */}
              <g transform="translate(206, 46)">
                <path
                  d="M -6 14 C -16 14, -18 0, -6 -2 C -4 -14, 12 -18, 22 -10 C 32 -16, 48 -10, 48 2 C 56 4, 54 14, 44 14 Z"
                  fill="#F1F5F9"
                  stroke="#64748B"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M 2 4 Q 18 -6 36 2" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
              </g>
              {/* Rippling turquoise sea */}
              <path
                d="M 24 134 Q 56 128 88 134 Q 120 140 154 134 Q 176 130 192 135 L 192 162 Q 192 168 184 168 L 32 168 Q 24 168 24 162 Z"
                fill={`url(#${waterGrad})`}
                stroke="#0369A1"
                strokeWidth="1.5"
              />
              <path d="M 42 146 Q 58 142 74 146 M 112 152 Q 128 148 144 152" fill="none" stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
              {/* Layered organic storybook hills & river stream */}
              <path
                d="M 164 168 C 184 136, 214 108, 246 98 C 276 89, 306 112, 336 144 L 336 162 Q 336 168 328 168 Z"
                fill="#5EC47D"
                stroke="#4A3426"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M 218 168 C 240 134, 266 116, 294 110 C 312 106, 326 120, 336 138 L 336 162 Q 336 168 328 168 Z"
                fill="#3D9A62"
                opacity="0.55"
              />
              <path d="M 244 118 Q 220 136 196 142" fill="none" stroke="#7DD3FC" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
              {/* Curved evaporation wave arrow */}
              <path d="M 110 124 Q 104 104 112 88 Q 116 80 112 72" fill="none" stroke="#EA580C" strokeWidth="2.8" strokeDasharray="4 3" strokeLinecap="round" />
              <polygon points="112,65 106,75 118,75" fill="#EA580C" />
              <rect x="86" y="42" width="52" height="20" rx="10" fill="#FFF7ED" stroke="#FB923C" strokeWidth="1.3" />
              <text x="112" y="56" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#C2410C">
                {revealed ? '蒸發' : '?'}
              </text>
              {/* Delicate slanted raindrops */}
              <g stroke="#0284C7" strokeWidth="2.3" strokeLinecap="round">
                <path d="M 212 68 L 207 82 M 228 68 L 223 82 M 244 68 L 239 82" />
              </g>
              <rect x="266" y="64" width="66" height="20" rx="10" fill="#EFF6FF" stroke="#38BDF8" strokeWidth="1.3" />
              <text x="299" y="78" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">
                {revealed ? '凝結降雨' : '?'}
              </text>
            </g>
          )}

          {(spec.mode === 'air-bubble' || spec.mode === 'air-compress') && (
            <g>
              {spec.mode === 'air-bubble' ? (
                <>
                  {/* Pastel storybook bubble wand & iridescent soap bubbles with clear inner label */}
                  <line x1="78" y1="154" x2="122" y2="96" stroke="#7C3AED" strokeWidth="6" strokeLinecap="round" />
                  <circle cx="134" cy="80" r="18" fill="#F5F3FF" stroke="#7C3AED" strokeWidth="3.8" />
                  <circle cx="212" cy="74" r="32" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.4" opacity="0.92" />
                  <path d="M 190 60 Q 198 48 212 48" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
                  <circle cx="276" cy="104" r="20" fill="#FCE7F3" stroke="#F472B6" strokeWidth="2.2" opacity="0.9" />
                  <path d="M 264 95 Q 270 88 278 90" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
                  <circle cx="262" cy="48" r="13" fill="#FEF9C3" stroke="#FACC15" strokeWidth="2" opacity="0.92" />
                  <text x="212" y="78" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">
                    {revealed ? '裡面是空氣' : '?'}
                  </text>
                </>
              ) : (
                <>
                  {/* Sealed syringe showing compressed air — text cleanly positioned above barrel */}
                  <text x="180" y="54" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0284C7">
                    {revealed ? '空氣可壓縮且有彈性' : '堵住出口推活塞 → ?'}
                  </text>
                  <rect x="74" y="76" width="170" height="44" rx="8" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3" />
                  <rect x="78" y="80" width="70" height="36" rx="4" fill="#94A3B8" />
                  <line x1="42" y1="98" x2="78" y2="98" stroke="#475569" strokeWidth="8" strokeLinecap="round" />
                  <rect x="244" y="88" width="22" height="20" rx="4" fill="#DC2626" />
                  <text x="196" y="103" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0369A1">
                    {revealed ? '空氣室' : '?'}
                  </text>
                </>
              )}
            </g>
          )}

          {spec.mode === 'season-weather' && (
            <g>
              {/* 4 mini season cards (hide characteristics until revealed to prevent spoilers) */}
              {[
                { x: 26, short: '春', full: '春・花開', icon: '🌸', bg: '#FCE7F3', fg: '#BE185D' },
                { x: 108, short: '夏', full: '夏・雷雨', icon: '☀️', bg: '#FEF3C7', fg: '#B45309' },
                { x: 190, short: '秋', full: '秋・涼風', icon: '🍁', bg: '#FFEDD5', fg: '#C2410C' },
                { x: 272, short: '冬', full: '冬・寒冷', icon: '❄️', bg: '#DBEAFE', fg: '#1D4ED8' },
              ].map((s, idx) => (
                <g key={idx}>
                  <rect x={s.x} y="54" width="72" height="86" rx="12" fill={s.bg} stroke={s.fg} strokeWidth="2" />
                  <text x={s.x + 36} y="88" textAnchor="middle" fontSize="22">
                    {revealed ? s.icon : '❓'}
                  </text>
                  <text x={s.x + 36} y="118" textAnchor="middle" fontSize="11.5" fontWeight="900" fill={s.fg}>
                    {revealed ? s.full : s.short}
                  </text>
                </g>
              ))}
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg="#FFFFFF" fg="#0369A1" />
        </svg>
      );
    }

    case 'plant-anatomy': {
      const soilId = `${uid}-soil`;
      const skyId = `${uid}-plant-sky`;
      const leafId = `${uid}-leaf-grad`;
      const petalId = `${uid}-petal-grad`;
      const hl = spec.highlight;
      const isLeafHl = hl === 'leaf' || hl === 'photosynthesis';
      const isRootHl = hl === 'root';
      const isStemHl = hl === 'stem';
      const isFlowerHl = hl === 'flower';

      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`植物構造與觀察圖：${spec.caption ?? hl}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F4FBF6" />
              <stop offset="68%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#FAF3E6" />
            </linearGradient>
            <linearGradient id={soilId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B8875B" />
              <stop offset="35%" stopColor="#8C5E39" />
              <stop offset="100%" stopColor="#654025" />
            </linearGradient>
            <linearGradient id={leafId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={isLeafHl ? '#4ADE80' : '#86EFAC'} />
              <stop offset="100%" stopColor={isLeafHl ? '#15803D' : '#2E8B57'} />
            </linearGradient>
            <radialGradient id={petalId} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor={isFlowerHl ? '#FDA4AF' : '#FBCFE8'} />
              <stop offset="70%" stopColor={isFlowerHl ? '#F43F5E' : '#F472B6'} />
              <stop offset="100%" stopColor={isFlowerHl ? '#BE123C' : '#DB2777'} />
            </radialGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${skyId})`} stroke="#D8E8D4" strokeWidth="2" />

          {hl === 'five-senses' ? (
            <g>
              {[
                { x: 46, y: 82, icon: '👀', label: '眼・看' },
                { x: 112, y: 82, icon: '👂', label: '耳・聽' },
                { x: 180, y: 82, icon: '👃', label: '鼻・聞' },
                { x: 248, y: 82, icon: '✋', label: '手・摸' },
                { x: 312, y: 82, icon: '👅', label: '舌・嘗' },
              ].map((item, i) => (
                <g key={i}>
                  <circle cx={item.x} cy={item.y} r="25" fill="#FFFDF9" stroke="#3D8B5F" strokeWidth="2.2" />
                  <text x={item.x} y={item.y + 6} textAnchor="middle" fontSize="20">{item.icon}</text>
                  <text x={item.x} y={item.y + 44} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#4A3426">
                    {revealed ? item.label : '？'}
                  </text>
                </g>
              ))}
            </g>
          ) : (
            <g>
              {/* Soft sunlit meadow hill + curved storybook earth cross-section */}
              <path
                d="M 18 130 Q 100 120 180 127 Q 260 134 342 126 L 342 135 L 18 135 Z"
                fill="#B7E4C7"
                opacity="0.7"
              />
              <path
                d="M 18 130 Q 105 123 180 128 Q 260 133 342 127 L 342 162 Q 342 170 332 170 L 28 170 Q 18 170 18 162 Z"
                fill={`url(#${soilId})`}
                stroke="#5C4033"
                strokeWidth="1.6"
              />
              {/* Subtle soil strata & warm pebbles */}
              <path
                d="M 32 146 Q 110 142 190 148 Q 270 152 328 145"
                fill="none"
                stroke="#D6A97A"
                strokeWidth="1.4"
                strokeDasharray="6 6"
                opacity="0.45"
              />
              <ellipse cx="56" cy="154" rx="7" ry="3.5" fill="#A6754B" opacity="0.65" />
              <ellipse cx="108" cy="144" rx="5" ry="2.6" fill="#C99A6B" opacity="0.55" />
              <ellipse cx="268" cy="156" rx="8" ry="3.8" fill="#A6754B" opacity="0.6" />
              <ellipse cx="308" cy="143" rx="5" ry="2.6" fill="#C99A6B" opacity="0.5" />

              {/* Organic branching root system with fine root hairs */}
              {isRootHl && (
                <ellipse cx="176" cy="149" rx="46" ry="18" fill="#FEF08A" opacity="0.28" />
              )}
              <g
                fill="none"
                stroke={isRootHl ? '#FEF08A' : '#F3D6A8'}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* Primary taproot */}
                <path d="M 176 128 C 175 140, 178 152, 174 164" strokeWidth={isRootHl ? 4.2 : 3.2} />
                {/* Left lateral roots */}
                <path d="M 175 135 C 162 138, 150 146, 138 154" strokeWidth={isRootHl ? 3.2 : 2.4} />
                <path d="M 157 143 C 150 150, 146 157, 141 163" strokeWidth={isRootHl ? 2.2 : 1.7} />
                <path d="M 175 146 C 165 151, 159 158, 154 165" strokeWidth={isRootHl ? 2.3 : 1.8} />
                {/* Right lateral roots */}
                <path d="M 177 136 C 192 140, 204 147, 216 155" strokeWidth={isRootHl ? 3.2 : 2.4} />
                <path d="M 196 144 C 202 151, 206 158, 210 164" strokeWidth={isRootHl ? 2.2 : 1.7} />
                <path d="M 177 149 C 186 154, 193 159, 198 165" strokeWidth={isRootHl ? 2.2 : 1.7} />
                {/* Fine root hairs */}
                <path d="M 149 148 L 143 145 M 166 154 L 162 161 M 204 149 L 212 146 M 188 157 L 193 163" strokeWidth="1.2" opacity="0.85" />
              </g>

              {/* Sculpted gently curved botanical stem with vascular sheen */}
              {isStemHl && (
                <path
                  d="M 176 129 C 174 106, 179 84, 176 58"
                  fill="none"
                  stroke="#FEF08A"
                  strokeWidth="15"
                  strokeLinecap="round"
                  opacity="0.55"
                />
              )}
              <path
                d="M 172 130 C 170 106, 175 84, 173 56 L 180 56 C 182 84, 178 106, 181 130 Z"
                fill={isStemHl ? '#2D8A56' : '#4EA869'}
                stroke="#4A3426"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <path
                d="M 175.5 124 C 174 104, 177 84, 176 62"
                fill="none"
                stroke="#A7F3D0"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
              />

              {/* Left sculpted leaf with midrib & lateral veins */}
              <g>
                <path
                  d="M 173 103 C 156 96, 134 86, 121 96 C 132 111, 155 113, 173 105 Z"
                  fill={`url(#${leafId})`}
                  stroke="#4A3426"
                  strokeWidth={isLeafHl ? 2.1 : 1.6}
                  strokeLinejoin="round"
                />
                <path
                  d="M 171 103 C 156 100, 141 97, 127 97 M 157 100 L 149 94 M 146 98 L 139 103"
                  fill="none"
                  stroke="#DCFCE7"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  opacity="0.9"
                />
              </g>

              {/* Right sculpted leaf (slightly higher for natural phyllotaxis) */}
              <g>
                <path
                  d="M 179 92 C 196 81, 219 75, 232 85 C 221 100, 198 102, 179 94 Z"
                  fill={`url(#${leafId})`}
                  stroke="#4A3426"
                  strokeWidth={isLeafHl ? 2.1 : 1.6}
                  strokeLinejoin="round"
                />
                <path
                  d="M 181 92 C 196 88, 211 86, 226 85 M 196 89 L 204 82 M 208 87 L 214 92"
                  fill="none"
                  stroke="#DCFCE7"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  opacity="0.9"
                />
              </g>

              {/* Small sprouting side leaf near soil for organic fullness */}
              <path
                d="M 174 119 C 163 114, 152 114, 147 121 C 156 125, 166 124, 174 121 Z"
                fill="#6EE7B7"
                stroke="#4A3426"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />

              {/* Green calyx / sepals beneath flower */}
              <path
                d="M 166 57 Q 176 64 187 57 Q 181 51 176 54 Q 171 51 166 57 Z"
                fill="#3D8B5F"
                stroke="#4A3426"
                strokeWidth="1.4"
              />

              {/* Multi-layered 6-petal storybook blossom */}
              <g transform="translate(176, 44)">
                {isFlowerHl && <circle cx="0" cy="0" r="24" fill="#FDE68A" opacity="0.45" />}
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <path
                    key={deg}
                    d="M 0 -4 C -7 -8, -8 -21, 0 -22 C 8 -21, 7 -8, 0 -4 Z"
                    transform={`rotate(${deg})`}
                    fill={`url(#${petalId})`}
                    stroke="#5C4033"
                    strokeWidth="1.25"
                    strokeLinejoin="round"
                  />
                ))}
                {/* Golden pollen center with warm shading & highlight dots */}
                <circle cx="0" cy="0" r="8.5" fill="#FBBF24" stroke="#5C4033" strokeWidth="1.4" />
                <circle cx="-2.5" cy="-2.2" r="2.2" fill="#FEF9C3" opacity="0.85" />
                <circle cx="2.5" cy="1.8" r="1.2" fill="#D97706" />
                <circle cx="-2.2" cy="2.6" r="1.1" fill="#D97706" />
                <circle cx="2.8" cy="-2" r="1.1" fill="#D97706" />
              </g>

              {/* Photosynthesis sunbeams & curved exchange badges */}
              {hl === 'photosynthesis' ? (
                <g>
                  {/* Warm storybook sun */}
                  <g transform="translate(56, 42)">
                    <circle cx="0" cy="0" r="22" fill="#FEF08A" opacity="0.45" />
                    <circle cx="0" cy="0" r="15" fill="#FBBF24" stroke="#B45309" strokeWidth="1.6" />
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                      <line
                        key={deg}
                        x1="0"
                        y1="-19"
                        x2="0"
                        y2="-23"
                        transform={`rotate(${deg})`}
                        stroke="#EA580C"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    ))}
                  </g>
                  <path d="M 76 54 Q 100 66 122 82" fill="none" stroke="#EA580C" strokeWidth="2.4" strokeDasharray="4 3" strokeLinecap="round" />
                  <polygon points="126,85 117,84 122,76" fill="#EA580C" />
                  <rect x="34" y="65" width="44" height="18" rx="9" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.3" />
                  <text x="56" y="78" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#92400E">陽光</text>

                  <rect x="20" y="96" width="84" height="20" rx="10" fill="#EFF6FF" stroke="#60A5FA" strokeWidth="1.3" />
                  <text x="62" y="110" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#1D4ED8">二氧化碳 + 水</text>
                  <path d="M 106 105 Q 115 104 122 102" fill="none" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />

                  <path d="M 232 82 Q 244 76 254 74" fill="none" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
                  <polygon points="258,73 250,70 251,78" fill="#15803D" />
                  <rect x="256" y="62" width="88" height="24" rx="12" fill="#ECFDF5" stroke="#34D399" strokeWidth="1.4" />
                  <text x="300" y="78" textAnchor="middle" fontSize="11" fontWeight="900" fill="#166534">
                    {revealed ? '氧氣 + 養分' : '產生 ?'}
                  </text>
                </g>
              ) : (
                <g>
                  {/* Clean leader line pointing directly to highlighted organ */}
                  <path
                    d={
                      isRootHl
                        ? 'M 218 148 Q 258 134 274 74'
                        : isStemHl
                          ? 'M 183 84 Q 214 78 232 68'
                          : isLeafHl
                            ? 'M 228 84 Q 240 76 248 68'
                            : 'M 198 44 Q 218 46 232 54'
                    }
                    fill="none"
                    stroke="#7C5D4A"
                    strokeWidth="1.8"
                    strokeDasharray="3 3"
                    strokeLinecap="round"
                  />
                  <rect x="228" y="46" width="114" height="26" rx="13" fill="#FFFDF9" stroke="#3D8B5F" strokeWidth="1.6" />
                  <text x="285" y="63" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#166534">
                    {revealed
                      ? isRootHl
                        ? '根：吸水固定'
                        : isStemHl
                          ? '莖：輸送水分'
                          : isLeafHl
                            ? '葉：製造養分'
                            : isFlowerHl
                              ? '花：結果繁殖'
                              : '種子：發芽成長'
                      : '這個部位的功能 = ?'}
                  </text>
                </g>
              )}
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg="#FFFDF9" fg="#166534" />
        </svg>
      );
    }

    case 'insect-cycle': {
      const cardGrad = `${uid}-ins-bg`;
      const bodyGrad = `${uid}-ins-body`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`昆蟲與動物圖解：${spec.caption ?? spec.mode}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={cardGrad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEFCE8" />
              <stop offset="100%" stopColor="#ECFDF5" />
            </linearGradient>
            <linearGradient id={bodyGrad} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${cardGrad})`} stroke="#A7F3D0" strokeWidth="2" />

          {spec.mode === 'complete' && (
            <g>
              {[
                { key: 'egg', x: 54, y: 90, emoji: '🥚', label: '卵' },
                { key: 'larva', x: 138, y: 90, emoji: '🐛', label: '幼蟲' },
                { key: 'pupa', x: 222, y: 90, emoji: '🫘', label: '蛹' },
                { key: 'adult', x: 306, y: 90, emoji: '🦋', label: '成蟲' },
              ].map((st, idx) => {
                const isHl = spec.highlightStage === st.key;
                const hideName = isHl && !revealed;
                return (
                  <g key={st.key}>
                    {idx > 0 && (
                      <path
                        d={`M ${st.x - 52} 90 L ${st.x - 34} 90`}
                        stroke="#059669"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    )}
                    <circle
                      cx={st.x}
                      cy={st.y}
                      r="28"
                      fill={isHl ? '#FEF08A' : '#FFFDF9'}
                      stroke={isHl ? '#D97706' : '#059669'}
                      strokeWidth={isHl ? 3.5 : 2}
                    />
                    <text x={st.x} y={st.y + 6} textAnchor="middle" fontSize="22">
                      {hideName ? '❓' : st.emoji}
                    </text>
                    <text x={st.x} y={st.y + 46} textAnchor="middle" fontSize="12" fontWeight="900" fill="#166534">
                      {hideName ? `第${idx + 1}階段 ?` : st.label}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {spec.mode === 'incomplete' && (
            <g>
              {[
                { x: 76, emoji: '🥚', label: '卵' },
                { x: 180, emoji: '🦗', label: revealed ? '若蟲（無蛹期）' : '若蟲' },
                { x: 284, emoji: '🦗', label: '成蟲' },
              ].map((st, idx) => (
                <g key={idx}>
                  {idx > 0 && <path d={`M ${st.x - 66} 90 L ${st.x - 38} 90`} stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />}
                  <circle cx={st.x} cy="90" r="30" fill="#FFFDF9" stroke="#D97706" strokeWidth="2.5" />
                  <text x={st.x} y="97" textAnchor="middle" fontSize="24">{st.emoji}</text>
                  <text x={st.x} y="138" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#92400E">
                    {st.label}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'insect-body' && (
            <g>
              {/* Soft ground shadow under storybook insect */}
              <ellipse cx="182" cy="134" rx="92" ry="9" fill="#92400E" opacity="0.12" />

              {/* 6 jointed legs strictly attached to the thorax (3 upper + 3 lower) */}
              <g fill="none" stroke="#5C4033" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 152 80 L 140 60 L 128 54" />
                <path d="M 166 78 L 166 56 L 158 46" />
                <path d="M 180 80 L 194 58 L 208 52" />
                <path d="M 152 108 L 140 128 L 128 134" />
                <path d="M 166 110 L 166 132 L 158 140" />
                <path d="M 180 108 L 194 128 L 208 134" />
              </g>

              {/* Sculpted segmented abdomen with warm honey stripes */}
              <path
                d="M 190 94 C 194 74, 224 68, 256 76 C 276 81, 286 90, 284 96 C 282 104, 272 112, 254 115 C 224 120, 194 112, 190 94 Z"
                fill={`url(#${bodyGrad})`}
                stroke="#4A3426"
                strokeWidth="2.2"
              />
              <path d="M 218 73 Q 214 94 218 115 M 242 74 Q 238 94 242 115 M 263 80 Q 260 95 262 111" fill="none" stroke="#78350F" strokeWidth="2" opacity="0.65" />
              <ellipse cx="236" cy="83" rx="22" ry="5" fill="#FEF3C7" opacity="0.35" />

              {/* Sculpted thorax (center) */}
              <ellipse cx="166" cy="94" rx="26" ry="20" fill="#D97706" stroke="#4A3426" strokeWidth="2.2" />
              <ellipse cx="164" cy="85" rx="14" ry="5" fill="#FDE68A" opacity="0.4" />

              {/* Expressive storybook head with compound eye & curved segmented antennae */}
              <circle cx="116" cy="94" r="20" fill="#F59E0B" stroke="#4A3426" strokeWidth="2.2" />
              <ellipse cx="112" cy="84" rx="8" ry="4" fill="#FEF3C7" opacity="0.45" />
              <circle cx="107" cy="90" r="5" fill="#4A3426" />
              <circle cx="105.5" cy="88.5" r="1.8" fill="#FFFFFF" />
              <path d="M 103 101 Q 108 105 113 102" fill="none" stroke="#4A3426" strokeWidth="1.8" strokeLinecap="round" />
              {/* Curved antennae with tiny tips */}
              <path d="M 103 78 Q 86 64 74 68" fill="none" stroke="#4A3426" strokeWidth="2.3" strokeLinecap="round" />
              <circle cx="73" cy="68" r="2.6" fill="#4A3426" />
              <path d="M 110 75 Q 98 56 88 54" fill="none" stroke="#4A3426" strokeWidth="2.3" strokeLinecap="round" />
              <circle cx="87" cy="54" r="2.6" fill="#4A3426" />

              {/* Clean callout pill labels */}
              <rect x="96" y="146" width="38" height="20" rx="10" fill="#FFFDF9" stroke="#D97706" strokeWidth="1.4" />
              <text x="115" y="160" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#78350F">頭</text>
              <rect x="140" y="146" width="76" height="20" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
              <text x="178" y="160" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#78350F">
                {revealed ? '胸（6隻腳）' : '胸（?隻腳）'}
              </text>
              <rect x="224" y="146" width="38" height="20" rx="10" fill="#FFFDF9" stroke="#D97706" strokeWidth="1.4" />
              <text x="243" y="160" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#78350F">腹</text>
            </g>
          )}

          {spec.mode === 'animal-move' && (
            <g>
              {[
                { x: 74, icon: '🐦', label: '翅膀・飛翔' },
                { x: 180, icon: '🐟', label: '鰭・游泳' },
                { x: 286, icon: '🐇', label: '強壯後腳・跳躍' },
              ].map((a, idx) => (
                <g key={idx}>
                  <rect x={a.x - 44} y="46" width="88" height="92" rx="14" fill="#FFFDF9" stroke="#10B981" strokeWidth="2" />
                  <text x={a.x} y="92" textAnchor="middle" fontSize="28">{a.icon}</text>
                  <text x={a.x} y="124" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#065F46">
                    {revealed ? a.label : '構造 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg="#FFFDF9" fg="#065F46" />
        </svg>
      );
    }

    case 'heat-fire': {
      const fireGrad = `${uid}-fire`;
      const jarGrad = `${uid}-jar-glass`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`燃燒與熱傳播圖解：${spec.caption ?? spec.mode}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={fireGrad} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#DC2626" />
              <stop offset="60%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#FACC15" />
            </linearGradient>
            <linearGradient id={jarGrad} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill="#FFF7ED" stroke="#FED7AA" strokeWidth="2" />

          {spec.mode === 'fire-triangle' && (
            <g>
              <polygon points="180,34 116,152 244,152" fill="#FEF3C7" stroke="#EA580C" strokeWidth="4" strokeLinejoin="round" />
              <text x="180" y="114" textAnchor="middle" fontSize="28">🔥</text>
              <text x="180" y="25" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#B45309">
                {spec.missingSide === 'heat' && !revealed ? '？' : '達到燃點'}
              </text>
              <text x="104" y="152" textAnchor="end" fontSize="11.5" fontWeight="900" fill="#9A3412">
                {spec.missingSide === 'fuel' && !revealed ? '？' : '可燃物'}
              </text>
              <text x="254" y="152" textAnchor="start" fontSize="11" fontWeight="900" fill="#0369A1">
                {spec.missingSide === 'oxygen' && !revealed ? '？' : '助燃物(氧氣)'}
              </text>
            </g>
          )}

          {spec.mode === 'candle-jar' && (
            <g>
              {revealed && (
                <text x="180" y="28" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#DC2626">
                  氧氣不足 → 燭火熄滅
                </text>
              )}
              {/* Wooden tabletop & candle saucer */}
              <rect x="76" y="154" width="208" height="8" rx="4" fill="#A6754B" stroke="#5C4033" strokeWidth="1.4" />
              <ellipse cx="180" cy="153" rx="28" ry="5" fill="#FDE68A" stroke="#5C4033" strokeWidth="1.5" />
              {/* Sculpted wax candle with drip & wick */}
              <rect x="170" y="108" width="20" height="44" rx="4" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.8" />
              <path d="M 171 112 Q 175 120 179 113 Q 184 122 189 112" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
              <line x1="180" y1="108" x2="180" y2="100" stroke="#4A3426" strokeWidth="2" strokeLinecap="round" />
              {!revealed ? (
                <g>
                  <circle cx="180" cy="88" r="16" fill="#FEF08A" opacity="0.45" />
                  <path d="M 180 72 Q 191 88 180 101 Q 169 88 180 72 Z" fill={`url(#${fireGrad})`} />
                  <path d="M 180 83 Q 184 92 180 98 Q 176 92 180 83 Z" fill="#FEF9C3" />
                </g>
              ) : (
                <g>
                  {/* Delicate wispy smoke curl */}
                  <path d="M 180 98 C 174 88, 188 82, 178 70 C 173 63, 184 58, 182 52" fill="none" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
                  <rect x="236" y="78" width="60" height="22" rx="11" fill="#FFFDF9" stroke="#64748B" strokeWidth="1.4" />
                  <text x="266" y="93" textAnchor="middle" fontSize="11" fontWeight="900" fill="#475569">熄滅</text>
                </g>
              )}
              {/* Arched bell glass jar with knob & glossy specular highlight */}
              <circle cx="180" cy="39" r="5" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
              <path
                d="M 134 154 L 134 78 C 134 52, 152 44, 180 44 C 208 44, 226 52, 226 78 L 226 154 Z"
                fill={`url(#${jarGrad})`}
                stroke="#0284C7"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path d="M 144 142 L 144 82 C 144 64, 154 56, 166 53" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
            </g>
          )}

          {spec.mode === 'rust-iron' && (
            <g>
              {/* Genuine illustrated iron nail (flat head + tapered shaft + point + rust texture) */}
              <g transform="translate(52, 68)">
                {/* Flat nail head */}
                <rect x="0" y="6" width="12" height="36" rx="4" fill={revealed ? '#9A3412' : '#64748B'} stroke="#4A3426" strokeWidth="1.8" />
                {/* Tapered nail shaft + sharp tip */}
                <path
                  d="M 12 16 L 122 18 L 142 24 L 122 30 L 12 32 Z"
                  fill={revealed ? '#B45309' : '#94A3B8'}
                  stroke="#4A3426"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                {/* Metallic sheen or rust spots */}
                {revealed ? (
                  <g fill="#EA580C" opacity="0.85">
                    <circle cx="32" cy="21" r="4" />
                    <circle cx="58" cy="26" r="4.5" />
                    <circle cx="84" cy="21" r="3.8" />
                    <circle cx="106" cy="25" r="3.5" />
                    <circle cx="46" cy="22" r="2.5" fill="#7C2D12" />
                    <circle cx="74" cy="26" r="2.8" fill="#7C2D12" />
                  </g>
                ) : (
                  <line x1="20" y1="20" x2="112" y2="21" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
                )}
              </g>
              <rect x="74" y="114" width="84" height="22" rx="11" fill="#FFFDF9" stroke={revealed ? '#B45309' : '#64748B'} strokeWidth="1.5" />
              <text x="116" y="129" textAnchor="middle" fontSize="11" fontWeight="900" fill={revealed ? '#9A3412' : '#475569'}>
                {revealed ? '生鏽鐵釘' : '鐵釘'}
              </text>
              <rect x="216" y="58" width="96" height="26" rx="13" fill="#EFF6FF" stroke="#38BDF8" strokeWidth="1.5" />
              <text x="264" y="75" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0284C7">
                {revealed ? '💧 水分' : '條件 1 = ?'}
              </text>
              <rect x="216" y="96" width="96" height="26" rx="13" fill="#ECFDF5" stroke="#34D399" strokeWidth="1.5" />
              <text x="264" y="113" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#059669">
                {revealed ? '🌬️ 氧氣' : '條件 2 = ?'}
              </text>
            </g>
          )}

          {spec.mode === 'conduction' && (
            <g>
              {/* Metal rod heated on left */}
              <rect x="74" y="88" width="212" height="20" rx="5" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
              <circle cx="88" cy="126" r="14" fill={`url(#${fireGrad})`} />
              <text x="88" y="152" textAnchor="middle" fontSize="11" fontWeight="800" fill="#DC2626">加熱端</text>
              {revealed && (
                <>
                  <path d="M 110 74 L 258 74" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
                  <polygon points="266,74 254,68 254,80" fill="#DC2626" />
                  <text x="186" y="64" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#DC2626">
                    熱沿固體傳導：高溫 → 低溫
                  </text>
                </>
              )}
            </g>
          )}

          {spec.mode === 'convection' && (
            <g>
              {/* Pot of boiling water (hide flow arrows until revealed) */}
              <rect x="116" y="56" width="128" height="92" rx="10" fill="#E0F2FE" stroke="#0369A1" strokeWidth="3" />
              <circle cx="180" cy="162" r="10" fill={`url(#${fireGrad})`} />
              {revealed ? (
                <>
                  <path d="M 180 134 L 180 76" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
                  <polygon points="180,68 174,78 186,78" fill="#DC2626" />
                  <path d="M 142 78 L 142 132 M 218 78 L 218 132" stroke="#2563EB" strokeWidth="3" strokeDasharray="4 3" />
                  <polygon points="142,138 136,128 148,128" fill="#2563EB" />
                  <polygon points="218,138 212,128 224,128" fill="#2563EB" />
                </>
              ) : (
                <text x="180" y="110" textAnchor="middle" fontSize="22" fontWeight="900" fill="#0369A1">
                  ?
                </text>
              )}
              <text x="270" y="96" fontSize="11" fontWeight="900" fill="#DC2626">
                {revealed ? '熱水上升' : '熱水 ?'}
              </text>
              <text x="270" y="122" fontSize="11" fontWeight="900" fill="#2563EB">
                {revealed ? '冷水下降' : '冷水 ?'}
              </text>
            </g>
          )}

          {spec.mode === 'radiation' && (
            <g>
              {/* Sun radiating across vacuum to Earth */}
              <circle cx="72" cy="96" r="28" fill="#FACC15" stroke="#EA580C" strokeWidth="2.5" />
              <text x="72" y="100" textAnchor="middle" fontSize="12" fontWeight="900" fill="#78350F">太陽</text>
              <path d="M 112 82 Q 146 72 180 82 T 242 82" fill="none" stroke="#F97316" strokeWidth="3" />
              <path d="M 112 106 Q 146 96 180 106 T 242 106" fill="none" stroke="#F97316" strokeWidth="3" />
              <circle cx="284" cy="96" r="24" fill="#2563EB" stroke="#93C5FD" strokeWidth="2" />
              <text x="284" y="100" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">地球</text>
              <text x="180" y="60" textAnchor="middle" fontSize="11" fontWeight="900" fill="#9A3412">
                {revealed ? '不需介質・熱輻射' : '太空真空中傳熱 = ?'}
              </text>
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg="#FFFFFF" fg="#9A3412" />
        </svg>
      );
    }

    case 'solar-force': {
      const gradId = `${uid}-sf-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`光影天文與力學圖解：${spec.caption ?? spec.mode}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#EFF6FF" />
              <stop offset="100%" stopColor="#F8FAFC" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${gradId})`} stroke="#CBD5E1" strokeWidth="2" />

          {spec.mode === 'shadow-light' && (
            <g>
              {/* Warm storybook meadow ground strip */}
              <path d="M 24 150 Q 180 144 336 150 L 336 164 Q 336 170 328 170 L 32 170 Q 24 170 24 164 Z" fill="#DCFCE7" stroke="#A7F3D0" strokeWidth="1.2" />
              {/* Glowing storybook sun on left + dashed sunbeam */}
              <g transform="translate(60, 56)">
                <circle cx="0" cy="0" r="24" fill="#FEF08A" opacity="0.45" />
                <circle cx="0" cy="0" r="16" fill="#FBBF24" stroke="#D97706" strokeWidth="1.6" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <line key={deg} x1="0" y1="-20" x2="0" y2="-24" transform={`rotate(${deg})`} stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
                ))}
              </g>
              <line x1="82" y1="68" x2="160" y2="102" stroke="#F59E0B" strokeWidth="2.4" strokeDasharray="5 4" strokeLinecap="round" />
              <line x1="80" y1="78" x2="170" y2="136" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="4 4" opacity="0.6" strokeLinecap="round" />

              {/* Soft cast shadow on meadow right side (only when revealed) */}
              {revealed ? (
                <>
                  <ellipse cx="244" cy="151" rx="58" ry="8" fill="#4A3426" opacity="0.34" />
                  <rect x="200" y="114" width="108" height="22" rx="11" fill="#FFFDF9" stroke="#7C5D4A" strokeWidth="1.4" />
                  <text x="254" y="129" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4A3426">
                    影子在光的反方向
                  </text>
                </>
              ) : (
                <>
                  <text x="110" y="138" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#5C4033">
                    ← 左邊？
                  </text>
                  <text x="252" y="138" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#5C4033">
                    右邊？ →
                  </text>
                </>
              )}

              {/* Sculpted storybook tree (curved brown trunk + layered cloud canopy) */}
              <path
                d="M 173 151 C 175 130, 174 114, 175 96 L 184 96 C 185 114, 185 130, 189 151 Z"
                fill="#A6754B"
                stroke="#4A3426"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M 156 96 C 148 90, 150 74, 162 72 C 166 58, 188 56, 196 70 C 208 72, 212 88, 202 96 C 192 103, 168 103, 156 96 Z"
                fill="#4EA869"
                stroke="#4A3426"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <ellipse cx="172" cy="76" rx="12" ry="7" fill="#86EFAC" opacity="0.55" />
            </g>
          )}

          {spec.mode === 'sun-path' && (
            <g>
              <line x1="42" y1="146" x2="318" y2="146" stroke="#64748B" strokeWidth="3" />
              <path d="M 64 146 Q 180 28 296 146" fill="none" stroke="#F59E0B" strokeWidth="3.5" strokeDasharray="6 4" />
              <circle cx="180" cy="60" r="16" fill="#FACC15" stroke="#EA580C" strokeWidth="2" />
              <text x="64" y="164" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1E3A8A">東（升起）</text>
              <text x="180" y="36" textAnchor="middle" fontSize="11" fontWeight="900" fill="#EA580C">
                {revealed ? '中午最高・影子最短' : '最高點 = 什麼時候？'}
              </text>
              <text x="296" y="164" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1E3A8A">西（落下）</text>
            </g>
          )}

          {spec.mode === 'solar-system' && (
            <g>
              <rect x="16" y="16" width="328" height="156" rx="14" fill="#0F172A" />
              <circle cx="48" cy="94" r="22" fill="#FACC15" />
              {[
                { x: 88, r: 4, fill: '#94A3B8', name: '水' },
                { x: 112, r: 6, fill: '#FDBA74', name: '金' },
                { x: 138, r: 6.5, fill: '#3B82F6', name: '地' },
                { x: 164, r: 5, fill: '#EF4444', name: '火' },
                { x: 202, r: 15, fill: '#D97706', name: '木' },
                { x: 244, r: 12.5, fill: '#FDE047', name: '土' },
                { x: 282, r: 9.5, fill: '#38BDF8', name: '天' },
                { x: 314, r: 9, fill: '#2563EB', name: '海' },
              ].map((p, idx) => (
                <g key={idx}>
                  {p.name === '土' && (
                    <ellipse cx={p.x} cy="94" rx="20" ry="5" fill="none" stroke="#FEF08A" strokeWidth="2" />
                  )}
                  <circle cx={p.x} cy="94" r={p.r} fill={p.fill} />
                  <text x={p.x} y="128" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#E2E8F0">
                    {p.name}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'spring-force' && (
            <g>
              {/* Fixed beam + two springs with 1 weight vs 2 weights */}
              <rect x="64" y="34" width="232" height="10" rx="4" fill="#334155" />
              {/* Spring 1 */}
              <path d="M 126 44 L 116 56 L 136 68 L 116 80 L 126 92" fill="none" stroke="#2563EB" strokeWidth="3" />
              <rect x="112" y="92" width="28" height="22" rx="4" fill="#F59E0B" />
              <text x="126" y="107" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">1個</text>
              {/* Spring 2 */}
              <path d="M 234 44 L 222 60 L 246 76 L 222 92 L 246 108 L 234 122" fill="none" stroke="#DC2626" strokeWidth="3" />
              <rect x="220" y="122" width="28" height="32" rx="4" fill="#EA580C" />
              <text x="234" y="142" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">2個</text>
            </g>
          )}

          {spec.mode === 'friction' && (
            <g>
              {/* Smooth vs rough surface */}
              <rect x="34" y="76" width="132" height="10" rx="3" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
              <rect x="58" y="54" width="38" height="22" rx="5" fill="#2563EB" />
              <text x="100" y="104" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0369A1">光滑冰面</text>

              <path d="M 194 82 L 204 76 L 214 82 L 224 76 L 234 82 L 244 76 L 254 82 L 264 76 L 274 82 L 284 76 L 294 82 L 304 76 L 314 82" fill="none" stroke="#92400E" strokeWidth="3" />
              <rect x="226" y="54" width="38" height="22" rx="5" fill="#D97706" />
              <text x="256" y="104" textAnchor="middle" fontSize="11" fontWeight="800" fill="#92400E">粗糙砂紙</text>

              <text x="180" y="138" textAnchor="middle" fontSize="12" fontWeight="900" fill="#334155">
                {revealed ? '接觸面越粗糙，摩擦力越大' : '哪一邊摩擦力較大？'}
              </text>
            </g>
          )}

          {spec.mode === 'lever-balance' && (
            <g>
              {/* Seesaw lever */}
              <polygon points="180,104 162,148 198,148" fill="#64748B" />
              <line x1="68" y1="104" x2="292" y2="104" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
              <rect x="86" y="76" width="28" height="26" rx="4" fill="#2563EB" />
              <rect x="246" y="76" width="28" height="26" rx="4" fill="#DC2626" />
              <text x="180" y="164" textAnchor="middle" fontSize="11" fontWeight="900" fill="#334155">支點</text>
              <text x="100" y="68" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1D4ED8">力臂</text>
              <text x="260" y="68" textAnchor="middle" fontSize="11" fontWeight="800" fill="#B91C1C">力臂</text>
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg="#FFFFFF" fg="#1E3A8A" />
        </svg>
      );
    }

    case 'acid-base': {
      const bgId = `${uid}-ab-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`水溶液與酸鹼實驗圖解：${spec.caption ?? spec.mode}`}
          data-science-visual={spec.kind}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#EFF6FF" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#C4B5FD" strokeWidth="2" />

          {spec.mode === 'litmus-test' && (
            <g>
              {[
                { x: 84, liquid: '#FEF08A', strips: [{ dx: -5, top: '#3B82F6', bot: '#EF4444' }], item: '檸檬汁', res: '酸性：藍→紅', fg: '#B91C1C' },
                {
                  x: 180,
                  liquid: '#E0F2FE',
                  strips: [
                    { dx: -11, top: '#3B82F6', bot: '#3B82F6' },
                    { dx: 3, top: '#EF4444', bot: '#EF4444' },
                  ],
                  item: '食鹽水',
                  res: '中性：紅藍皆不變',
                  fg: '#0369A1',
                },
                { x: 276, liquid: '#D1FAE5', strips: [{ dx: -5, top: '#EF4444', bot: '#2563EB' }], item: '小蘇打水', res: '鹼性：紅→藍', fg: '#1D4ED8' },
              ].map((t, idx) => (
                <g key={idx}>
                  <rect x={t.x - 24} y="56" width="48" height="86" rx="16" fill="#FFFFFF" stroke="#5C4033" strokeWidth="2" />
                  <rect x={t.x - 20} y="92" width="40" height="46" rx="12" fill={t.liquid} />
                  {t.strips.map((st, sIdx) => (
                    <g key={sIdx}>
                      <rect x={t.x + st.dx} y="34" width={t.strips.length > 1 ? 8 : 10} height="36" rx="2" fill={st.top} stroke="#4A3426" strokeWidth="1" />
                      <rect x={t.x + st.dx} y="70" width={t.strips.length > 1 ? 8 : 10} height="34" rx="2" fill={revealed ? st.bot : '#CBD5E1'} stroke="#4A3426" strokeWidth="1" />
                    </g>
                  ))}
                  <text x={t.x} y="156" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">{t.item}</text>
                  <text x={t.x} y="170" textAnchor="middle" fontSize="9.2" fontWeight="900" fill={revealed ? t.fg : '#5C4033'}>
                    {revealed ? t.res : '石蕊試紙 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'cabbage-indicator' && (
            <g>
              <text x="180" y="34" textAnchor="middle" fontSize="12" fontWeight="900" fill="#6D28D9">
                紫色高麗菜汁天然酸鹼指示劑
              </text>
              {[
                { x: 84, color: '#EC4899', item: '白醋', res: '酸性 → 偏紅粉' },
                { x: 180, color: '#8B5CF6', item: '純水', res: '中性 → 保持紫' },
                { x: 276, color: '#14B8A6', item: '肥皂水', res: '鹼性 → 偏藍綠' },
              ].map((t, idx) => (
                <g key={idx}>
                  <rect x={t.x - 26} y="52" width="52" height="82" rx="14" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2" />
                  <rect x={t.x - 22} y="80" width="44" height="50" rx="10" fill={revealed ? t.color : '#A78BFA'} />
                  <text x={t.x} y="150" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E293B">{t.item}</text>
                  <text x={t.x} y="166" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#5B21B6">
                    {revealed ? t.res : '變色結果 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'dissolve-saturation' && (
            <g>
              <rect x="64" y="54" width="88" height="92" rx="10" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
              <line x1="68" y1="74" x2="148" y2="74" stroke="#38BDF8" strokeWidth="2" />
              <circle cx="96" cy="108" r="2.5" fill="#0369A1" opacity="0.35" />
              <circle cx="118" cy="118" r="2.5" fill="#0369A1" opacity="0.35" />
              <text x="108" y="164" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0369A1">
                {revealed ? '完全溶解（澄清均勻）' : '杯 A：透明無沉澱'}
              </text>

              <rect x="208" y="54" width="88" height="92" rx="10" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
              <line x1="212" y1="74" x2="292" y2="74" stroke="#38BDF8" strokeWidth="2" />
              <ellipse cx="252" cy="138" rx="28" ry="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
              <text x="252" y="164" textAnchor="middle" fontSize="11" fontWeight="900" fill="#B45309">
                {revealed ? '已達飽和（底部沉澱）' : '杯 B：底部有顆粒'}
              </text>
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#5B21B6" />
        </svg>
      );
    }

    case 'sound-light': {
      const bgId = `${uid}-sl-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`聲音與光學圖解：${spec.caption ?? spec.mode}`}
          data-science-visual={spec.kind}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="100%" stopColor="#F0F9FF" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#FCD34D" strokeWidth="2" />

          {spec.mode === 'string-pitch' && (
            <g>
              {/* Long string vs short string */}
              <rect x="44" y="54" width="12" height="100" rx="4" fill="#92400E" />
              <rect x="300" y="54" width="12" height="40" rx="4" fill="#92400E" />
              <rect x="196" y="114" width="12" height="40" rx="4" fill="#92400E" />
              <path d="M 56 74 Q 178 62 300 74" fill="none" stroke="#2563EB" strokeWidth="3.5" />
              <text x="178" y="42" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1D4ED8">
                {revealed ? '長弦・振動較慢 → 聲音較低' : '較長的弦（音調 = ?）'}
              </text>
              <path d="M 56 134 Q 126 122 196 134" fill="none" stroke="#DC2626" strokeWidth="3.5" />
              <text x="64" y="106" textAnchor="start" fontSize="11" fontWeight="900" fill="#B91C1C">
                {revealed ? '短弦・振動較快 → 聲音較高' : '較短的弦（音調 = ?）'}
              </text>
            </g>
          )}

          {spec.mode === 'volume-amplitude' && (
            <g>
              <text x="96" y="42" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0369A1">輕敲（小幅度振動）</text>
              <path d="M 32 94 Q 54 82 76 94 T 120 94 T 164 94" fill="none" stroke="#0284C7" strokeWidth="3" />
              <text x="96" y="138" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0369A1">
                {revealed ? '音量較小' : '音量 = ?'}
              </text>

              <line x1="180" y1="30" x2="180" y2="154" stroke="#CBD5E1" strokeWidth="1.8" strokeDasharray="4 4" />

              <text x="266" y="42" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#DC2626">重敲（大幅度振動）</text>
              <path d="M 196 94 Q 218 54 240 94 T 284 94 T 328 94" fill="none" stroke="#DC2626" strokeWidth="3.5" />
              <text x="266" y="138" textAnchor="middle" fontSize="11" fontWeight="900" fill="#DC2626">
                {revealed ? '音量較大' : '音量 = ?'}
              </text>
            </g>
          )}

          {spec.mode === 'light-reflect' && (
            <g>
              {/* Flat mirror at bottom */}
              <rect x="64" y="142" width="232" height="10" rx="3" fill="#94A3B8" stroke="#475569" strokeWidth="2" />
              <line x1="180" y1="42" x2="180" y2="142" stroke="#64748B" strokeWidth="1.6" strokeDasharray="4 4" />
              {/* Incident ray */}
              <line x1="92" y1="54" x2="180" y2="142" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
              <polygon points="144,106 132,102 140,94" fill="#F59E0B" />
              {/* Reflected ray */}
              <line x1="180" y1="142" x2="268" y2="54" stroke="#EA580C" strokeWidth="4" strokeLinecap="round" />
              <polygon points="240,82 228,86 236,94" fill="#EA580C" />
              <text x="108" y="48" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B45309">入射光</text>
              <text x="252" y="48" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#C2410C">
                {revealed ? '反射光（入射角＝反射角）' : '光遇鏡面 = ?'}
              </text>
              <text x="180" y="168" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#334155">平面鏡</text>
            </g>
          )}

          {spec.mode === 'light-refract' && (
            <g>
              {/* Glass of water with upward-bent apparent straw (apparent depth is shallower) */}
              <rect x="132" y="48" width="116" height="106" rx="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
              <rect x="135" y="96" width="110" height="55" rx="7" fill="#BAE6FD" fillOpacity="0.72" />
              {/* Above-water straw entering surface at (186, 96) */}
              <line x1="156" y1="30" x2="186" y2="96" stroke="#EF4444" strokeWidth="6" strokeLinecap="round" />
              {/* Faint dashed true submerged straw path when revealed */}
              {revealed && (
                <line x1="186" y1="96" x2="208" y2="144" stroke="#94A3B8" strokeWidth="2.2" strokeDasharray="4 3" />
              )}
              {/* Apparent submerged straw bends UPWARD / shallower toward the water surface */}
              <line x1="194" y1="97" x2="232" y2="124" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
              <text x="284" y="80" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#5C4033">空氣</text>
              <text x="284" y="128" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">水中</text>
              {revealed ? (
                <g>
                  <text x="72" y="100" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#B91C1C">
                    光的折射
                  </text>
                  <text x="72" y="116" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0369A1">
                    水中看起來變淺偏折
                  </text>
                </g>
              ) : (
                <g>
                  <text x="72" y="98" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B91C1C">
                    吸管看起來偏折
                  </text>
                  <text x="72" y="114" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B91C1C">
                    是什麼現象？
                  </text>
                </g>
              )}
            </g>
          )}

          {spec.mode === 'prism-spectrum' && (
            <g>
              <rect x="20" y="22" width="320" height="142" rx="14" fill="#0F172A" />
              {/* White light entering prism */}
              <line x1="36" y1="98" x2="144" y2="88" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
              <text x="74" y="76" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#F8FAFC">白光</text>
              {/* Glass prism */}
              <polygon points="176,42 130,136 222,136" fill="#E0F2FE" fillOpacity="0.28" stroke="#7DD3FC" strokeWidth="2.5" />
              {/* 7 rainbow rays */}
              {['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#4F46E5', '#A855F7'].map((col, idx) => (
                <line
                  key={idx}
                  x1="198"
                  y1={84 + idx * 3}
                  x2="320"
                  y2={56 + idx * 14}
                  stroke={revealed ? col : '#94A3B8'}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              ))}
              <text x="278" y="44" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FDE047">
                {revealed ? '紅橙黃綠藍靛紫（色散）' : '通過三稜鏡 = ?'}
              </text>
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#B45309" />
        </svg>
      );
    }

    case 'microbe-lab': {
      const bgId = `${uid}-mic-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`微生物與食品保存圖解：${spec.caption ?? spec.mode}`}
          data-science-visual={spec.kind}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ECFDF5" />
              <stop offset="100%" stopColor="#FEFCE8" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#86EFAC" strokeWidth="2" />

          {spec.mode === 'mold-conditions' && (
            <g>
              {/* Warm & moist bread vs Cold & dry bread */}
              <rect x="44" y="42" width="118" height="114" rx="14" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
              <rect x="70" y="64" width="66" height="54" rx="10" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
              <circle cx="90" cy="84" r="7" fill="#15803D" opacity={revealed ? 0.85 : 0.25} />
              <circle cx="114" cy="96" r="9" fill="#166534" opacity={revealed ? 0.85 : 0.25} />
              <text x="103" y="138" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B45309">
                溫暖＋潮溼
              </text>
              <text x="103" y="152" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#DC2626">
                {revealed ? '容易長黴菌' : '變化 = ?'}
              </text>

              <rect x="198" y="42" width="118" height="114" rx="14" fill="#EFF6FF" stroke="#2563EB" strokeWidth="2" />
              <rect x="224" y="64" width="66" height="54" rx="10" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
              <text x="257" y="138" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#1D4ED8">
                低溫＋乾燥
              </text>
              <text x="257" y="152" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#059669">
                {revealed ? '不易發黴' : '變化 = ?'}
              </text>
            </g>
          )}

          {spec.mode === 'food-preserve' && (
            <g>
              {[
                { x: 74, icon: '❄️', title: '低溫冷藏冷凍', sub: '減緩生長' },
                { x: 180, icon: '☀️', title: '乾燥脫水', sub: '去除水分' },
                { x: 286, icon: '📦', title: '真空密封', sub: '隔絕空氣' },
              ].map((m, idx) => (
                <g key={idx}>
                  <rect x={m.x - 46} y="42" width="92" height="110" rx="14" fill="#FFFFFF" stroke="#059669" strokeWidth="2" />
                  <text x={m.x} y="82" textAnchor="middle" fontSize="26">{m.icon}</text>
                  <text x={m.x} y="114" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#065F46">
                    {m.title}
                  </text>
                  <text x={m.x} y="134" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#047857">
                    {revealed ? m.sub : '原理 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'good-microbes' && (
            <g>
              {/* Microscope lens view */}
              <circle cx="114" cy="96" r="52" fill="#FFFFFF" stroke="#059669" strokeWidth="4" />
              <ellipse cx="96" cy="84" rx="14" ry="7" fill="#34D399" />
              <ellipse cx="128" cy="108" rx="16" ry="7" fill="#10B981" />
              <circle cx="124" cy="76" r="8" fill="#6EE7B7" />
              <circle cx="94" cy="112" r="7" fill="#A7F3D0" />
              <text x="114" y="164" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#065F46">
                顯微鏡下的益菌
              </text>
              <rect x="190" y="48" width="142" height="96" rx="14" fill="#FFFFFF" stroke="#10B981" strokeWidth="2" />
              <text x="261" y="76" textAnchor="middle" fontSize="11" fontWeight="900" fill="#065F46">
                發酵美味好幫手
              </text>
              <text x="261" y="102" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#047857">
                {revealed ? '🥛 乳酸菌 → 優格' : '🥛 優格 = ?'}
              </text>
              <text x="261" y="126" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#047857">
                {revealed ? '🍞 酵母菌 → 麵包膨鬆' : '🍞 麵包 = ?'}
              </text>
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#065F46" />
        </svg>
      );
    }

    case 'weather-front': {
      const bgId = `${uid}-wf-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`天氣系統與鋒面圖解：${spec.caption ?? spec.mode}`}
          data-science-visual={spec.kind}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#F0F9FF" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#7DD3FC" strokeWidth="2" />

          {spec.mode === 'pressure-hl' && (
            <g>
              {/* High Pressure H (left) */}
              <circle cx="102" cy="94" r="52" fill="#FEF9C3" fillOpacity="0.65" stroke="#D97706" strokeWidth="2" strokeDasharray="5 4" />
              <circle cx="102" cy="94" r="32" fill="#FEF08A" stroke="#D97706" strokeWidth="2" />
              <text x="102" y="102" textAnchor="middle" fontSize="24" fontWeight="900" fill="#B45309">H</text>
              <text x="102" y="34" textAnchor="middle" fontSize="11" fontWeight="900" fill="#92400E">高氣壓中心</text>
              <text x="102" y="162" textAnchor="middle" fontSize="10" fontWeight="900" fill="#B45309">
                {revealed ? '空氣下沉 → 晴朗少雲' : '天氣特徵 = ?'}
              </text>
              {/* Low Pressure L (right) */}
              <circle cx="258" cy="94" r="52" fill="#DBEAFE" fillOpacity="0.8" stroke="#2563EB" strokeWidth="2" strokeDasharray="5 4" />
              <circle cx="258" cy="94" r="32" fill="#BFDBFE" stroke="#2563EB" strokeWidth="2" />
              <text x="258" y="102" textAnchor="middle" fontSize="24" fontWeight="900" fill="#1D4ED8">L</text>
              <text x="258" y="34" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E40AF">低氣壓中心</text>
              <text x="258" y="162" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1D4ED8">
                {revealed ? '空氣上升 → 多雲降雨' : '天氣特徵 = ?'}
              </text>
            </g>
          )}

          {spec.mode === 'fronts-map' && (
            <g>
              {/* Cold front row */}
              <line x1="40" y1="54" x2="210" y2="54" stroke="#2563EB" strokeWidth="3.2" strokeLinecap="round" />
              {[72, 114, 156, 194].map((x) => (
                <polygon key={`cf-${x}`} points={`${x - 8},54 ${x + 8},54 ${x},67`} fill="#2563EB" />
              ))}
              <text x="228" y="59" textAnchor="start" fontSize="11" fontWeight="900" fill="#1D4ED8">
                {revealed ? '冷鋒（降溫陣雨）' : '藍三角 = ?'}
              </text>
              {/* Warm front row */}
              <line x1="40" y1="102" x2="210" y2="102" stroke="#DC2626" strokeWidth="3.2" strokeLinecap="round" />
              {[72, 114, 156, 194].map((x) => (
                <path key={`wf-${x}`} d={`M ${x - 8} 102 A 8 8 0 0 1 ${x + 8} 102 Z`} fill="#DC2626" />
              ))}
              <text x="228" y="107" textAnchor="start" fontSize="11" fontWeight="900" fill="#B91C1C">
                {revealed ? '暖鋒（氣溫回升）' : '紅半圓 = ?'}
              </text>
              {/* Stationary front row */}
              <line x1="40" y1="148" x2="210" y2="148" stroke="#7C3AED" strokeWidth="3.2" strokeLinecap="round" />
              <polygon points="64,148 80,148 72,160" fill="#2563EB" />
              <path d="M 106 148 A 8 8 0 0 1 122 148 Z" fill="#DC2626" />
              <polygon points="148,148 164,148 156,160" fill="#2563EB" />
              <path d="M 186 148 A 8 8 0 0 1 202 148 Z" fill="#DC2626" />
              <text x="228" y="153" textAnchor="start" fontSize="11" fontWeight="900" fill="#6D28D9">
                {revealed ? '滯留鋒（梅雨季）' : '交替排列 = ?'}
              </text>
            </g>
          )}

          {spec.mode === 'typhoon-spiral' && (
            <g>
              {/* Counterclockwise spiral rainbands */}
              <circle cx="156" cy="96" r="64" fill="#DBEAFE" stroke="#60A5FA" strokeWidth="2" />
              <path d="M 156 38 A 58 58 0 0 0 104 124" fill="none" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
              <path d="M 156 154 A 58 58 0 0 0 208 68" fill="none" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
              <path d="M 122 64 A 42 42 0 0 0 122 128" fill="none" stroke="#0284C7" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M 190 128 A 42 42 0 0 0 190 64" fill="none" stroke="#0284C7" strokeWidth="4.5" strokeLinecap="round" />
              {/* Calm eye in center */}
              <circle cx="156" cy="96" r="14" fill="#FFFFFF" stroke="#0369A1" strokeWidth="2.4" />
              <text x="156" y="100" textAnchor="middle" fontSize="10" fontWeight="900" fill="#0369A1">
                {revealed ? '眼' : '?'}
              </text>
              {/* Annotation box */}
              <rect x="234" y="54" width="106" height="82" rx="12" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="1.8" />
              <text x="287" y="78" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0369A1">北半球颱風</text>
              <text x="287" y="100" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1D4ED8">
                {revealed ? '逆時針旋入' : '旋轉方向 = ?'}
              </text>
              <text x="287" y="122" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#B91C1C">
                {revealed ? '眼牆風雨最強' : '中心平靜 = ?'}
              </text>
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#0369A1" />
        </svg>
      );
    }

    case 'earth-geology': {
      const bgId = `${uid}-eg-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`地質與地形作用圖解：${spec.caption ?? spec.mode}`}
          data-science-visual={spec.kind}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#FFFBEB" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#FCD34D" strokeWidth="2" />

          {spec.mode === 'river-course' && (
            <g>
              {/* Mountain upstream -> midstream -> flat downstream delta */}
              <polygon points="24,154 78,42 138,154" fill="#A7F3D0" stroke="#4A3426" strokeWidth="2" />
              <path d="M 86 58 Q 146 116 210 128 Q 268 136 332 142 L 332 158 L 24 158 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="1.8" />
              <path d="M 84 62 Q 146 118 216 132 Q 272 142 330 144" fill="none" stroke="#0284C7" strokeWidth="8" strokeLinecap="round" />
              {/* Stones getting smaller */}
              <polygon points="104,96 114,90 118,100 106,104" fill="#78716C" />
              <ellipse cx="188" cy="134" rx="7" ry="4.5" fill="#A8A29E" />
              <ellipse cx="204" cy="136" rx="6" ry="4" fill="#A8A29E" />
              <circle cx="278" cy="145" r="2.5" fill="#D97706" />
              <circle cx="290" cy="147" r="2.5" fill="#D97706" />
              <circle cx="302" cy="145" r="2.5" fill="#D97706" />
              <text x="80" y="34" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#065F46">
                {revealed ? '上游：侵蝕強' : '上游（陡）'}
              </text>
              <text x="192" y="106" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#92400E">
                {revealed ? '中游：搬運卵石' : '中游（緩）'}
              </text>
              <text x="290" y="122" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">
                {revealed ? '下游：堆積沙洲' : '下游（平）'}
              </text>
            </g>
          )}

          {spec.mode === 'rock-acid-test' && (
            <g>
              {/* Granite mineral crystals (left) */}
              <rect x="34" y="38" width="132" height="122" rx="14" fill="#FFFFFF" stroke="#D97706" strokeWidth="2" />
              <path d="M 64 114 Q 68 78 100 76 Q 134 78 136 116 Q 100 128 64 114 Z" fill="#E7E5E4" stroke="#4A3426" strokeWidth="2" />
              <circle cx="88" cy="94" r="4" fill="#4A3426" />
              <circle cx="106" cy="100" r="4.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1" />
              <circle cx="116" cy="92" r="3.5" fill="#94A3B8" />
              <text x="100" y="60" textAnchor="middle" fontSize="11" fontWeight="900" fill="#92400E">花岡岩（礦物顆粒）</text>
              <text x="100" y="148" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#5C4033">
                {revealed ? '石英・長石・黑雲母' : '滴稀酸：無氣泡'}
              </text>
              {/* Limestone + acid bubbles (right) */}
              <rect x="194" y="38" width="132" height="122" rx="14" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
              <path d="M 224 118 Q 230 88 260 88 Q 292 90 296 118 Q 260 128 224 118 Z" fill="#CBD5E1" stroke="#4A3426" strokeWidth="2" />
              <path d="M 260 58 L 260 82" stroke="#0284C7" strokeWidth="3" strokeDasharray="4 3" />
              <circle cx="250" cy="84" r="4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.6" />
              <circle cx="268" cy="80" r="5" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.6" />
              <circle cx="258" cy="74" r="3.2" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.6" />
              <text x="260" y="54" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0369A1">滴稀酸冒泡反應</text>
              <text x="260" y="148" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0369A1">
                {revealed ? '石灰岩 → CO₂ 氣泡' : '冒氣泡岩石 = ?'}
              </text>
            </g>
          )}

          {spec.mode === 'plate-quake' && (
            <g>
              {/* Two colliding tectonic plates */}
              <rect x="30" y="96" width="142" height="44" rx="6" fill="#FDBA74" stroke="#4A3426" strokeWidth="2" />
              <rect x="188" y="84" width="142" height="44" rx="6" fill="#FCA5A5" stroke="#4A3426" strokeWidth="2" />
              <path d="M 176 74 L 184 96 L 174 118 L 184 146" fill="none" stroke="#DC2626" strokeWidth="3.2" />
              {/* Push arrows */}
              <path d="M 78 118 L 132 118" stroke="#9A3412" strokeWidth="4" strokeLinecap="round" />
              <polygon points="138,118 128,112 128,124" fill="#9A3412" />
              <path d="M 282 106 L 228 106" stroke="#991B1B" strokeWidth="4" strokeLinecap="round" />
              <polygon points="222,106 232,100 232,112" fill="#991B1B" />
              {/* Seismic waves */}
              <circle cx="180" cy="84" r="14" fill="none" stroke="#DC2626" strokeWidth="1.8" strokeDasharray="3 3" />
              <circle cx="180" cy="84" r="26" fill="none" stroke="#EF4444" strokeWidth="1.4" strokeDasharray="3 3" />
              <text x="180" y="42" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#B91C1C">
                板塊擠壓・能量釋放引發地震
              </text>
              <text x="180" y="164" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#92400E">
                {revealed ? '保命三步驟：趴下・掩護・穩住' : '地震發生時應怎麼做？'}
              </text>
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#92400E" />
        </svg>
      );
    }

    case 'electromagnet-lab': {
      const bgId = `${uid}-em-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`電磁鐵實驗圖解：${spec.caption ?? spec.mode}`}
          data-science-visual={spec.kind}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#EEF2FF" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#C4B5FD" strokeWidth="2" />

          {spec.mode === 'wire-compass' && (
            <g>
              {/* Compass positioned underneath the straight copper wire */}
              <circle cx="196" cy="92" r="32" fill="#FFFFFF" stroke="#4A3426" strokeWidth="2.2" />
              <text x="196" y="72" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#5C4033">N</text>
              {/* Deflected needle (straight N before reveal, deflected after reveal) */}
              <g transform={revealed ? 'translate(196,92) rotate(36)' : 'translate(196,92) rotate(0)'}>
                <polygon points="0,-20 5,0 -5,0" fill="#EF4444" />
                <polygon points="0,20 5,0 -5,0" fill="#2563EB" />
              </g>
              {/* Battery + straight wire passing visibly over the compass */}
              <rect x="38" y="76" width="54" height="36" rx="8" fill="#10B981" stroke="#4A3426" strokeWidth="2" />
              <text x="65" y="99" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">+ 電池 −</text>
              <path d="M 92 84 L 296 84 L 296 142 L 65 142 L 65 112" fill="none" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
              <text x="196" y="162" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#5B21B6">
                {revealed ? '通電產生磁場 → 指針偏轉！' : '通電後指北針會怎麼變化？'}
              </text>
            </g>
          )}

          {spec.mode === 'coil-nail' && (
            <g>
              {/* Battery */}
              <rect x="32" y="74" width="52" height="36" rx="8" fill="#10B981" stroke="#4A3426" strokeWidth="2" />
              <text x="58" y="96" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">電池</text>
              {/* Iron nail + dense copper coil */}
              <rect x="118" y="82" width="152" height="20" rx="6" fill="#CBD5E1" stroke="#4A3426" strokeWidth="2" />
              <rect x="112" y="74" width="10" height="36" rx="3" fill="#94A3B8" stroke="#4A3426" strokeWidth="1.8" />
              {[136, 152, 168, 184, 200, 216, 232, 248].map((cx) => (
                <ellipse key={cx} cx={cx} cy="92" rx="6" ry="16" fill="none" stroke="#D97706" strokeWidth="3.2" />
              ))}
              <path d="M 84 82 L 136 76 M 84 102 L 136 108" fill="none" stroke="#D97706" strokeWidth="2.8" />
              {/* Paperclips attracted at right tip */}
              <g stroke="#2563EB" strokeWidth="2.4" fill="none">
                <rect x="278" y="86" width="16" height="7" rx="3.5" />
                <rect x="290" y="96" width="16" height="7" rx="3.5" />
                <rect x="276" y="106" width="16" height="7" rx="3.5" />
              </g>
              <text x="194" y="48" textAnchor="middle" fontSize="11" fontWeight="900" fill="#5B21B6">
                通電線圈 ＋ 軟鐵棒 ＝ 電磁鐵
              </text>
              <text x="194" y="156" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1D4ED8">
                {revealed ? '加電池・多繞圈・插鐵棒 → 磁力更強' : '如何讓吸起的迴紋針更多？'}
              </text>
            </g>
          )}

          {spec.mode === 'reverse-poles' && (
            <g>
              {/* Reversible coil showing polarity flip */}
              <rect x="96" y="64" width="168" height="32" rx="10" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.2" />
              {[124, 148, 172, 196, 220, 244].map((cx) => (
                <line key={cx} x1={cx} y1="64" x2={cx - 8} y2="96" stroke="#D97706" strokeWidth="3" />
              ))}
              <rect x="64" y="66" width="32" height="28" rx="6" fill={revealed ? '#2563EB' : '#EF4444'} stroke="#4A3426" strokeWidth="1.8" />
              <rect x="264" y="66" width="32" height="28" rx="6" fill={revealed ? '#EF4444' : '#2563EB'} stroke="#4A3426" strokeWidth="1.8" />
              <text x="80" y="85" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">
                {revealed ? 'S' : 'N'}
              </text>
              <text x="280" y="85" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">
                {revealed ? 'N' : 'S'}
              </text>
              <rect x="122" y="118" width="116" height="30" rx="8" fill="#10B981" stroke="#4A3426" strokeWidth="2" />
              <text x="180" y="138" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#FFFFFF">
                {revealed ? '− 電池反接 +' : '+ 電池 −'}
              </text>
              <text x="180" y="44" textAnchor="middle" fontSize="11" fontWeight="900" fill="#5B21B6">
                {revealed ? '電流反轉 → N/S 極互換！' : '將電池正負極反接會發生什麼？'}
              </text>
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#5B21B6" />
        </svg>
      );
    }

    case 'simple-machine': {
      const bgId = `${uid}-sm-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`簡單機械圖解：${spec.caption ?? spec.mode}`}
          data-science-visual={spec.kind}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F0FDFA" />
              <stop offset="100%" stopColor="#EFF6FF" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#5EEAD4" strokeWidth="2" />

          {spec.mode === 'pulleys' && (
            <g>
              {/* Left: Fixed pulley */}
              <rect x="44" y="28" width="112" height="10" rx="4" fill="#5C4033" />
              <line x1="100" y1="38" x2="100" y2="58" stroke="#4A3426" strokeWidth="3" />
              <circle cx="100" cy="66" r="16" fill="#FDE68A" stroke="#4A3426" strokeWidth="2.4" />
              <circle cx="100" cy="66" r="4" fill="#4A3426" />
              <line x1="84" y1="66" x2="84" y2="118" stroke="#0284C7" strokeWidth="2.6" />
              <line x1="116" y1="66" x2="116" y2="128" stroke="#0284C7" strokeWidth="2.6" />
              <rect x="70" y="118" width="28" height="22" rx="4" fill="#F59E0B" stroke="#4A3426" strokeWidth="1.6" />
              <polygon points="116,138 110,126 122,126" fill="#0284C7" />
              <text x="100" y="162" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0F766E">
                {revealed ? '定滑輪：改變施力方向' : '左：固定軸滑輪'}
              </text>
              {/* Right: Movable pulley */}
              <rect x="204" y="28" width="112" height="10" rx="4" fill="#5C4033" />
              <line x1="244" y1="38" x2="244" y2="96" stroke="#059669" strokeWidth="2.6" />
              <line x1="276" y1="46" x2="276" y2="96" stroke="#059669" strokeWidth="2.6" />
              <polygon points="276,40 270,52 282,52" fill="#059669" />
              <circle cx="260" cy="96" r="16" fill="#A7F3D0" stroke="#4A3426" strokeWidth="2.4" />
              <circle cx="260" cy="96" r="4" fill="#4A3426" />
              <line x1="260" y1="112" x2="260" y2="122" stroke="#4A3426" strokeWidth="2.5" />
              <rect x="246" y="122" width="28" height="22" rx="4" fill="#F59E0B" stroke="#4A3426" strokeWidth="1.6" />
              <text x="260" y="162" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#047857">
                {revealed ? '動滑輪：省約一半力' : '右：隨重物移動滑輪'}
              </text>
            </g>
          )}

          {spec.mode === 'gears-inclined' && (
            <g>
              {/* Left: Meshing Gears */}
              <circle cx="88" cy="96" r="30" fill="#BFDBFE" stroke="#1D4ED8" strokeWidth="4" strokeDasharray="7 5" />
              <circle cx="88" cy="96" r="10" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="2" />
              <circle cx="140" cy="96" r="18" fill="#FDE68A" stroke="#D97706" strokeWidth="4" strokeDasharray="6 4" />
              <circle cx="140" cy="96" r="6" fill="#FFFFFF" stroke="#D97706" strokeWidth="2" />
              <text x="114" y="48" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1D4ED8">咬合齒輪</text>
              <text x="114" y="152" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1E40AF">
                {revealed ? '轉向相反・小輪轉較快' : '大輪順轉 → 小輪 = ?'}
              </text>
              {/* Right: Inclined Plane */}
              <polygon points="196,134 328,134 328,74" fill="#A7F3D0" stroke="#4A3426" strokeWidth="2.2" strokeLinejoin="round" />
              <rect x="248" y="88" width="26" height="18" rx="4" fill="#F59E0B" stroke="#4A3426" strokeWidth="1.8" transform="rotate(-24 261 97)" />
              <text x="262" y="48" textAnchor="middle" fontSize="11" fontWeight="900" fill="#065F46">斜面省力</text>
              <text x="262" y="152" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#047857">
                {revealed ? '坡越緩越省力（距離長）' : '坡度平緩有什麼效果？'}
              </text>
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#0F766E" />
        </svg>
      );
    }

    case 'wave2-science': {
      const bgId = `${uid}-w2s-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`自然科圖解：${spec.caption ?? spec.mode}`}
          data-science-visual={spec.kind}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F0F9FF" />
              <stop offset="100%" stopColor="#ECFDF5" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#7DD3FC" strokeWidth="2" />

          {spec.mode === 'aquatic-zones' && (
            <g>
              {/* Pond water cross-section */}
              <rect x="22" y="86" width="316" height="74" rx="10" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.8" />
              <rect x="22" y="142" width="316" height="18" rx="6" fill="#D6D3D1" stroke="#78716C" strokeWidth="1.4" />
              {/* 1. Emergent (挺水) */}
              <line x1="64" y1="144" x2="64" y2="48" stroke="#15803D" strokeWidth="3.2" />
              <ellipse cx="64" cy="48" rx="16" ry="8" fill="#22C55E" stroke="#15803D" strokeWidth="1.6" />
              <text x="64" y="34" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#166534">
                {revealed ? '挺水（荷花）' : 'A 根在泥・葉挺出'}
              </text>
              {/* 2. Floating-leaf (浮葉) */}
              <path d="M 142 144 Q 134 114 146 88" fill="none" stroke="#15803D" strokeWidth="2.4" />
              <ellipse cx="146" cy="86" rx="20" ry="6" fill="#4ADE80" stroke="#15803D" strokeWidth="1.6" />
              <text x="146" y="70" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0F766E">
                {revealed ? '浮葉（睡蓮）' : 'B 根在泥・葉浮面'}
              </text>
              {/* 3. Free-floating (漂浮) */}
              <ellipse cx="228" cy="82" rx="16" ry="7" fill="#86EFAC" stroke="#15803D" strokeWidth="1.6" />
              <path d="M 222 89 L 218 106 M 228 89 L 228 108 M 234 89 L 238 106" stroke="#5C4033" strokeWidth="1.6" />
              <text x="228" y="62" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#047857">
                {revealed ? '漂浮（布袋蓮）' : 'C 根懸水・葉柄氣囊'}
              </text>
              {/* 4. Submerged (沉水) */}
              <path d="M 300 144 Q 292 126 302 108 Q 310 124 300 144" fill="#10B981" stroke="#065F46" strokeWidth="1.6" />
              <text x="300" y="102" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#065F46">
                {revealed ? '沉水（水蘊草）' : 'D 全株在水下'}
              </text>
            </g>
          )}

          {spec.mode === 'plant-dispersal' && (
            <g>
              {[
                { x: 30, bg: '#FEF3C7', bd: '#F59E0B', icon: revealed ? '🌬️' : '🌱', t: revealed ? '風力（蒲公英）' : 'A 蒲公英絨毛', sub: revealed ? '隨風飄遠處' : '傳播方式 ？' },
                { x: 112, bg: '#DCFCE7', bd: '#22C55E', icon: revealed ? '🐦' : '🌿', t: revealed ? '動物（鬼針草）' : 'B 鬼針草倒鉤', sub: revealed ? '附毛或吃下' : '傳播方式 ？' },
                { x: 194, bg: '#DBEAFE', bd: '#3B82F6', icon: revealed ? '🌊' : '🥥', t: revealed ? '水力（椰子）' : 'C 椰子纖維殼', sub: revealed ? '隨溪海漂流' : '傳播方式 ？' },
                { x: 276, bg: '#FCE7F3', bd: '#EC4899', icon: revealed ? '💥' : '🫛', t: revealed ? '自力（鳳仙花）' : 'D 鳳仙花果莢', sub: revealed ? '成熟自動彈射' : '傳播方式 ？' },
              ].map((card) => (
                <g key={card.x}>
                  <rect x={card.x} y="34" width="74" height="124" rx="12" fill={card.bg} stroke={card.bd} strokeWidth="2" />
                  <text x={card.x + 37} y="74" textAnchor="middle" fontSize="24">{card.icon}</text>
                  <text x={card.x + 37} y="108" textAnchor="middle" fontSize="8.8" fontWeight="900" fill="#4A3426">{card.t}</text>
                  <text x={card.x + 37} y="130" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#57534E">{card.sub}</text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'vertebrate-tree' && (
            <g>
              <text x="180" y="34" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1E40AF">
                五大脊椎動物特徵比較
              </text>
              {[
                { x: 24, name: revealed ? '魚類' : 'A 類', feat1: revealed ? '鱗片＋鰓' : '體表 ？', feat2: revealed ? '水中卵生' : '繁殖 ？', bg: '#E0F2FE', bd: '#0284C7' },
                { x: 90, name: revealed ? '兩生類' : 'B 類', feat1: revealed ? '潮溼無鱗' : '體表 ？', feat2: revealed ? '幼鰓成肺' : '呼吸 ？', bg: '#DCFCE7', bd: '#16A34A' },
                { x: 156, name: revealed ? '爬蟲類' : 'C 類', feat1: revealed ? '乾鱗／骨板' : '體表 ？', feat2: revealed ? '肺呼吸卵生' : '繁殖 ？', bg: '#FEF3C7', bd: '#D97706' },
                { x: 222, name: revealed ? '鳥類' : 'D 類', feat1: revealed ? '羽毛＋恆溫' : '體表 ？', feat2: revealed ? '硬殼卵生' : '繁殖 ？', bg: '#FCE7F3', bd: '#DB2777' },
                { x: 288, name: revealed ? '哺乳類' : 'E 類', feat1: revealed ? '毛髮＋恆溫' : '體表 ？', feat2: revealed ? '胎生哺乳' : '繁殖 ？', bg: '#EDE9FE', bd: '#7C3AED' },
              ].map((c) => (
                <g key={c.x}>
                  <rect x={c.x} y="48" width="60" height="114" rx="10" fill={c.bg} stroke={c.bd} strokeWidth="1.8" />
                  <text x={c.x + 30} y="74" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4A3426">{c.name}</text>
                  <line x1={c.x + 8} y1="84" x2={c.x + 52} y2="84" stroke={c.bd} strokeWidth="1.2" />
                  <text x={c.x + 30} y="108" textAnchor="middle" fontSize="8.8" fontWeight="800" fill="#4A3426">{c.feat1}</text>
                  <text x={c.x + 30} y="132" textAnchor="middle" fontSize="8.8" fontWeight="800" fill="#57534E">{c.feat2}</text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'earth-tilt-seasons' && (
            <g>
              {/* Space background card */}
              <rect x="20" y="20" width="320" height="150" rx="14" fill="#1E293B" stroke="#475569" strokeWidth="1.6" />
              {/* Center Sun */}
              <circle cx="180" cy="95" r="22" fill="#FACC15" stroke="#F59E0B" strokeWidth="2.5" />
              <text x="180" y="99" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#78350F">太陽</text>
              {/* Orbit ellipse */}
              <ellipse cx="180" cy="95" rx="110" ry="44" fill="none" stroke="#64748B" strokeWidth="1.4" strokeDasharray="5 4" />
              {/* Left Earth (June: North tilted toward Sun) */}
              <circle cx="70" cy="95" r="15" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.6" />
              <line x1="62" y1="114" x2="78" y2="76" stroke="#FDE047" strokeWidth="2.2" />
              <text x="28" y="56" textAnchor="start" fontSize="9.2" fontWeight="900" fill="#FEF08A">
                {revealed ? '北半球夏季（直射）' : '位置甲：北極傾向太陽'}
              </text>
              {/* Right Earth (Dec: North tilted away from Sun) */}
              <circle cx="290" cy="95" r="15" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.6" />
              <line x1="282" y1="114" x2="298" y2="76" stroke="#FDE047" strokeWidth="2.2" />
              <text x="332" y="148" textAnchor="end" fontSize="9.2" fontWeight="900" fill="#BAE6FD">
                {revealed ? '北半球冬季（斜射）' : '位置乙：北極背離太陽'}
              </text>
              <text x="180" y="37" textAnchor="middle" fontSize="9.8" fontWeight="900" fill="#E2E8F0">
                {revealed ? '地軸恆傾斜 23.5° 繞太陽公轉' : '觀察地球公轉軌道與南北極指向'}
              </text>
            </g>
          )}

          {spec.mode === 'thermal-expansion' && (
            <g>
              {/* Left: Cold metal ball fits through ring */}
              <rect x="26" y="34" width="144" height="126" rx="12" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1.8" />
              <text x="98" y="54" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#1D4ED8">常溫／遇冷</text>
              <ellipse cx="98" cy="96" rx="26" ry="8" fill="none" stroke="#5C4033" strokeWidth="3.2" />
              <circle cx="98" cy="118" r="13" fill="#94A3B8" stroke="#4A3426" strokeWidth="1.8" />
              <text x="98" y="148" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1E40AF">
                {revealed ? '體積縮小 → 順利通過金屬環' : '常溫下可通過金屬環'}
              </text>
              {/* Right: Heated metal ball (neutral before reveal to prevent spoiling) */}
              <rect x="190" y="34" width="144" height="126" rx="12" fill="#FEF2F2" stroke="#EF4444" strokeWidth="1.8" />
              <text x="262" y="54" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B91C1C">
                {revealed ? '受熱膨脹' : '酒精燈加熱後'}
              </text>
              <ellipse cx="262" cy="110" rx="26" ry="8" fill="none" stroke="#5C4033" strokeWidth="3.2" />
              {revealed ? (
                <circle cx="262" cy="88" r="17" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
              ) : (
                <g>
                  <circle cx="262" cy="86" r="13" fill="#FCA5A5" stroke="#B91C1C" strokeWidth="1.8" strokeDasharray="3 2" />
                  <text x="262" y="90" textAnchor="middle" fontSize="12" fontWeight="900" fill="#991B1B">?</text>
                </g>
              )}
              <text x="262" y="148" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#991B1B">
                {revealed ? '受熱膨脹 → 卡住無法通過！' : '加熱後能不能通過環？'}
              </text>
            </g>
          )}

          {spec.mode === 'battery-series-parallel' && (
            <g>
              {/* Left: Batteries in Series */}
              <rect x="24" y="30" width="148" height="130" rx="12" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.8" />
              <text x="98" y="50" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B45309">電池串聯（＋接－）</text>
              <rect x="44" y="68" width="46" height="22" rx="4" fill="#FDE68A" stroke="#4A3426" strokeWidth="1.6" />
              <text x="67" y="83" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#4A3426">－ 1.5V ＋</text>
              <rect x="104" y="68" width="46" height="22" rx="4" fill="#FDE68A" stroke="#4A3426" strokeWidth="1.6" />
              <text x="127" y="83" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#4A3426">－ 1.5V ＋</text>
              <line x1="90" y1="79" x2="104" y2="79" stroke="#D97706" strokeWidth="2.5" />
              <circle
                cx="98"
                cy="118"
                r={revealed ? 12 : 10}
                fill={revealed ? '#FEF08A' : '#F5F5F4'}
                stroke={revealed ? '#CA8A04' : '#78716C'}
                strokeWidth={revealed ? 2.2 : 1.8}
              />
              {!revealed && (
                <text x="98" y="122" textAnchor="middle" fontSize="11" fontWeight="900" fill="#57534E">?</text>
              )}
              <text x="98" y="148" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#92400E">
                {revealed ? '電壓加倍 → 燈泡明顯更亮！' : '頭尾相連接法（亮度？）'}
              </text>
              {/* Right: Batteries in Parallel */}
              <rect x="188" y="30" width="148" height="130" rx="12" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.8" />
              <text x="262" y="50" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#065F46">電池並聯（＋接＋）</text>
              <rect x="234" y="62" width="56" height="18" rx="4" fill="#A7F3D0" stroke="#4A3426" strokeWidth="1.5" />
              <text x="262" y="74" textAnchor="middle" fontSize="9" fontWeight="900" fill="#4A3426">－ 1.5V ＋</text>
              <rect x="234" y="86" width="56" height="18" rx="4" fill="#A7F3D0" stroke="#4A3426" strokeWidth="1.5" />
              <text x="262" y="98" textAnchor="middle" fontSize="9" fontWeight="900" fill="#4A3426">－ 1.5V ＋</text>
              <line x1="224" y1="71" x2="224" y2="95" stroke="#059669" strokeWidth="2.2" />
              <line x1="300" y1="71" x2="300" y2="95" stroke="#059669" strokeWidth="2.2" />
              <circle
                cx="262"
                cy="122"
                r="10"
                fill={revealed ? '#FEF9C3' : '#F5F5F4'}
                stroke={revealed ? '#CA8A04' : '#78716C'}
                strokeWidth="1.8"
              />
              {!revealed && (
                <text x="262" y="126" textAnchor="middle" fontSize="11" fontWeight="900" fill="#57534E">?</text>
              )}
              <text x="262" y="148" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#047857">
                {revealed ? '亮度與單顆相同・但更持久' : '同極並排接法（亮度？）'}
              </text>
            </g>
          )}

          {spec.mode === 'three-rock-types' && (
            <g>
              <text x="180" y="34" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#4A3426">
                地球三大岩類觀察比較
              </text>
              {[
                { x: 26, title: revealed ? '火成岩' : 'A 岩類', desc1: revealed ? '岩漿冷卻結晶' : '結晶顆粒紋理', desc2: revealed ? '花岡岩・玄武岩' : '成因與代表 ？', bg: '#FEE2E2', bd: '#DC2626' },
                { x: 132, title: revealed ? '沉積岩' : 'B 岩類', desc1: revealed ? '泥沙層層壓實' : '平行層理外觀', desc2: revealed ? '常含化石・頁岩' : '成因與代表 ？', bg: '#FEF3C7', bd: '#D97706' },
                { x: 238, title: revealed ? '變質岩' : 'C 岩類', desc1: revealed ? '高溫高壓重組' : '波紋帶狀結構', desc2: revealed ? '大理岩・板岩' : '成因與代表 ？', bg: '#E0E7FF', bd: '#4F46E5' },
              ].map((r) => (
                <g key={r.x}>
                  <rect x={r.x} y="48" width="96" height="114" rx="12" fill={r.bg} stroke={r.bd} strokeWidth="2" />
                  <text x={r.x + 48} y="76" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#4A3426">{r.title}</text>
                  <line x1={r.x + 12} y1="88" x2={r.x + 84} y2="88" stroke={r.bd} strokeWidth="1.4" />
                  <text x={r.x + 48} y="114" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#4A3426">{r.desc1}</text>
                  <text x={r.x + 48} y="138" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#57534E">{r.desc2}</text>
                </g>
              ))}
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#0F766E" />
        </svg>
      );
    }

    case 'experiment-graph': {
      const badgeText = revealed && spec.answerLabel ? spec.answerLabel : spec.caption ?? '科學探究實驗圖';
      const xAxisLabel = spec.xLabel ?? '操縱條件';
      const yAxisLabel = spec.yLabel ?? '測量結果';
      return (
        <svg viewBox="0 0 360 206" className="w-full h-auto" role="img" aria-label={badgeText}>
          <rect x="6" y="6" width="348" height="194" rx="20" fill="#F8FAFC" stroke="#4A3426" strokeWidth="2.4" />

          {spec.mode === 'fair-test' && (
            <g>
              <rect x="24" y="24" width="144" height="132" rx="14" fill="#EFF6FF" stroke="#2563EB" strokeWidth="2" />
              <text x="96" y="45" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1D4ED8">
                {revealed ? '實驗組 A' : '組別 A'}
              </text>
              <rect x="42" y="58" width="108" height="24" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
              <text x="96" y="74" textAnchor="middle" fontSize="10" fontWeight="900" fill="#92400E">
                {revealed ? '改變 1 項條件' : '操作條件 ？'}
              </text>
              <rect x="42" y="92" width="108" height="22" rx="8" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.4" />
              <text x="96" y="107" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#4A3426">其餘條件完全相同</text>
              <rect x="42" y="122" width="108" height="22" rx="8" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.4" />
              <text x="96" y="137" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#047857">記錄觀察數據</text>

              <rect x="192" y="24" width="144" height="132" rx="14" fill="#FAF5FF" stroke="#7C3AED" strokeWidth="2" />
              <text x="264" y="45" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#6D28D9">
                {revealed ? '對照組 B' : '組別 B'}
              </text>
              <rect x="210" y="58" width="108" height="24" rx="8" fill="#EDE9FE" stroke="#8B5CF6" strokeWidth="1.6" />
              <text x="264" y="74" textAnchor="middle" fontSize="10" fontWeight="900" fill="#5B21B6">
                {revealed ? '維持原始基準' : '基準條件 ？'}
              </text>
              <rect x="210" y="92" width="108" height="22" rx="8" fill="#FFFFFF" stroke="#C4B5FD" strokeWidth="1.4" />
              <text x="264" y="107" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#4A3426">其餘條件完全相同</text>
              <rect x="210" y="122" width="108" height="22" rx="8" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.4" />
              <text x="264" y="137" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#047857">記錄觀察數據</text>
            </g>
          )}

          {spec.mode === 'line-trend' && (
            <g>
              <rect x="34" y="20" width="292" height="140" rx="12" fill="#FFFFFF" stroke="#E7E2D8" strokeWidth="1.6" />
              <text x="44" y="33" textAnchor="start" fontSize="9.5" fontWeight="900" fill="#4A3426">{yAxisLabel}</text>
              {[50, 74, 98, 122].map((gy) => (
                <line key={gy} x1="64" y1={gy} x2="310" y2={gy} stroke="#E7E2D8" strokeWidth="1" strokeDasharray="3 3" />
              ))}
              <line x1="64" y1="40" x2="64" y2="126" stroke="#4A3426" strokeWidth="2.2" />
              <line x1="64" y1="126" x2="310" y2="126" stroke="#4A3426" strokeWidth="2.2" />
              <polyline
                points="90,116 144,98 198,76 252,58 298,46"
                fill="none"
                stroke="#0D9488"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {[
                { cx: 90, cy: 116, lx: '1' },
                { cx: 144, cy: 98, lx: '2' },
                { cx: 198, cy: 76, lx: '3' },
                { cx: 252, cy: 58, lx: '4' },
                { cx: 298, cy: 46, lx: '5' },
              ].map((pt) => (
                <g key={pt.lx}>
                  <circle cx={pt.cx} cy={pt.cy} r="5" fill="#F59E0B" stroke="#4A3426" strokeWidth="1.8" />
                  <text x={pt.cx} y="139" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#57534E">{pt.lx}</text>
                </g>
              ))}
              <text x="187" y="154" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#4A3426">{xAxisLabel}</text>
            </g>
          )}

          {spec.mode === 'compare-groups' && (
            <g>
              <rect x="34" y="20" width="292" height="140" rx="12" fill="#FFFFFF" stroke="#E7E2D8" strokeWidth="1.6" />
              <text x="44" y="33" textAnchor="start" fontSize="9.5" fontWeight="900" fill="#4A3426">{yAxisLabel}</text>
              <line x1="64" y1="40" x2="64" y2="126" stroke="#4A3426" strokeWidth="2.2" />
              <line x1="64" y1="126" x2="310" y2="126" stroke="#4A3426" strokeWidth="2.2" />
              {[
                { x: 96, h: 36, fill: '#93C5FD', label: '甲組' },
                { x: 168, h: 60, fill: '#34D399', label: '乙組' },
                { x: 240, h: 80, fill: '#FBBF24', label: '丙組' },
              ].map((bar) => (
                <g key={bar.label}>
                  <rect
                    x={bar.x}
                    y={126 - bar.h}
                    width="40"
                    height={bar.h}
                    rx="6"
                    fill={bar.fill}
                    stroke="#4A3426"
                    strokeWidth="1.8"
                  />
                  <text x={bar.x + 20} y="140" textAnchor="middle" fontSize="10" fontWeight="900" fill="#4A3426">{bar.label}</text>
                </g>
              ))}
              <text x="187" y="154" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#57534E">{xAxisLabel}</text>
            </g>
          )}

          <CaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#0F766E" />
        </svg>
      );
    }
  }
};
