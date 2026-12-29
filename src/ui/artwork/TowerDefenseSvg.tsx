import React from 'react';
import { getCritterFriendshipBattleBonus } from '../../core/critterCare';
import { getCollectibleById } from '../../core/packs';
import {
  getTowerTrait,
  type TowerSlotState,
  type TowerWaveDefinition,
} from '../../core/towerDefenseEngine';
import type { CritterFriendshipRecord } from '../../core/types';
import { CollectibleArt } from './CollectibleArt';

interface TowerDefenseSvgProps {
  slots: readonly TowerSlotState[];
  shinyVault?: Record<string, boolean>;
  critterFriendship?: Record<string, CritterFriendshipRecord>;
  currentWave: TowerWaveDefinition;
  selectedSlotIndex: number | null;
  volleyActive: boolean;
  onSelectSlot: (slotIndex: number) => void;
}

const PAD_COORDS: { x: number; y: number }[] = [
  { x: 118, y: 56 },
  { x: 242, y: 172 },
  { x: 322, y: 56 },
  { x: 404, y: 172 },
  { x: 488, y: 56 },
  { x: 536, y: 172 },
];

const MONSTER_POSITIONS = [
  { x: 86, y: 122 },
  { x: 164, y: 116 },
  { x: 274, y: 112 },
  { x: 368, y: 114 },
  { x: 452, y: 112 },
];

/**
 * Original copyright-safe SVG meadow tower defense battlefield:
 * Winding sunlit road, 6 interactive critter tower pads rendering REAL owned CollectibleArt critters,
 * 5 cute monster waves, castle goal, and golden Shiny / trait projectile beams during volley bursts.
 */
