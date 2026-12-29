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
          <rect x="8" y="8" width="344" height="194" rx="18" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />

          {/* Main wire loop */}
          {isParallel ? (
            <g stroke="#334155" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {/* Outer branch */}
              <path d="M 62 124 L 62 42 L 298 42 L 298 148 L 62 148 L 62 124" />
              {/* Middle parallel branch */}
              <path d="M 118 42 L 118 96 L 246 96 L 246 42" />
            </g>
          ) : (
            <g stroke="#334155" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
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
            <rect x="0" y="0" width="52" height="50" rx="8" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
            <rect x="16" y="-7" width="20" height="7" rx="2" fill="#F59E0B" />
            <rect x="4" y="5" width="44" height="16" rx="4" fill="#F59E0B" />
            <text x="26" y="17" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E293B">
              + 電池
            </text>
            <text x="26" y="42" textAnchor="middle" fontSize="13" fontWeight="900" fill="#E2E8F0">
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
                  fill={isLit ? (isDimSeries ? '#FEF08A' : '#FDE047') : '#E2E8F0'}
                  stroke="#475569"
                  strokeWidth="2.2"
                />
                <path d="M -6 3 L -2 -5 L 2 3 L 6 -5" fill="none" stroke="#92400E" strokeWidth="2" />
                <text x="0" y="31" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#334155">
                  {revealed ? `燈泡${idx + 1}` : `燈泡${idx + 1} ?`}
                </text>
              </g>
            ))
          ) : isParallel ? (
            [
              { x: 182, y: 42, label: '燈泡1' },
              { x: 182, y: 96, label: '燈泡2' },
            ].map((b, idx) => (
              <g key={idx} transform={`translate(${b.x}, ${b.y})`}>
                {isLit && <circle cx="0" cy="0" r="28" fill={`url(#${glowId})`} />}
                <circle
                  cx="0"
                  cy="0"
                  r="16"
                  fill={isLit ? '#FDE047' : '#E2E8F0'}
                  stroke="#475569"
                  strokeWidth="2.2"
                />
                <path d="M -5 3 L -2 -4 L 2 3 L 5 -4" fill="none" stroke="#92400E" strokeWidth="2" />
                <text x="40" y="4" textAnchor="start" fontSize="10.5" fontWeight="800" fill="#334155">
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
              {/* Bottom ring */}
              <ellipse cx="180" cy="138" rx="42" ry="11" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
              <text x="180" y="142" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">
                {revealed ? '上：N極' : '上：？極'}
              </text>
              {/* Floating top ring */}
              <ellipse cx="180" cy="78" rx="42" ry="11" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2" />
              <text x="180" y="82" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">
                {revealed ? '下：N極' : '下：？極'}
              </text>
              {/* Air gap indicator safely inside right margin */}
              {revealed ? (
                <g>
                  <text x="236" y="102" textAnchor="start" fontSize="11" fontWeight="900" fill="#7C3AED">
                    同極相斥
                  </text>
                  <text x="236" y="118" textAnchor="start" fontSize="11" fontWeight="900" fill="#7C3AED">
                    → 懸浮起！
                  </text>
                </g>
              ) : (
                <text x="236" y="112" textAnchor="start" fontSize="11.5" fontWeight="900" fill="#475569">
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
              {/* Sun rays on right */}
              <circle cx="316" cy="96" r="24" fill="#FACC15" />
              <text x="316" y="100" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">太陽</text>
              {/* Earth in center */}
              <circle cx="154" cy="96" r="22" fill="#2563EB" stroke="#93C5FD" strokeWidth="2" />
              <path d="M 146 86 Q 156 80 162 94 Q 152 104 144 96 Z" fill="#22C55E" />
              <text x="154" y="132" textAnchor="middle" fontSize="11" fontWeight="800" fill="#E2E8F0">地球</text>
              {/* Moon orbit */}
              <circle cx="154" cy="96" r="62" fill="none" stroke="#64748B" strokeWidth="1.8" strokeDasharray="5 4" />
              {/* 4 positions */}
              <circle cx="216" cy="96" r="10" fill="#334155" stroke="#94A3B8" strokeWidth="1.5" />
              <circle cx="92" cy="96" r="10" fill="#FEF08A" stroke="#FDE047" strokeWidth="1.5" />
              <circle cx="154" cy="34" r="10" fill="#FEF08A" />
              <path d="M 154 24 A 10 10 0 0 0 154 44 Z" fill="#334155" />
              <circle cx="154" cy="158" r="10" fill="#FEF08A" />
              <path d="M 154 148 A 10 10 0 0 0 154 168 Z" fill="#334155" />
              {revealed && (
                <>
                  <text x="234" y="84" fontSize="10" fontWeight="800" fill="#CBD5E1">初一</text>
                  <text x="64" y="84" fontSize="10" fontWeight="800" fill="#FEF08A">十五滿月</text>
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
              {/* High tank */}
              <rect x="52" y="42" width="84" height="62" rx="6" fill="#FFFFFF" stroke="#0369A1" strokeWidth="2.5" />
              <rect x="55" y="64" width="78" height="37" rx="3" fill={`url(#${waterGrad})`} />
              <text x="94" y="34" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0369A1">高水位魚缸</text>
              {/* Low bucket */}
              <rect x="224" y="104" width="84" height="58" rx="6" fill="#FFFFFF" stroke="#0369A1" strokeWidth="2.5" />
              <rect x="227" y="138" width="78" height="21" rx="3" fill={`url(#${waterGrad})`} />
              <text x="266" y="96" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0369A1">低位置水桶</text>
              {/* Water-filled tube */}
              <path
                d="M 108 82 L 108 32 Q 180 18 252 60 L 252 132"
                fill="none"
                stroke="#0284C7"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M 108 82 L 108 32 Q 180 18 252 60 L 252 132"
                fill="none"
                stroke="#BAE6FD"
                strokeWidth="4"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />
              {revealed ? (
                <text x="180" y="132" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0369A1">
                  高處 → 低處流出！
                </text>
              ) : (
                <text x="180" y="132" textAnchor="middle" fontSize="12" fontWeight="900" fill="#475569">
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
              {/* Sun */}
              <circle cx="62" cy="48" r="20" fill="#FACC15" />
              {/* Cloud */}
              <g transform="translate(216, 48)">
                <circle cx="0" cy="0" r="16" fill="#CBD5E1" />
                <circle cx="18" cy="-4" r="18" fill="#E2E8F0" />
                <circle cx="38" cy="2" r="15" fill="#CBD5E1" />
                <rect x="-4" y="4" width="46" height="14" rx="7" fill="#CBD5E1" />
              </g>
              {/* Ocean */}
              <rect x="44" y="132" width="142" height="32" rx="8" fill={`url(#${waterGrad})`} />
              {/* Mountain */}
              <polygon points="186,164 252,92 316,164" fill="#22C55E" />
              {/* Arrows */}
              <path d="M 110 124 L 110 74" stroke="#EA580C" strokeWidth="3" strokeDasharray="4 3" />
              <polygon points="110,68 104,78 116,78" fill="#EA580C" />
              <text x="110" y="62" textAnchor="middle" fontSize="11" fontWeight="900" fill="#EA580C">
                {revealed ? '蒸發' : '?'}
              </text>
              {/* Rain */}
              <path d="M 226 72 L 222 88 M 242 72 L 238 88 M 258 72 L 254 88" stroke="#0284C7" strokeWidth="2.5" strokeLinecap="round" />
              <text x="278" y="82" fontSize="11" fontWeight="900" fill="#0284C7">
                {revealed ? '凝結降雨' : '?'}
              </text>
            </g>
          )}

          {(spec.mode === 'air-bubble' || spec.mode === 'air-compress') && (
            <g>
              {spec.mode === 'air-bubble' ? (
                <>
                  {/* Bubble wand & rainbow bubbles */}
                  <line x1="88" y1="154" x2="132" y2="96" stroke="#7C3AED" strokeWidth="5" strokeLinecap="round" />
                  <circle cx="144" cy="80" r="18" fill="none" stroke="#7C3AED" strokeWidth="4" />
                  <circle cx="204" cy="68" r="24" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="2.5" opacity="0.9" />
                  <circle cx="258" cy="96" r="18" fill="#FCE7F3" stroke="#F472B6" strokeWidth="2.5" opacity="0.9" />
                  <circle cx="236" cy="50" r="12" fill="#FEF9C3" stroke="#FACC15" strokeWidth="2" opacity="0.9" />
                  <text x="204" y="72" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0369A1">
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
      const hl = spec.highlight;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`植物構造與觀察圖：${spec.caption ?? hl}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={soilId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#92400E" />
              <stop offset="100%" stopColor="#78350F" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill="#F0FDF4" stroke="#BBF7D0" strokeWidth="2" />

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
                  <circle cx={item.x} cy={item.y} r="25" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2.2" />
                  <text x={item.x} y={item.y + 6} textAnchor="middle" fontSize="20">{item.icon}</text>
                  <text x={item.x} y={item.y + 44} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#166534">
                    {revealed ? item.label : '？'}
                  </text>
                </g>
              ))}
            </g>
          ) : (
            <g>
              {/* Soil */}
              <rect x="18" y="132" width="324" height="36" rx="10" fill={`url(#${soilId})`} />
              {/* Roots */}
              <path
                d="M 180 132 L 180 158 M 180 140 L 154 156 M 180 142 L 206 156 M 166 149 L 158 162"
                stroke={hl === 'root' ? '#FEF08A' : '#FDE68A'}
                strokeWidth={hl === 'root' ? 4 : 2.8}
                strokeLinecap="round"
              />
              {/* Stem */}
              <rect
                x="174"
                y="62"
                width="12"
                height="72"
                rx="4"
                fill={hl === 'stem' ? '#15803D' : '#22C55E'}
                stroke="#166534"
                strokeWidth={hl === 'stem' ? 2.5 : 1.5}
              />
              {/* Leaves */}
              <ellipse
                cx="148"
                cy="96"
                rx="26"
                ry="13"
                transform="rotate(-18 148 96)"
                fill={hl === 'leaf' || hl === 'photosynthesis' ? '#16A34A' : '#4ADE80'}
                stroke="#166534"
                strokeWidth="2"
              />
              <ellipse
                cx="212"
                cy="94"
                rx="26"
                ry="13"
                transform="rotate(18 212 94)"
                fill={hl === 'leaf' || hl === 'photosynthesis' ? '#16A34A' : '#4ADE80'}
                stroke="#166534"
                strokeWidth="2"
              />
              {/* Flower */}
              <g transform="translate(180, 48)">
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-14"
                    rx="7"
                    ry="11"
                    transform={`rotate(${deg})`}
                    fill={hl === 'flower' ? '#F43F5E' : '#FB7185'}
                  />
                ))}
                <circle cx="0" cy="0" r="8" fill="#FACC15" />
              </g>
              {/* Photosynthesis arrows */}
              {hl === 'photosynthesis' && (
                <g>
                  <circle cx="56" cy="46" r="18" fill="#FACC15" />
                  <path d="M 78 56 L 122 82" stroke="#EA580C" strokeWidth="3" strokeDasharray="4 3" />
                  <text x="56" y="78" textAnchor="middle" fontSize="11" fontWeight="900" fill="#B45309">陽光</text>
                  <text x="64" y="114" textAnchor="middle" fontSize="11" fontWeight="900" fill="#2563EB">二氧化碳 + 水</text>
                  <text x="292" y="88" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#15803D">
                    {revealed ? '→ 氧氣 + 養分' : '→ 產生 ?'}
                  </text>
                </g>
              )}
              {hl !== 'photosynthesis' && (
                <text x="276" y="74" textAnchor="middle" fontSize="12" fontWeight="900" fill="#166534">
                  {revealed
                    ? hl === 'root'
                      ? '根：吸水固定'
                      : hl === 'stem'
                        ? '莖：輸送水分'
                        : hl === 'leaf'
                          ? '葉：製造養分'
                          : hl === 'flower'
                            ? '花：結果繁殖'
                            : '種子：發芽成長'
                    : '這個部位的功能 = ?'}
                </text>
              )}
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg="#FFFFFF" fg="#166534" />
        </svg>
      );
    }

    case 'insect-cycle': {
      const cardGrad = `${uid}-ins-bg`;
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
                      fill={isHl ? '#FEF08A' : '#FFFFFF'}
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
                  {idx > 0 && <path d={`M ${st.x - 66} 90 L ${st.x - 38} 90`} stroke="#D97706" strokeWidth="3.5" />}
                  <circle cx={st.x} cy="90" r="30" fill="#FFFFFF" stroke="#D97706" strokeWidth="2.5" />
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
              {/* Stylized 3-part insect (head, thorax with 6 legs, abdomen) */}
              <circle cx="114" cy="96" r="18" fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" />
              <ellipse cx="164" cy="96" rx="26" ry="20" fill="#D97706" stroke="#78350F" strokeWidth="2.5" />
              <ellipse cx="234" cy="96" rx="38" ry="22" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
              {/* Antennae */}
              <path d="M 102 82 Q 86 64 78 68 M 106 80 Q 94 58 88 56" fill="none" stroke="#78350F" strokeWidth="2.5" />
              {/* 6 legs attached to thorax */}
              <path d="M 150 78 L 138 56 M 164 76 L 164 52 M 178 78 L 190 56" stroke="#78350F" strokeWidth="2.5" />
              <path d="M 150 114 L 138 138 M 164 116 L 164 142 M 178 114 L 190 138" stroke="#78350F" strokeWidth="2.5" />
              <text x="114" y="156" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">頭</text>
              <text x="164" y="156" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">
                {revealed ? '胸（6隻腳）' : '胸（?隻腳）'}
              </text>
              <text x="234" y="156" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">腹</text>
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
                  <rect x={a.x - 44} y="46" width="88" height="92" rx="14" fill="#FFFFFF" stroke="#10B981" strokeWidth="2" />
                  <text x={a.x} y="92" textAnchor="middle" fontSize="28">{a.icon}</text>
                  <text x={a.x} y="124" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#065F46">
                    {revealed ? a.label : '構造 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          <CaptionPill text={badgeText} y={188} bg="#FFFFFF" fg="#065F46" />
        </svg>
      );
    }

    case 'heat-fire': {
      const fireGrad = `${uid}-fire`;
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
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill="#FFF7ED" stroke="#FED7AA" strokeWidth="2" />

          {spec.mode === 'fire-triangle' && (
            <g>
              <polygon points="180,34 116,152 244,152" fill="#FEF3C7" stroke="#EA580C" strokeWidth="4" />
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
              {/* Glass jar inverted over candle */}
              {revealed && (
                <text x="180" y="30" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#DC2626">
                  氧氣不足 → 燭火熄滅
                </text>
              )}
              <rect x="134" y="42" width="92" height="114" rx="12" fill="#E0F2FE" fillOpacity="0.45" stroke="#0284C7" strokeWidth="3" />
              <rect x="170" y="106" width="20" height="46" rx="3" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
              {!revealed ? (
                <path d="M 180 78 Q 190 92 180 104 Q 170 92 180 78 Z" fill={`url(#${fireGrad})`} />
              ) : (
                <text x="180" y="92" textAnchor="middle" fontSize="13" fontWeight="900" fill="#64748B">
                  💨 熄滅
                </text>
              )}
              <line x1="90" y1="156" x2="270" y2="156" stroke="#78350F" strokeWidth="4" />
            </g>
          )}

          {spec.mode === 'rust-iron' && (
            <g>
              {/* Iron nail + water + oxygen (hidden until revealed) */}
              <rect x="74" y="78" width="108" height="22" rx="6" fill={revealed ? '#B45309' : '#94A3B8'} stroke="#475569" strokeWidth="2" />
              <text x="128" y="93" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">
                {revealed ? '生鏽鐵釘' : '鐵釘'}
              </text>
              <text x="216" y="76" fontSize="12" fontWeight="900" fill="#0284C7">
                {revealed ? '💧 水分' : '條件 1 = ?'}
              </text>
              <text x="216" y="106" fontSize="12" fontWeight="900" fill="#059669">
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
              {/* Flashlight / Sun on left, tree in center; shadow hidden until revealed */}
              <circle cx="64" cy="64" r="20" fill="#FACC15" />
              <line x1="86" y1="74" x2="174" y2="108" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="5 4" />
              <rect x="174" y="82" width="14" height="64" rx="4" fill="#16A34A" />
              <circle cx="181" cy="76" r="18" fill="#22C55E" />
              <line x1="36" y1="152" x2="324" y2="152" stroke="#94A3B8" strokeWidth="3" />
              {revealed ? (
                <>
                  <ellipse cx="246" cy="146" rx="56" ry="8" fill="#475569" />
                  <text x="252" y="132" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#334155">
                    影子在光的反方向
                  </text>
                </>
              ) : (
                <>
                  <text x="114" y="140" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#475569">
                    ← 左邊？
                  </text>
                  <text x="248" y="140" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#475569">
                    右邊？ →
                  </text>
                </>
              )}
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
                { x: 92, r: 5, fill: '#94A3B8', name: '水' },
                { x: 118, r: 7, fill: '#FDBA74', name: '金' },
                { x: 148, r: 8, fill: '#3B82F6', name: '地' },
                { x: 176, r: 6, fill: '#EF4444', name: '火' },
                { x: 214, r: 15, fill: '#D97706', name: '木' },
                { x: 254, r: 12, fill: '#FDE047', name: '土' },
                { x: 288, r: 8, fill: '#38BDF8', name: '天' },
                { x: 316, r: 8, fill: '#2563EB', name: '海' },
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
                { x: 84, liquid: '#FEF08A', stripTop: '#3B82F6', stripBot: '#EF4444', item: '檸檬汁', res: '酸性：藍→紅', fg: '#B91C1C' },
                { x: 180, liquid: '#E0F2FE', stripTop: '#60A5FA', stripBot: '#60A5FA', item: '食鹽水', res: '中性：不變色', fg: '#0369A1' },
                { x: 276, liquid: '#D1FAE5', stripTop: '#EF4444', stripBot: '#2563EB', item: '小蘇打水', res: '鹼性：紅→藍', fg: '#1D4ED8' },
              ].map((t, idx) => (
                <g key={idx}>
                  <rect x={t.x - 24} y="56" width="48" height="86" rx="16" fill="#FFFFFF" stroke="#64748B" strokeWidth="2.2" />
                  <rect x={t.x - 20} y="92" width="40" height="46" rx="12" fill={t.liquid} />
                  <rect x={t.x - 5} y="34" width="10" height="36" rx="2" fill={t.stripTop} stroke="#334155" strokeWidth="1" />
                  <rect x={t.x - 5} y="70" width="10" height="34" rx="2" fill={revealed ? t.stripBot : '#CBD5E1'} stroke="#334155" strokeWidth="1" />
                  <text x={t.x} y="156" textAnchor="middle" fontSize="11" fontWeight="900" fill="#334155">{t.item}</text>
                  <text x={t.x} y="170" textAnchor="middle" fontSize="9.5" fontWeight="900" fill={revealed ? t.fg : '#64748B'}>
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
              {/* Glass of water with bent straw */}
              <rect x="132" y="48" width="116" height="106" rx="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
              <rect x="135" y="96" width="110" height="55" rx="7" fill="#BAE6FD" fillOpacity="0.7" />
              <line x1="160" y1="30" x2="192" y2="96" stroke="#EF4444" strokeWidth="6" strokeLinecap="round" />
              <line x1="204" y1="98" x2="222" y2="144" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
              <text x="284" y="80" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#475569">空氣</text>
              <text x="284" y="128" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">水中</text>
              {revealed ? (
                <text x="72" y="106" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#B91C1C">
                  光的折射
                </text>
              ) : (
                <g>
                  <text x="72" y="98" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B91C1C">
                    吸管看起來折斷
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
  }
};