export const TowerDefenseSvg: React.FC<TowerDefenseSvgProps> = ({
  slots,
  shinyVault = {},
  critterFriendship,
  currentWave,
  selectedSlotIndex,
  volleyActive,
  onSelectSlot,
}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const grassGradId = `${uid}-td-grass`;
  const activeMonsters = MONSTER_POSITIONS.slice(0, currentWave.monsterCount);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-2 border-[#1C1917] bg-[#ECFDF5]">
      <svg
        viewBox="0 0 640 226"
        className="w-full h-auto block"
        role="img"
        aria-label={`Critter Tower Defense meadow battlefield for wave ${currentWave.waveNumber}`}
      >
        {/* Sunlit Meadow Backdrop */}
        <defs>
          <linearGradient id={grassGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D1FAE5" />
            <stop offset="100%" stopColor="#A7F3D0" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="640" height="226" fill={`url(#${grassGradId})`} />

        {/* Decorative Meadow Hills & Flowers */}
        <circle cx="52" cy="36" r="22" fill="#6EE7B7" opacity="0.5" />
        <circle cx="595" cy="34" r="26" fill="#6EE7B7" opacity="0.45" />
        <circle cx="195" cy="34" r="4" fill="#FDE047" />
        <circle cx="445" cy="32" r="4" fill="#F472B6" />
        <circle cx="96" cy="198" r="4" fill="#FB923C" />
        <circle cx="332" cy="202" r="4" fill="#60A5FA" />

        {/* Winding Cobblestone Path */}
        <path
          d="M 28 124 C 110 124, 130 112, 200 112 C 270 112, 290 122, 360 114 C 430 106, 470 116, 578 112"
          fill="none"
          stroke="#D6C7B2"
          strokeWidth="38"
          strokeLinecap="round"
        />
        <path
          d="M 28 124 C 110 124, 130 112, 200 112 C 270 112, 290 122, 360 114 C 430 106, 470 116, 578 112"
          fill="none"
          stroke="#F5EFE6"
          strokeWidth="30"
          strokeLinecap="round"
        />
        <path
          d="M 28 124 C 110 124, 130 112, 200 112 C 270 112, 290 122, 360 114 C 430 106, 470 116, 578 112"
          fill="none"
          stroke="#D6C7B2"
          strokeWidth="2"
          strokeDasharray="8 10"
        />

        {/* Left Monster Portal */}
        <g transform="translate(30, 122)">
          <ellipse cx="0" cy="0" rx="18" ry="28" fill="#4C1D95" stroke="#4A3426" strokeWidth="2.5" />
          <ellipse cx="0" cy="0" rx="10" ry="18" fill="#A855F7" opacity="0.85" />
          <circle cx="0" cy="0" r="4" fill="#FEF08A" />
        </g>

        {/* Right QuestVault Castle */}
        <g transform="translate(572, 68)">
          <rect x="6" y="22" width="48" height="58" rx="6" fill="#FFFDF8" stroke="#4A3426" strokeWidth="2.5" />
          <rect x="2" y="12" width="16" height="16" rx="2" fill="#FEF3C7" stroke="#4A3426" strokeWidth="2" />
          <rect x="22" y="12" width="16" height="16" rx="2" fill="#FEF3C7" stroke="#4A3426" strokeWidth="2" />
          <rect x="42" y="12" width="16" height="16" rx="2" fill="#FEF3C7" stroke="#4A3426" strokeWidth="2" />
          <path d="M 20 80 L 20 56 A 10 10 0 0 1 40 56 L 40 80 Z" fill="#92400E" stroke="#4A3426" strokeWidth="2" />
          <polygon points="30,0 44,12 16,12" fill="#EF4444" stroke="#4A3426" strokeWidth="2" />
        </g>

        {/* Cute Vector Monsters Marching Along Path (outer positioning <g>, inner CSS animation <g>) */}
        {activeMonsters.map((pos, idx) => (
          <g key={`m-${idx}`} transform={`translate(${pos.x}, ${pos.y})`}>
            <ellipse cx="0" cy="14" rx="13" ry="4" fill="#065F46" opacity="0.22" />
            <g
              className={volleyActive ? 'qv-critter-party' : 'qv-critter-idle'}
              style={{ animationDelay: `${idx * 0.25}s` }}
            >
              {currentWave.monsterKind === 'slime' ? (
                <path
                  d="M -14 10 C -14 -10, 14 -10, 14 10 Z"
                  fill={currentWave.accentHex}
                  stroke="#4A3426"
                  strokeWidth="2"
                />
              ) : currentWave.monsterKind === 'cloud-boo' ? (
                <path
                  d="M -13 10 L -13 -4 A 13 13 0 0 1 13 -4 L 13 10 L 7 6 L 0 10 L -7 6 Z"
                  fill="#EEF2FF"
                  stroke="#4A3426"
                  strokeWidth="2"
                />
              ) : currentWave.monsterKind === 'cookie-bot' ? (
                <rect
                  x="-13"
                  y="-11"
                  width="26"
                  height="22"
                  rx="6"
                  fill="#FDBA74"
                  stroke="#4A3426"
                  strokeWidth="2"
                />
              ) : currentWave.monsterKind === 'star-bat' ? (
                <g>
                  <path d="M -20 -4 L -10 2 L -12 -10 Z M 20 -4 L 10 2 L 12 -10 Z" fill="#A855F7" stroke="#4A3426" strokeWidth="1.5" />
                  <circle cx="0" cy="0" r="12" fill="#7C3AED" stroke="#4A3426" strokeWidth="2" />
                </g>
              ) : (
                <g>
                  <path
                    d="M -15 11 C -15 -11, 15 -11, 15 11 Z"
                    fill="#F472B6"
                    stroke="#4A3426"
                    strokeWidth="2"
                  />
                  <polygon points="-8,-7 -4,-15 0,-9 4,-15 8,-7" fill="#FACC15" stroke="#4A3426" strokeWidth="1.5" />
                </g>
              )}
              {/* Cute Eyes */}
              <circle cx="-4.5" cy="0" r="2.2" fill="#4A3426" />
              <circle cx="4.5" cy="0" r="2.2" fill="#4A3426" />
              <circle cx="-5.2" cy="-0.8" r="0.8" fill="#FFFFFF" />
              <circle cx="3.8" cy="-0.8" r="0.8" fill="#FFFFFF" />
            </g>
          </g>
        ))}

        {/* Projectile Beams & Mid-Flight Energy Orbs During Wave Volley */}
        {volleyActive &&
          slots.map((slot, idx) => {
            if (!slot.collectibleId) return null;
            const pad = PAD_COORDS[idx];
            const target = activeMonsters[idx % activeMonsters.length] ?? activeMonsters[0];
            if (!pad || !target) return null;
            const isShiny = Boolean(shinyVault[slot.collectibleId]);
            const trait = getTowerTrait(slot.collectibleId);
            const beamColor = isShiny
              ? '#F59E0B'
              : trait.id === 'splash'
                ? '#EC4899'
                : trait.id === 'slow'
                  ? '#10B981'
                  : '#3B82F6';
            const midX = Math.round((pad.x + target.x) / 2);
            const midY = Math.round((pad.y + target.y) / 2);
            return (
              <g key={`beam-${idx}`}>
                <line
                  x1={pad.x}
                  y1={pad.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={beamColor}
                  strokeWidth={isShiny ? 4.5 : 3.2}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                />
                <g transform={`translate(${midX}, ${midY})`}>
                  <g className="qv-room-twinkle">
                    <circle cx="0" cy="0" r={isShiny ? 6.5 : 5} fill="#FFFDF8" stroke={beamColor} strokeWidth="2.2" />
                  </g>
                </g>
                <g transform={`translate(${target.x}, ${target.y})`}>
                  <g className="qv-room-glow">
                    <circle cx="0" cy="0" r={isShiny ? 11 : 8.5} fill={isShiny ? '#FDE047' : beamColor} opacity="0.8" />
                  </g>
                </g>
              </g>
            );
          })}

        {/* Pad Ground Shadows (actual critters + buttons sit cleanly in overlay below!) */}
        {slots.map((slot, idx) => {
          const pad = PAD_COORDS[idx];
          if (!pad) return null;
          const isShiny = Boolean(slot.collectibleId && shinyVault[slot.collectibleId]);
          const isSelected = selectedSlotIndex === idx;
          return (
            <g key={`pad-bg-${idx}`} transform={`translate(${pad.x}, ${pad.y})`}>
              {isShiny && (
                <circle
                  cx="0"
                  cy="0"
                  r="31"
                  fill="#FEF08A"
                  opacity="0.55"
                  stroke="#F59E0B"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              )}
              <circle
                cx="0"
                cy="0"
                r="24"
                fill={slot.collectibleId ? '#FFFFFF' : 'rgba(255,255,255,0.88)'}
                stroke={isSelected ? '#2563EB' : '#4A3426'}
                strokeWidth={isSelected ? 4 : 2.2}
              />
            </g>
          );
        })}
      </svg>

      {/* Accessible Real-Critter Tower Pad Overlay (zero foreignObject Safari issues!) */}
      {slots.map((slot, idx) => {
        const pad = PAD_COORDS[idx];
        if (!pad) return null;
        const critter = slot.collectibleId ? getCollectibleById(slot.collectibleId) : undefined;
        const isShiny = Boolean(slot.collectibleId && shinyVault[slot.collectibleId]);
        const isSelected = selectedSlotIndex === idx;
        const trait = critter ? getTowerTrait(critter.id) : null;
        const friendBonus = critter
          ? getCritterFriendshipBattleBonus(critter.id, critterFriendship)
          : null;

        return (
          <button
            key={`pad-btn-${idx}`}
            type="button"
            onClick={() => onSelectSlot(idx)}
            aria-label={
              critter
                ? `Tower Pad ${idx + 1}: ${critter.name} Lv.${slot.level}`
                : `Empty Tower Pad ${idx + 1}`
            }
            style={{
              left: `${(pad.x / 640) * 100}%`,
              top: `${(pad.y / 226) * 100}%`,
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center rounded-full transition-transform focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
              isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
            }`}
          >
            {critter ? (
              <div className="relative flex flex-col items-center">
                <div
                  className={`rounded-full p-0.5 border-2 bg-white shadow-xs ${
                    isSelected
                      ? 'border-[#2563EB]'
                      : isShiny
                        ? 'border-[#F59E0B]'
                        : 'border-[#1C1917]'
                  }`}
                >
                  <CollectibleArt id={critter.id} size={36} shiny={isShiny} />
                </div>
                {trait && (
                  <span
                    className="pointer-events-none absolute -top-1.5 -right-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#1C1917] bg-white text-[9px] leading-none"
                    title={trait.enLabel}
                  >
                    {friendBonus && friendBonus.level >= 5 ? '👑' : trait.emoji}
                  </span>
                )}
                <span
                  className={`-mt-1.5 rounded-full px-1.5 py-[1px] text-[9px] font-extrabold leading-tight shadow-2xs tabular-nums ${
                    isShiny
                      ? 'bg-[#F59E0B] text-[#1C1917]'
                      : 'bg-[#1C1917] text-white'
                  }`}
                >
                  {isShiny ? `★L${slot.level}` : `Lv.${slot.level}`}
                </span>
              </div>
            ) : (
              <div
                className={`flex h-10 w-10 sm:h-11 sm:w-11 flex-col items-center justify-center rounded-full border-2 text-[10px] font-extrabold leading-none ${
                  isSelected
                    ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'border-dashed border-[#64748B] bg-white/90 text-[#64748B]'
                }`}
              >
                <span className="text-sm font-black">+</span>
                <span className="text-[8px]">P{idx + 1}</span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
};
