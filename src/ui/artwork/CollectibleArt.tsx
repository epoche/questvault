import React from 'react';
import { getCollectibleById, getPackById } from '../../core/packs';
import { PHASE2D_ENVELOPE_THEMES } from '../../core/packsPhase2D';
import { PHASE6_ENVELOPE_THEMES } from '../../core/packsPhase6';
import { PHASE8_ENVELOPE_THEMES } from '../../core/packsPhase8';
import { STORYBOOK_ENVELOPE_THEMES } from '../../core/packsStorybook';
import type { PackId } from '../../core/types';
import { renderExtraCollectible } from './extraCollectibles';
import {
  buildBottomSerratedPath,
  buildTopSerratedPath,
  FoilCrimpFlutes,
  getPackCoverUrl,
  getPackFoilTier,
  PACK_TIER_SPECS,
} from './packFoilDetails';
import { renderPhase1Collectible } from './phase1Collectibles';
import { renderPhase2Collectible } from './phase2Collectibles';
import { renderPhase2DCollectible } from './phase2DCollectibles';
import { renderPhase6Collectible } from './phase6Collectibles';
import { renderPhase8Collectible } from './phase8Collectibles';

interface CollectibleArtProps {
  id: string;
  size?: number;
  silhouette?: boolean;
  shiny?: boolean;
  /** 'card' (default) renders inside its pastel tile frame; 'figurine' renders as a die-cut acrylic standee on a wooden pedestal for dioramas. */
  variant?: 'card' | 'figurine';
  /** Harmonizes figurine lighting with Critter Room daylight or cozy night lamps. */
  ambientMood?: 'day' | 'night';
  className?: string;
}

function Eyes({
  y = 54,
  spread = 15,
  happy = false,
  eyeColor = '#1C1917',
}: {
  y?: number;
  spread?: number;
  happy?: boolean;
  eyeColor?: string;
}) {
  if (happy) {
    return (
      <g stroke={eyeColor} strokeWidth="4" strokeLinecap="round" fill="none">
        <path d={`M ${50 - spread - 5} ${y} Q ${50 - spread} ${y - 6} ${50 - spread + 5} ${y}`} />
        <path d={`M ${50 + spread - 5} ${y} Q ${50 + spread} ${y - 6} ${50 + spread + 5} ${y}`} />
      </g>
    );
  }
  return (
    <g>
      <circle cx={50 - spread} cy={y} r="5.2" fill={eyeColor} />
      <circle cx={50 - spread + 1.8} cy={y - 1.8} r="1.8" fill="#FFFFFF" />
      <circle cx={50 + spread} cy={y} r="5.2" fill={eyeColor} />
      <circle cx={50 + spread + 1.8} cy={y - 1.8} r="1.8" fill="#FFFFFF" />
    </g>
  );
}

function Cheeks({ y = 63, spread = 23, color = '#FDA4AF' }: { y?: number; spread?: number; color?: string }) {
  return (
    <g opacity="0.72">
      <ellipse cx={50 - spread} cy={y} rx="5.5" ry="3.2" fill={color} />
      <ellipse cx={50 + spread} cy={y} rx="5.5" ry="3.2" fill={color} />
    </g>
  );
}

function renderCharacter(id: string, uid = 'base'): React.ReactNode {
  switch (id) {
    // ────────── CRITTER PACK ──────────
    case 'critter-sprout-bunny':
      return (
        <g>
          {/* Ears */}
          <rect x="27" y="10" width="14" height="34" rx="7" fill="#FAF7F2" stroke="#4A3426" strokeWidth="3.2" />
          <rect x="31" y="15" width="6" height="22" rx="3" fill="#FBCFE8" />
          <rect x="59" y="10" width="14" height="34" rx="7" fill="#FAF7F2" stroke="#4A3426" strokeWidth="3.2" />
          <rect x="63" y="15" width="6" height="22" rx="3" fill="#FBCFE8" />
          {/* Square Blooket-style head */}
          <rect x="18" y="34" width="64" height="54" rx="18" fill="#FAF7F2" stroke="#4A3426" strokeWidth="3.4" />
          {/* Lucky clover leaf on head */}
          <circle cx="50" cy="31" r="5.5" fill="#65A30D" stroke="#4A3426" strokeWidth="2.4" />
          <circle cx="44" cy="35" r="5" fill="#84CC16" stroke="#4A3426" strokeWidth="2.4" />
          <circle cx="56" cy="35" r="5" fill="#84CC16" stroke="#4A3426" strokeWidth="2.4" />
          <Eyes y={58} />
          <Cheeks y={66} />
          <path d="M 46 64 Q 50 68 54 64" stroke="#4A3426" strokeWidth="3" strokeLinecap="round" fill="none" />
          <ellipse cx="50" cy="61" rx="3.2" ry="2.2" fill="#F472B6" />
        </g>
      );

    case 'critter-acorn-hedgehog':
      return (
        <g>
          {/* Spikes */}
          <path
            d="M 16 58 L 10 44 L 22 38 L 22 22 L 38 26 L 50 14 L 62 26 L 78 22 L 78 38 L 90 44 L 84 58 Z"
            fill="#92400E"
            stroke="#4A3426"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <rect x="20" y="36" width="60" height="50" rx="18" fill="#FDE68A" stroke="#4A3426" strokeWidth="3.4" />
          <circle cx="23" cy="40" r="6" fill="#F59E0B" stroke="#4A3426" strokeWidth="2.8" />
          <circle cx="77" cy="40" r="6" fill="#F59E0B" stroke="#4A3426" strokeWidth="2.8" />
          <Eyes y={57} />
          <Cheeks y={66} color="#FDBA74" />
          <circle cx="50" cy="63" r="4.2" fill="#1C1917" />
          <path d="M 45 71 Q 50 75 55 71" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'critter-otter-mage':
      return (
        <g>
          {/* Body/face */}
          <rect x="19" y="36" width="62" height="52" rx="18" fill="#B45309" stroke="#4A3426" strokeWidth="3.4" />
          <ellipse cx="50" cy="68" rx="22" ry="15" fill="#FDE68A" />
          {/* Wizard Hat */}
          <path d="M 22 40 L 50 9 L 78 40 Z" fill="#0F766E" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <ellipse cx="50" cy="40" rx="34" ry="7" fill="#14B8A6" stroke="#4A3426" strokeWidth="3.2" />
          <polygon points="50,20 52.5,26 59,26 53.8,30 55.8,36 50,32.5 44.2,36 46.2,30 41,26 47.5,26" fill="#FDE047" />
          <Eyes y={58} />
          <ellipse cx="50" cy="64" rx="5" ry="3.5" fill="#1C1917" />
          <path d="M 44 71 Q 50 75 56 71" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'critter-red-panda':
      return (
        <g>
          <polygon points="20,42 24,18 42,32" fill="#EA580C" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="80,42 76,18 58,32" fill="#EA580C" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <rect x="18" y="30" width="64" height="56" rx="18" fill="#EA580C" stroke="#4A3426" strokeWidth="3.4" />
          {/* Cream eyebrows & muzzle */}
          <ellipse cx="35" cy="46" rx="6" ry="3.5" fill="#FFF7ED" />
          <ellipse cx="65" cy="46" rx="6" ry="3.5" fill="#FFF7ED" />
          <ellipse cx="50" cy="68" rx="18" ry="13" fill="#FFF7ED" />
          {/* Cozy scarf */}
          <rect x="22" y="76" width="56" height="12" rx="6" fill="#DC2626" stroke="#4A3426" strokeWidth="2.8" />
          <rect x="34" y="76" width="8" height="12" fill="#FDE047" />
          <rect x="58" y="76" width="8" height="12" fill="#FDE047" />
          <Eyes y={56} />
          <ellipse cx="50" cy="63" rx="4.5" ry="3.2" fill="#1C1917" />
        </g>
      );

    case 'critter-crystal-fox':
      return (
        <g>
          {/* Tall fox ears */}
          <polygon points="18,46 24,12 44,32" fill="#3B82F6" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="24,38 27,20 38,32" fill="#BAE6FD" />
          <polygon points="82,46 76,12 56,32" fill="#3B82F6" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="76,38 73,20 62,32" fill="#BAE6FD" />
          <rect x="18" y="32" width="64" height="54" rx="18" fill="#60A5FA" stroke="#4A3426" strokeWidth="3.4" />
          {/* White fox cheek sweep */}
          <path d="M 19 64 Q 34 56 50 72 Q 66 56 81 64 L 81 74 Q 81 85 64 85 L 36 85 Q 19 85 19 74 Z" fill="#EFF6FF" />
          {/* Forehead crystal */}
          <polygon points="50,37 56,45 50,53 44,45" fill="#E0F2FE" stroke="#1D4ED8" strokeWidth="2.4" />
          <Eyes y={58} />
          <polygon points="46,66 54,66 50,71" fill="#1C1917" />
        </g>
      );

    case 'critter-moon-owl':
      return (
        <g>
          {/* Ear tufts */}
          <polygon points="20,38 18,18 36,28" fill="#6D28D9" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="80,38 82,18 64,28" fill="#6D28D9" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <rect x="18" y="26" width="64" height="60" rx="20" fill="#7C3AED" stroke="#4A3426" strokeWidth="3.4" />
          {/* Facial disc */}
          <circle cx="37" cy="54" r="15" fill="#EDE9FE" stroke="#4A3426" strokeWidth="2.6" />
          <circle cx="63" cy="54" r="15" fill="#EDE9FE" stroke="#4A3426" strokeWidth="2.6" />
          {/* Crescent moon */}
          <path d="M 52 33 A 7 7 0 1 0 52 44 A 5 5 0 1 1 52 33 Z" fill="#FDE047" />
          <Eyes y={54} spread={13} />
          <polygon points="45,62 55,62 50,70" fill="#F59E0B" stroke="#4A3426" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      );

    case 'critter-sun-phoenix':
      return (
        <g>
          {/* Flame crest */}
          <path
            d="M 32 32 Q 34 14 44 22 Q 50 6 56 22 Q 66 14 68 32 Z"
            fill="#F59E0B"
            stroke="#4A3426"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Wings */}
          <path d="M 18 52 L 6 42 L 10 64 L 18 68 Z" fill="#EF4444" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 82 52 L 94 42 L 90 64 L 82 68 Z" fill="#EF4444" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <rect x="18" y="30" width="64" height="56" rx="18" fill="#FBBF24" stroke="#4A3426" strokeWidth="3.4" />
          <path d="M 24 68 Q 50 56 76 68 L 76 80 Q 76 85 64 85 L 36 85 Q 24 85 24 80 Z" fill="#FEF3C7" />
          <Eyes y={54} />
          <polygon points="44,61 56,61 50,70" fill="#EA580C" stroke="#4A3426" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="50" cy="40" r="4" fill="#FFFBEB" />
        </g>
      );

    case 'critter-chroma-dragon':
      return (
        <g>
          <defs>
            <linearGradient id={`${uid}-chromaDragonGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="35%" stopColor="#A78BFA" />
              <stop offset="70%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
          </defs>
          {/* Dragon horns */}
          <path d="M 28 32 L 18 12 L 38 26 Z" fill="#FDE047" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 72 32 L 82 12 L 62 26 Z" fill="#FDE047" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          {/* Little wings */}
          <path d="M 18 52 L 5 38 L 12 66 Z" fill="#38BDF8" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 82 52 L 95 38 L 88 66 Z" fill="#F472B6" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <rect x="18" y="28" width="64" height="58" rx="18" fill={`url(#${uid}-chromaDragonGrad)`} stroke="#4A3426" strokeWidth="3.4" />
          <ellipse cx="50" cy="72" rx="22" ry="11" fill="#FFFFFF" opacity="0.88" />
          <Eyes y={54} />
          <circle cx="44" cy="66" r="2.2" fill="#1C1917" />
          <circle cx="56" cy="66" r="2.2" fill="#1C1917" />
          <path d="M 42 74 Q 50 79 58 74" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <polygon points="50,35 53,41 59,41 54,45 56,51 50,47 44,51 46,45 41,41 47,41" fill="#FFFFFF" />
        </g>
      );

    // ────────── SWEET PACK ──────────
    case 'sweet-honey-toast':
      return (
        <g>
          <path
            d="M 20 38 C 14 22 32 16 50 18 C 68 16 86 22 80 38 L 80 80 C 80 85 75 88 68 88 L 32 88 C 25 88 20 85 20 80 Z"
            fill="#B45309"
            stroke="#4A3426"
            strokeWidth="3.4"
          />
          <path
            d="M 26 40 C 22 28 36 24 50 25 C 64 24 78 28 74 40 L 74 78 C 74 81 71 82 66 82 L 34 82 C 29 82 26 81 26 78 Z"
            fill="#FEF3C7"
          />
          {/* Melted butter pat */}
          <rect x="40" y="31" width="20" height="14" rx="4" fill="#FACC15" stroke="#4A3426" strokeWidth="2.6" transform="rotate(-6 50 38)" />
          <Eyes y={59} happy />
          <Cheeks y={67} />
          <path d="M 45 66 Q 50 71 55 66" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'sweet-matcha-mochi':
      return (
        <g>
          <rect x="16" y="34" width="68" height="52" rx="24" fill="#86EFAC" stroke="#4A3426" strokeWidth="3.4" />
          {/* Matcha leaf */}
          <path d="M 50 34 Q 58 18 70 24 Q 62 36 50 34 Z" fill="#16A34A" stroke="#4A3426" strokeWidth="2.6" />
          <Eyes y={58} />
          <Cheeks y={66} />
          <path d="M 46 65 Q 50 69 54 65" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'sweet-boba-bear':
      return (
        <g>
          {/* Wide boba straw */}
          <rect x="44" y="8" width="12" height="24" rx="3" fill="#EC4899" stroke="#4A3426" strokeWidth="3" />
          {/* Bear ears on lid */}
          <circle cx="28" cy="30" r="8" fill="#D97706" stroke="#4A3426" strokeWidth="3" />
          <circle cx="72" cy="30" r="8" fill="#D97706" stroke="#4A3426" strokeWidth="3" />
          {/* Cup body */}
          <path d="M 22 32 L 78 32 L 72 86 C 72 88 68 89 50 89 C 32 89 28 88 28 86 Z" fill="#FDE68A" stroke="#4A3426" strokeWidth="3.4" strokeLinejoin="round" />
          {/* Lid rim */}
          <rect x="18" y="28" width="64" height="9" rx="4.5" fill="#FFFFFF" stroke="#4A3426" strokeWidth="3" />
          {/* Tapioca pearls */}
          <circle cx="36" cy="79" r="5" fill="#292524" />
          <circle cx="50" cy="80" r="5" fill="#292524" />
          <circle cx="64" cy="79" r="5" fill="#292524" />
          <circle cx="43" cy="72" r="4.5" fill="#292524" />
          <circle cx="57" cy="72" r="4.5" fill="#292524" />
          <Eyes y={52} />
          <Cheeks y={59} color="#FDBA74" />
          <path d="M 46 58 Q 50 62 54 58" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'sweet-berry-shortcake':
      return (
        <g>
          {/* Cat ears */}
          <polygon points="22,38 26,18 42,30" fill="#FFF1F2" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="78,38 74,18 58,30" fill="#FFF1F2" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          {/* Cake block */}
          <rect x="18" y="30" width="64" height="56" rx="16" fill="#FFF1F2" stroke="#4A3426" strokeWidth="3.4" />
          {/* Strawberry frosting drip */}
          <path d="M 19 42 Q 30 52 40 42 Q 50 52 60 42 Q 70 52 81 42 L 81 36 Q 81 30 70 30 L 30 30 Q 19 30 19 36 Z" fill="#FB7185" />
          {/* Berry on top */}
          <circle cx="50" cy="24" r="8" fill="#E11D48" stroke="#4A3426" strokeWidth="2.8" />
          <path d="M 46 17 L 50 13 L 54 17" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" fill="none" />
          <Eyes y={60} />
          <Cheeks y={68} />
          <path d="M 46 66 Q 50 70 54 66" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'sweet-mint-gelato':
      return (
        <g>
          {/* Swirl scoop hat */}
          <path d="M 30 34 Q 50 8 70 34 Z" fill="#67E8F9" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <rect x="20" y="30" width="60" height="56" rx="20" fill="#0284C7" stroke="#4A3426" strokeWidth="3.4" />
          <path d="M 27 46 Q 50 38 73 46 L 73 78 Q 73 84 62 84 L 38 84 Q 27 84 27 78 Z" fill="#FFFFFF" />
          <Eyes y={56} />
          <Cheeks y={64} color="#BAE6FD" />
          <polygon points="44,61 56,61 50,69" fill="#F59E0B" stroke="#4A3426" strokeWidth="2.4" strokeLinejoin="round" />
        </g>
      );

    case 'sweet-macaron-unicorn':
      return (
        <g>
          {/* Golden unicorn horn */}
          <polygon points="44,28 50,8 56,28" fill="#FDE047" stroke="#4A3426" strokeWidth="2.8" strokeLinejoin="round" />
          {/* Top macaron shell */}
          <rect x="16" y="26" width="68" height="24" rx="12" fill="#C084FC" stroke="#4A3426" strokeWidth="3.2" />
          {/* Cream filling */}
          <rect x="19" y="48" width="62" height="14" rx="6" fill="#FEF08A" stroke="#4A3426" strokeWidth="2.8" />
          {/* Bottom shell */}
          <rect x="16" y="60" width="68" height="24" rx="12" fill="#A855F7" stroke="#4A3426" strokeWidth="3.2" />
          <Eyes y={40} eyeColor="#1C1917" />
          <Cheeks y={46} color="#F9A8D4" />
          <path d="M 46 55 Q 50 59 54 55" stroke="#4A3426" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'sweet-golden-croissant':
      return (
        <g>
          {/* Royal Crown */}
          <polygon points="32,32 36,14 50,24 64,14 68,32" fill="#FACC15" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          {/* Waffle square */}
          <rect x="18" y="30" width="64" height="56" rx="16" fill="#F59E0B" stroke="#4A3426" strokeWidth="3.4" />
          {/* Grid lines */}
          <g stroke="#B45309" strokeWidth="2.2" opacity="0.45">
            <line x1="38" y1="32" x2="38" y2="84" />
            <line x1="62" y1="32" x2="62" y2="84" />
            <line x1="20" y1="50" x2="80" y2="50" />
            <line x1="20" y1="70" x2="80" y2="70" />
          </g>
          <Eyes y={56} />
          <Cheeks y={65} color="#FED7AA" />
          <path d="M 44 65 Q 50 71 56 65" stroke="#4A3426" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'sweet-chroma-parfait':
      return (
        <g>
          <defs>
            <linearGradient id={`${uid}-chromaSundaeGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F472B6" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#FDE047" />
            </linearGradient>
          </defs>
          {/* Star cherry */}
          <polygon points="50,8 53,16 62,16 55,21 57,29 50,24 43,29 45,21 38,16 47,16" fill="#FDE047" stroke="#4A3426" strokeWidth="2.4" />
          {/* Whipped cloud */}
          <circle cx="36" cy="36" r="14" fill="#FFFFFF" stroke="#4A3426" strokeWidth="3" />
          <circle cx="64" cy="36" r="14" fill="#FFFFFF" stroke="#4A3426" strokeWidth="3" />
          <circle cx="50" cy="31" r="16" fill="#FFFFFF" stroke="#4A3426" strokeWidth="3" />
          {/* Parfait prism bowl */}
          <path d="M 20 42 L 80 42 L 70 84 Q 50 90 30 84 Z" fill={`url(#${uid}-chromaSundaeGrad)`} stroke="#4A3426" strokeWidth="3.4" strokeLinejoin="round" />
          <Eyes y={60} />
          <Cheeks y={68} color="#FFFFFF" />
          <path d="M 45 68 Q 50 73 55 68" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    // ────────── SPACE PACK ──────────
    case 'space-moon-rock':
      return (
        <g>
          <circle cx="24" cy="34" r="9" fill="#94A3B8" stroke="#4A3426" strokeWidth="3" />
          <circle cx="76" cy="34" r="9" fill="#94A3B8" stroke="#4A3426" strokeWidth="3" />
          <rect x="18" y="30" width="64" height="56" rx="18" fill="#CBD5E1" stroke="#4A3426" strokeWidth="3.4" />
          <circle cx="30" cy="44" r="5" fill="#94A3B8" />
          <circle cx="71" cy="72" r="6" fill="#94A3B8" />
          <Eyes y={56} />
          <ellipse cx="50" cy="63" rx="4.5" ry="3.2" fill="#1C1917" />
          <path d="M 45 70 Q 50 74 55 70" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'space-star-slime':
      return (
        <g>
          <path
            d="M 18 68 C 18 36 32 24 50 24 C 68 24 82 36 82 68 C 82 82 72 86 50 86 C 28 86 18 82 18 68 Z"
            fill="#22D3EE"
            stroke="#4A3426"
            strokeWidth="3.4"
          />
          <polygon points="50,33 52,39 58,39 53,43 55,49 50,45 45,49 47,43 42,39 48,39" fill="#FEF08A" />
          <Eyes y={60} />
          <Cheeks y={68} color="#A5F3FC" />
          <path d="M 46 68 Q 50 72 54 68" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'space-astro-corgi':
      return (
        <g>
          {/* Helmet dome */}
          <circle cx="50" cy="52" r="39" fill="#E0F2FE" fillOpacity="0.65" stroke="#4A3426" strokeWidth="3.2" />
          {/* Corgi ears inside */}
          <polygon points="24,44 27,20 43,34" fill="#F97316" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="76,44 73,20 57,34" fill="#F97316" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <rect x="23" y="34" width="54" height="46" rx="16" fill="#FB923C" stroke="#4A3426" strokeWidth="3" />
          <ellipse cx="50" cy="64" rx="18" ry="13" fill="#FFF7ED" />
          <Eyes y={54} spread={13} />
          <ellipse cx="50" cy="60" rx="4.2" ry="3" fill="#1C1917" />
          <path d="M 45 66 Q 50 71 55 66" stroke="#4A3426" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          {/* Visor highlight */}
          <path d="M 24 30 A 30 30 0 0 1 42 19" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'space-saturn-cat':
      return (
        <g>
          <polygon points="24,38 28,18 42,30" fill="#14B8A6" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="76,38 72,18 58,30" fill="#14B8A6" stroke="#4A3426" strokeWidth="3.2" strokeLinejoin="round" />
          <rect x="22" y="28" width="56" height="54" rx="18" fill="#2DD4BF" stroke="#4A3426" strokeWidth="3.4" />
          {/* Saturn ring */}
          <ellipse
            cx="50"
            cy="64"
            rx="44"
            ry="11"
            fill="none"
            stroke="#FDE047"
            strokeWidth="6"
            transform="rotate(-12 50 64)"
          />
          <ellipse
            cx="50"
            cy="64"
            rx="44"
            ry="11"
            fill="none"
            stroke="#4A3426"
            strokeWidth="2.2"
            transform="rotate(-12 50 64)"
          />
          <Eyes y={50} spread={13} />
          <path d="M 46 57 Q 50 61 54 57" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'space-comet-whale':
      return (
        <g>
          {/* Comet tail */}
          <path d="M 78 62 L 95 46 L 88 64 L 94 74 L 74 74 Z" fill="#60A5FA" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <rect x="14" y="30" width="68" height="54" rx="22" fill="#2563EB" stroke="#4A3426" strokeWidth="3.4" />
          <path d="M 16 66 Q 48 56 80 66 L 78 76 Q 74 84 48 84 Q 22 84 18 76 Z" fill="#DBEAFE" />
          {/* Star spout */}
          <path d="M 46 30 Q 42 16 32 18" stroke="#93C5FD" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M 46 30 Q 50 14 60 18" stroke="#93C5FD" strokeWidth="4" strokeLinecap="round" fill="none" />
          <Eyes y={52} spread={14} eyeColor="#FFFFFF" />
          <circle cx="37" cy="52" r="2.6" fill="#1C1917" />
          <circle cx="65" cy="52" r="2.6" fill="#1C1917" />
        </g>
      );

    case 'space-nebula-axolotl':
      return (
        <g>
          {/* External gills */}
          <g stroke="#EC4899" strokeWidth="5" strokeLinecap="round">
            <line x1="18" y1="42" x2="7" y2="34" />
            <line x1="16" y1="54" x2="5" y2="54" />
            <line x1="18" y1="66" x2="7" y2="74" />
            <line x1="82" y1="42" x2="93" y2="34" />
            <line x1="84" y1="54" x2="95" y2="54" />
            <line x1="82" y1="66" x2="93" y2="74" />
          </g>
          <rect x="18" y="30" width="64" height="54" rx="20" fill="#A855F7" stroke="#4A3426" strokeWidth="3.4" />
          <circle cx="32" cy="41" r="2.5" fill="#FDE047" />
          <circle cx="66" cy="39" r="2" fill="#E0F2FE" />
          <Eyes y={56} />
          <Cheeks y={64} color="#F472B6" />
          <path d="M 43 66 Q 50 72 57 66" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'space-nova-phoenix':
      return (
        <g>
          {/* Golden wing tips */}
          <path d="M 18 48 L 4 32 L 10 64 Z" fill="#F59E0B" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <path d="M 82 48 L 96 32 L 90 64 Z" fill="#F59E0B" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="24,38 22,16 40,28" fill="#FDE047" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="76,38 78,16 60,28" fill="#FDE047" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <rect x="18" y="28" width="64" height="58" rx="18" fill="#FEF08A" stroke="#4A3426" strokeWidth="3.4" />
          <Eyes y={52} />
          <polygon points="44,60 56,60 50,70" fill="#D97706" stroke="#4A3426" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="50,33 53,39 59,39 54,43 56,49 50,45 44,49 46,43 41,39 47,39" fill="#F59E0B" />
        </g>
      );

    case 'space-chroma-narwhal':
    default:
      return (
        <g>
          <defs>
            <linearGradient id={`${uid}-chromaNarwhalGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="45%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>
          {/* Rainbow spiral horn */}
          <polygon points="44,32 50,4 56,32" fill="#FDE047" stroke="#4A3426" strokeWidth="3" strokeLinejoin="round" />
          <line x1="46" y1="24" x2="54" y2="20" stroke="#EC4899" strokeWidth="2.6" />
          <line x1="47" y1="16" x2="53" y2="13" stroke="#06B6D4" strokeWidth="2.6" />
          <rect x="16" y="30" width="68" height="56" rx="22" fill={`url(#${uid}-chromaNarwhalGrad)`} stroke="#4A3426" strokeWidth="3.4" />
          <path d="M 18 68 Q 50 58 82 68 L 80 78 Q 74 86 50 86 Q 26 86 20 78 Z" fill="#FFFFFF" opacity="0.9" />
          <Eyes y={54} />
          <Cheeks y={62} color="#F9A8D4" />
          <path d="M 45 64 Q 50 69 55 64" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </g>
      );
  }
}

type CollectibleSvgRenderer = (id: string, uid: string) => React.ReactNode;

const PACK_RENDERER_BY_PACK_ID: ReadonlyMap<string, CollectibleSvgRenderer> = (() => {
  const map = new Map<string, CollectibleSvgRenderer>();
  for (const packId of Object.keys(PHASE8_ENVELOPE_THEMES)) {
    map.set(packId, renderPhase8Collectible);
  }
  for (const packId of Object.keys(PHASE6_ENVELOPE_THEMES)) {
    map.set(packId, renderPhase6Collectible);
  }
  for (const packId of Object.keys(PHASE2D_ENVELOPE_THEMES)) {
    map.set(packId, renderPhase2DCollectible);
  }
  return map;
})();

const ORDERED_COLLECTIBLE_RENDERERS: readonly CollectibleSvgRenderer[] = [
  renderPhase8Collectible,
  renderPhase6Collectible,
  renderPhase2DCollectible,
  renderPhase2Collectible,
  renderPhase1Collectible,
  renderExtraCollectible,
  renderCharacter,
];

function renderRegisteredCollectible(
  id: string,
  uid: string,
  packId?: PackId,
): React.ReactNode {
  if (packId) {
    const direct = PACK_RENDERER_BY_PACK_ID.get(packId);
    if (direct) {
      const node = direct(id, uid);
      if (node !== null && node !== undefined) return node;
    }
  }
  for (const renderer of ORDERED_COLLECTIBLE_RENDERERS) {
    const node = renderer(id, uid);
    if (node !== null && node !== undefined) return node;
  }
  return null;
}

export const CollectibleArt: React.FC<CollectibleArtProps> = ({
  id,
  size = 88,
  silhouette = false,
  shiny = false,
  variant = 'card',
  ambientMood = 'day',
  className = '',
}) => {
  const rawUid = React.useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const item = getCollectibleById(id);
  const bg = silhouette ? '#E7E2D8' : (item?.bgHex ?? '#F3EFE7');
  const showShiny = shiny && !silhouette;
  const foilGradId = `qv-foil-${id}-${uid}`;
  const isFigurine = variant === 'figurine';
  const storybookFigurineSrc = item?.artStyle === 'storybook' ? item.figurineArtPath : undefined;

  if (storybookFigurineSrc) {
    const isNight = ambientMood === 'night';
    if (isFigurine) {
      const figFilter = silhouette
        ? 'brightness(0)'
        : isNight
          ? showShiny
            ? 'drop-shadow(0 3px 5px rgba(15, 23, 42, 0.5)) drop-shadow(0 0 8px rgba(251, 191, 36, 0.65)) brightness(0.86) sepia(0.16) saturate(0.95)'
            : 'drop-shadow(0 3px 5px rgba(15, 23, 42, 0.52)) brightness(0.82) sepia(0.2) saturate(0.92)'
          : showShiny
            ? 'drop-shadow(0 3px 4px rgba(74, 52, 38, 0.3)) drop-shadow(0 0 7px rgba(245, 158, 11, 0.58))'
            : 'drop-shadow(0 3px 4px rgba(74, 52, 38, 0.28))';

      return (
        <div
          data-variant="figurine"
          data-figurine-art="storybook"
          data-ambient-mood={ambientMood}
          style={{ width: size, height: size }}
          className={`relative inline-flex items-end justify-center shrink-0 select-none ${className}`}
        >
          {/* Soft grounded ambient occlusion shadow integrating watercolor figurine directly onto room surface */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[1%] left-1/2 -translate-x-1/2 rounded-full"
            style={{
              width: Math.round(size * 0.78),
              height: Math.max(7, Math.round(size * 0.14)),
              background: showShiny
                ? 'radial-gradient(ellipse at center, rgba(217, 119, 6, 0.44) 0%, rgba(74, 52, 38, 0.22) 55%, rgba(74, 52, 38, 0) 80%)'
                : isNight
                  ? 'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.54) 0%, rgba(251, 191, 36, 0.12) 56%, rgba(15, 23, 42, 0) 82%)'
                  : 'radial-gradient(ellipse at center, rgba(74, 52, 38, 0.34) 0%, rgba(74, 52, 38, 0.12) 56%, rgba(74, 52, 38, 0) 80%)',
            }}
          />
          <img
            src={storybookFigurineSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            width={Math.round(size * 0.98)}
            height={Math.round(size * 0.98)}
            style={{
              width: Math.round(size * 0.98),
              height: Math.round(size * 0.98),
              filter: figFilter,
            }}
            className={`relative z-[1] object-contain pointer-events-none transition-[filter] duration-500 ${
              silhouette ? 'opacity-22' : ''
            }`}
          />
          {showShiny && (
            <svg
              viewBox="0 0 100 100"
              width={size}
              height={size}
              className="pointer-events-none absolute inset-0 z-[2]"
              aria-hidden="true"
            >
              <polygon
                points="16,12 18.2,17.5 23.8,19.5 18.2,21.5 16,27 13.8,21.5 8.2,19.5 13.8,17.5"
                fill="#FEF08A"
                stroke="#B45309"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <polygon
                points="85,15 86.8,19.5 91.2,21.2 86.8,22.9 85,27.4 83.2,22.9 78.8,21.2 83.2,19.5"
                fill="#FFFFFF"
                stroke="#D97706"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>
      );
    }

    return (
      <div
        data-figurine-art="storybook"
        style={{
          width: size,
          height: size,
          background: silhouette
            ? '#E7E2D8'
            : `radial-gradient(circle at 50% 42%, #FFFDF8 0%, ${bg} 100%)`,
          ...(showShiny
            ? {
                boxShadow: '0 0 0 2.5px #F59E0B, 0 0 12px rgba(245, 158, 11, 0.45)',
              }
            : undefined),
        }}
        className={`relative inline-flex items-center justify-center rounded-2xl overflow-hidden shrink-0 ${className}`}
      >
        <img
          src={storybookFigurineSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          width={Math.round(size * 0.92)}
          height={Math.round(size * 0.92)}
          style={{
            width: Math.round(size * 0.92),
            height: Math.round(size * 0.92),
          }}
          className={`object-contain pointer-events-none ${silhouette ? 'brightness-0 opacity-22' : ''}`}
        />
        {showShiny && (
          <svg
            viewBox="0 0 100 100"
            width={size}
            height={size}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={foilGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.42" />
                <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.28" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${foilGradId})`} />
            <polygon
              points="16,10 18,15 23,17 18,19 16,24 14,19 9,17 14,15"
              fill="#FDE047"
              stroke="#B45309"
              strokeWidth="1"
            />
            <polygon
              points="84,14 85.6,18 89.6,19.6 85.6,21.2 84,25.2 82.4,21.2 78.4,19.6 82.4,18"
              fill="#FFFFFF"
              stroke="#D97706"
              strokeWidth="1"
            />
          </svg>
        )}
      </div>
    );
  }

  if (isFigurine) {
    const isNight = ambientMood === 'night';
    const baseW = Math.round(size * 0.78);
    const baseH = Math.max(9, Math.round(size * 0.17));
    const standeeFilter = silhouette
      ? 'brightness(0)'
      : isNight
        ? showShiny
          ? 'drop-shadow(0 0 1.4px rgba(255, 250, 235, 0.92)) drop-shadow(0 3px 4px rgba(15, 23, 42, 0.45)) drop-shadow(0 0 8px rgba(251, 191, 36, 0.65)) brightness(0.86) sepia(0.2) saturate(0.95)'
          : 'drop-shadow(0 0 1.4px rgba(255, 248, 230, 0.88)) drop-shadow(0 3px 4px rgba(15, 23, 42, 0.48)) brightness(0.82) sepia(0.24) saturate(0.92)'
        : showShiny
          ? 'drop-shadow(0 0 1.6px rgba(255, 253, 248, 0.98)) drop-shadow(0 0 1px rgba(255, 253, 248, 0.96)) drop-shadow(0 3px 3px rgba(74, 52, 38, 0.28)) drop-shadow(0 0 7px rgba(245, 158, 11, 0.58)) saturate(0.96) sepia(0.05)'
          : 'drop-shadow(0 0 1.6px rgba(255, 253, 248, 0.98)) drop-shadow(0 0 1px rgba(255, 253, 248, 0.96)) drop-shadow(0 3px 3px rgba(74, 52, 38, 0.26)) saturate(0.94) sepia(0.06)';

    return (
      <div
        data-variant="figurine"
        data-ambient-mood={ambientMood}
        style={{ width: size, height: size }}
        className={`relative inline-flex items-end justify-center shrink-0 select-none ${className}`}
      >
        {/* Grounded ambient occlusion shadow beneath the wooden standee pedestal */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[0%] left-1/2 -translate-x-1/2 rounded-full"
          style={{
            width: Math.round(size * 0.86),
            height: Math.max(8, Math.round(size * 0.16)),
            background: showShiny
              ? 'radial-gradient(ellipse at center, rgba(217, 119, 6, 0.44) 0%, rgba(74, 52, 38, 0.24) 55%, rgba(74, 52, 38, 0) 80%)'
              : isNight
                ? 'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.56) 0%, rgba(251, 191, 36, 0.14) 58%, rgba(15, 23, 42, 0) 82%)'
                : 'radial-gradient(ellipse at center, rgba(74, 52, 38, 0.34) 0%, rgba(74, 52, 38, 0.14) 55%, rgba(74, 52, 38, 0) 80%)',
          }}
        />
        {/* Sculpted honey-oak circular wooden standee base anchoring 2D mascot into 2.5D watercolor diorama */}
        {!silhouette && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[3%] left-1/2 -translate-x-1/2 rounded-full border transition-[filter] duration-500"
            style={{
              width: baseW,
              height: baseH,
              borderColor: isNight ? '#573B26' : '#855836',
              background: showShiny
                ? 'linear-gradient(180deg, #FDE68A 0%, #D97706 58%, #92400E 100%)'
                : 'linear-gradient(180deg, #E8C59E 0%, #C49060 55%, #9B673D 100%)',
              boxShadow: isNight
                ? 'inset 0 1px 1px rgba(254, 240, 138, 0.45), 0 2px 3px rgba(15, 23, 42, 0.45)'
                : 'inset 0 1px 1px rgba(255, 251, 235, 0.65), 0 1.5px 2px rgba(74, 52, 38, 0.28)',
              filter: isNight ? 'brightness(0.84) sepia(0.18)' : undefined,
            }}
          />
        )}
        <svg
          viewBox="0 0 100 100"
          width={Math.round(size * 0.94)}
          height={Math.round(size * 0.94)}
          style={{
            filter: standeeFilter,
            marginBottom: Math.max(3, Math.round(size * 0.06)),
          }}
          className={
            silhouette
              ? 'opacity-22 relative z-[1]'
              : 'relative z-[1] transition-[filter] duration-500'
          }
          aria-hidden="true"
        >
          {renderRegisteredCollectible(id, uid, item?.packId)}
          {/* Subtle acrylic die-cut top-left specular gleam */}
          {!silhouette && (
            <path
              d="M 28 34 Q 36 22 50 24"
              fill="none"
              stroke="#FFFDF8"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity={isNight ? '0.2' : '0.32'}
            />
          )}
          {showShiny && (
            <g>
              <polygon
                points="16,12 18.2,17.5 23.8,19.5 18.2,21.5 16,27 13.8,21.5 8.2,19.5 13.8,17.5"
                fill="#FEF08A"
                stroke="#B45309"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <polygon
                points="85,15 86.8,19.5 91.2,21.2 86.8,22.9 85,27.4 83.2,22.9 78.8,21.2 83.2,19.5"
                fill="#FFFFFF"
                stroke="#D97706"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            </g>
          )}
        </svg>
      </div>
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        ...(showShiny
          ? {
              boxShadow: '0 0 0 2.5px #F59E0B, 0 0 12px rgba(245, 158, 11, 0.45)',
            }
          : undefined),
      }}
      className={`relative inline-flex items-center justify-center rounded-2xl overflow-hidden shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className={silhouette ? 'brightness-0 opacity-22' : ''}
        aria-hidden="true"
      >
        {showShiny && (
          <defs>
            <linearGradient id={foilGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.45" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.08" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.32" />
            </linearGradient>
          </defs>
        )}
        {renderRegisteredCollectible(id, uid, item?.packId)}
        {showShiny && (
          <g>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${foilGradId})`} />
            <polygon points="16,10 18,15 23,17 18,19 16,24 14,19 9,17 14,15" fill="#FDE047" stroke="#B45309" strokeWidth="1" />
            <polygon points="84,14 85.6,18 89.6,19.6 85.6,21.2 84,25.2 82.4,21.2 78.4,19.6 82.4,18" fill="#FFFFFF" stroke="#D97706" strokeWidth="1" />
          </g>
        )}
      </svg>
    </div>
  );
};

const PACK_ENVELOPE_PALETTE: Record<PackId, { main: string; top: string; accent: string; emblem: string }> = {
  critter: { main: '#EA580C', top: '#FDBA74', accent: '#FEF3C7', emblem: 'critter-crystal-fox' },
  sweet: { main: '#DB2777', top: '#F9A8D4', accent: '#FCE7F3', emblem: 'sweet-boba-bear' },
  space: { main: '#2563EB', top: '#93C5FD', accent: '#DBEAFE', emblem: 'space-astro-corgi' },
  ocean: { main: '#0284C7', top: '#7DD3FC', accent: '#E0F2FE', emblem: 'ocean-dolphin-scout' },
  dino: { main: '#15803D', top: '#86EFAC', accent: '#DCFCE7', emblem: 'dino-amber-raptor' },
  magic: { main: '#7C3AED', top: '#C4B5FD', accent: '#EDE9FE', emblem: 'magic-spellbook-fox' },
  boba: { main: '#B45309', top: '#FDE68A', accent: '#FEF3C7', emblem: 'boba-milk-cat' },
  bakery: { main: '#D97706', top: '#FCD34D', accent: '#FFFBEB', emblem: 'bakery-croissant-bear' },
  sushi: { main: '#E11D48', top: '#FDA4AF', accent: '#FFF1F2', emblem: 'sushi-onigiri-cat' },
  botanical: { main: '#16A34A', top: '#86EFAC', accent: '#F0FDF4', emblem: 'botanical-sakura-bunny' },
  arctic: { main: '#0EA5E9', top: '#BAE6FD', accent: '#F0F9FF', emblem: 'arctic-penguin-knight' },
  butterfly: { main: '#9333EA', top: '#D8B4FE', accent: '#FAF5FF', emblem: 'butterfly-blue-morpho' },
  safari: { main: '#CA8A04', top: '#FEF08A', accent: '#FEFCE8', emblem: 'safari-golden-lion' },
  festival: { main: '#DC2626', top: '#FCA5A5', accent: '#FEF2F2', emblem: 'festival-lucky-cat' },
  mythology: { main: '#4F46E5', top: '#A5B4FC', accent: '#EEF2FF', emblem: 'mythology-baby-pegasus' },
  music: { main: '#EC4899', top: '#F9A8D4', accent: '#FDF2F8', emblem: 'music-guitar-cat' },
  arcade: { main: '#0D9488', top: '#5EEAD4', accent: '#F0FDFA', emblem: 'arcade-beep-bot' },
  crystal: { main: '#6366F1', top: '#C7D2FE', accent: '#EEF2FF', emblem: 'crystal-sapphire-fox' },
  halloween: { main: '#EA580C', top: '#A855F7', accent: '#FFF7ED', emblem: 'halloween-pumpkin-cat' },
  lunar: { main: '#DC2626', top: '#FACC15', accent: '#FEF2F2', emblem: 'lunar-lion-pup' },
  winter: { main: '#0284C7', top: '#BAE6FD', accent: '#F0F9FF', emblem: 'winter-snow-penguin' },
  midautumn: { main: '#D97706', top: '#FDE68A', accent: '#FFFBEB', emblem: 'midautumn-mochi-rabbit' },
  easter: { main: '#EC4899', top: '#FBCFE8', accent: '#FDF2F8', emblem: 'easter-egg-bunny' },
  catcafe: { main: '#C2410C', top: '#FDBA74', accent: '#FFF7ED', emblem: 'catcafe-toast-tabby' },
  capybara: { main: '#0D9488', top: '#99F6E4', accent: '#F0FDFA', emblem: 'capybara-yuzu-chill' },
  forest: { main: '#15803D', top: '#86EFAC', accent: '#F0FDF4', emblem: 'forest-red-panda' },
  mochi: { main: '#E11D48', top: '#FDA4AF', accent: '#FFF1F2', emblem: 'mochi-ichigo-daifuku' },
  cloudsquishy: { main: '#7C3AED', top: '#DDD6FE', accent: '#F5F3FF', emblem: 'cloudsquishy-marshmallow-lamb' },
  fairytale: { main: '#2563EB', top: '#93C5FD', accent: '#EFF6FF', emblem: 'fairytale-slipper-bunny' },
  fairyland: { main: '#9333EA', top: '#E9D5FF', accent: '#FAF5FF', emblem: 'fairyland-dewdrop-pixie' },
  ...PHASE2D_ENVELOPE_THEMES,
  ...PHASE6_ENVELOPE_THEMES,
  ...PHASE8_ENVELOPE_THEMES,
  ...STORYBOOK_ENVELOPE_THEMES,
};

export interface PackEnvelopeArtProps {
  packId: PackId;
  size?: number;
  /** Tears the top crimped foil strip upward and right during Stage 2 opening ritual. */
  torn?: boolean;
  /** Optional glowing energy hex emitted along the horizontal tear seam during opening anticipation. */
  seamGlowColor?: string;
  /** Enables diagonal GPU foil sheen highlight across the pillowed pouch body. */
  foilSheen?: boolean;
  className?: string;
}

export const PackEnvelopeArt: React.FC<PackEnvelopeArtProps> = React.memo(({
  packId,
  size = 112,
  torn = false,
  seamGlowColor,
  foilSheen = false,
  className = '',
}) => {
  const rawUid = React.useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (suffix: string) => `qvpk-${uid}-${suffix}`;
  const p = PACK_ENVELOPE_PALETTE[packId] ?? PACK_ENVELOPE_PALETTE.critter;
  const packMeta = getPackById(packId);
  const tier = getPackFoilTier(packId);
  const spec = PACK_TIER_SPECS[tier];
  const w = spec.vbWidth;
  const h = spec.vbHeight;
  const xL = 10;
  const xR = w - 10;
  const yTear = spec.sealHeight + 2;
  const yBotSeal = h - spec.sealHeight - 2;
  const midY = (yTear + yBotSeal) / 2;
  const showDetail = size >= 72;
  const heightPx = Math.round(size * spec.aspectRatio);

  const topSealPath = buildTopSerratedPath(xL, xR, 3.2, 7.2, yTear, 16);
  const bottomSealPath = buildBottomSerratedPath(xL, xR, yBotSeal, h - 7.2, h - 3.2, 16);
  // Subtle outward pillow curve along left & right side edges for 3D puffed Mylar feel
  const bodyPath = `M ${xL} ${yTear} Q ${xL - 1.8} ${midY} ${xL} ${yBotSeal} L ${xR} ${yBotSeal} Q ${xR + 1.8} ${midY} ${xR} ${yTear} Z`;

  const mascotSize = spec.emblemSize * 0.8;
  const mascotScale = mascotSize / 100;
  const mascotTx = (spec.emblemCx - mascotSize / 2).toFixed(1);
  const mascotTy = (spec.emblemCy - mascotSize / 2).toFixed(1);

  const category = packMeta?.category ?? 'classic';
  const hasBespokeCover = Boolean(packMeta?.coverArtPath);
  const isStorybookPack = category === 'storybook';
  const emblemItem = getCollectibleById(p.emblem);
  const emblemFigurineSrc = emblemItem?.artStyle === 'storybook' ? emblemItem.figurineArtPath : undefined;
  const textureUrl = getPackCoverUrl(packId, category);
  const showFoilOverlay = showDetail && !torn && (foilSheen || tier === 'deluxe');

  return (
    <div
      data-pack-tier={tier}
      data-pack-texture={hasBespokeCover ? packId : category}
      data-pack-edition={isStorybookPack ? 'storybook' : 'classic'}
      style={{ width: size, height: heightPx }}
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${className}`}
    >
      {/* Grounded warm contact shadow beneath the foil packet */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full"
        style={{
          width: Math.round(size * 0.82),
          height: Math.max(6, Math.round(size * 0.11)),
          background:
            'radial-gradient(ellipse at center, rgba(74, 52, 38, 0.28) 0%, rgba(74, 52, 38, 0.08) 60%, rgba(74, 52, 38, 0) 85%)',
        }}
      />

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="relative z-[1] w-full h-full overflow-visible"
        style={{ filter: 'drop-shadow(0 5px 8px rgba(74, 52, 38, 0.18))' }}
        aria-hidden="true"
      >
        <defs>
          {/* Warm pastel fallback base gradient before WebP texture decode */}
          <linearGradient id={id('body-base')} x1="0%" y1="0%" x2="10%" y2="100%">
            <stop offset="0%" stopColor={p.accent} />
            <stop offset="55%" stopColor={p.top} stopOpacity="0.65" />
            <stop offset="100%" stopColor={p.main} stopOpacity="0.45" />
          </linearGradient>

          {/* Per-pack signature watercolor edge glaze (kept delicate on bespoke storybook covers) */}
          <radialGradient id={id('pack-glaze')} cx="50%" cy="46%" r="66%">
            <stop offset="0%" stopColor={p.accent} stopOpacity={hasBespokeCover ? '0.02' : '0.06'} />
            <stop offset="56%" stopColor={p.top} stopOpacity={hasBespokeCover ? '0.05' : '0.16'} />
            <stop offset="100%" stopColor={p.main} stopOpacity={hasBespokeCover ? '0.14' : '0.34'} />
          </radialGradient>

          {/* 3D cylindrical puffed pearlescent soft-touch foil shading (warm sepia shadows + ivory gloss) */}
          <linearGradient id={id('pillow-3d')} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5C4033" stopOpacity="0.2" />
            <stop offset="8%" stopColor="#FFFDF8" stopOpacity="0.48" />
            <stop offset="18%" stopColor="#FFFDF8" stopOpacity="0.14" />
            <stop offset="28%" stopColor="#FFFDF8" stopOpacity="0.22" />
            <stop offset="44%" stopColor="#FFFDF8" stopOpacity="0" />
            <stop offset="74%" stopColor="#5C4033" stopOpacity="0" />
            <stop offset="88%" stopColor="#5C4033" stopOpacity="0.14" />
            <stop offset="94%" stopColor="#FFFDF8" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#5C4033" stopOpacity="0.22" />
          </linearGradient>

          {/* Soft vertical pinch crease shadow next to top & bottom heat seals */}
          <linearGradient id={id('vertical-pinch')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#5C4033" stopOpacity="0.18" />
            <stop offset="9%" stopColor="#FFFDF8" stopOpacity="0.18" />
            <stop offset="22%" stopColor="#FFFDF8" stopOpacity="0" />
            <stop offset="80%" stopColor="#5C4033" stopOpacity="0" />
            <stop offset="93%" stopColor="#5C4033" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#5C4033" stopOpacity="0.26" />
          </linearGradient>

          {/* Diagonal pearlescent satin sheen band */}
          <linearGradient id={id('diag-gloss')} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF8" stopOpacity="0" />
            <stop offset="34%" stopColor="#FFFDF8" stopOpacity="0" />
            <stop offset="46%" stopColor="#FFFDF8" stopOpacity="0.28" />
            <stop offset="53%" stopColor="#FFFDF8" stopOpacity="0.08" />
            <stop offset="68%" stopColor="#FFFDF8" stopOpacity="0" />
            <stop offset="100%" stopColor="#FFFDF8" stopOpacity="0" />
          </linearGradient>

          {/* Tier-specific brushed metallic crimped foil seal gradient */}
          {spec.crimpKind === 'silver' ? (
            <linearGradient id={id('crimp-foil')} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="20%" stopColor="#FFFDF8" />
              <stop offset="50%" stopColor="#D6D3D1" />
              <stop offset="78%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#B8B2A8" />
            </linearGradient>
          ) : spec.crimpKind === 'gold' ? (
            <linearGradient id={id('crimp-foil')} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#B8874D" />
              <stop offset="20%" stopColor="#FEF3C7" />
              <stop offset="48%" stopColor="#E4B872" />
              <stop offset="76%" stopColor="#FFFDF5" />
              <stop offset="100%" stopColor="#AD7A42" />
            </linearGradient>
          ) : (
            <linearGradient id={id('crimp-foil')} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F9A8D4" />
              <stop offset="24%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#A5F3FC" />
              <stop offset="76%" stopColor="#DDD6FE" />
              <stop offset="100%" stopColor="#FBCFE8" />
            </linearGradient>
          )}

          {/* Antique champagne-gold trim gradient for Standard & Deluxe medallions */}
          <linearGradient id={id('gold-trim')} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="46%" stopColor="#E2B263" />
            <stop offset="100%" stopColor="#A9743A" />
          </linearGradient>

          {/* Clip to pouch body for clean watercolor artwork & specular gloss */}
          <clipPath id={id('body-clip')}>
            <path d={bodyPath} />
          </clipPath>

          {seamGlowColor && (
            <linearGradient id={id('seam-glow')} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={seamGlowColor} stopOpacity="0" />
              <stop offset="25%" stopColor={seamGlowColor} stopOpacity="0.95" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="75%" stopColor={seamGlowColor} stopOpacity="0.95" />
              <stop offset="100%" stopColor={seamGlowColor} stopOpacity="0" />
            </linearGradient>
          )}
        </defs>

        {/* ── POUCH BODY + BOTTOM CRIMPED SEAL ── */}
        <g className={torn ? 'qv-pack-body-recoil' : undefined}>
          {/* Luminous inner foil opening glow revealed when top strip rips off */}
          {torn && (
            <ellipse
              cx={w / 2}
              cy={yTear + 1}
              rx={(xR - xL) * 0.46}
              ry="7"
              fill={seamGlowColor ?? '#FEF08A'}
              opacity="0.92"
            />
          )}

          {/* Bottom metallic serrated crimp seal */}
          <path
            d={bottomSealPath}
            fill={`url(#${id('crimp-foil')})`}
            stroke="#5C4033"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <FoilCrimpFlutes xStart={xL + 2} xEnd={xR - 2} y1={yBotSeal + 1} y2={h - 6.5} />

          {/* Warm pastel fallback behind clipped watercolor artwork */}
          <path d={bodyPath} fill={`url(#${id('body-base')})`} />

          {/* Clipped hand-painted watercolor category surface + per-pack glaze + 3D pearlescent foil shading */}
          <g clipPath={`url(#${id('body-clip')})`}>
            <image
              href={textureUrl}
              x={xL - 2}
              y={yTear}
              width={xR - xL + 4}
              height={yBotSeal - yTear}
              preserveAspectRatio="xMidYMid slice"
            />

            {/* Per-pack subtle watercolor theme tint so all 48 packs stay immediately distinct */}
            <path d={bodyPath} fill={`url(#${id('pack-glaze')})`} />

            {/* Deluxe inner double-line antique-gold filigree border */}
            {tier === 'deluxe' && (
              <g fill="none">
                <rect
                  x={xL + 5.5}
                  y={yTear + 5.5}
                  width={xR - xL - 11}
                  height={yBotSeal - yTear - 11}
                  rx="7"
                  stroke={`url(#${id('gold-trim')})`}
                  strokeWidth="1.5"
                  opacity="0.92"
                />
                <rect
                  x={xL + 8.5}
                  y={yTear + 8.5}
                  width={xR - xL - 17}
                  height={yBotSeal - yTear - 17}
                  rx="4.5"
                  stroke="#B8864B"
                  strokeWidth="0.65"
                  opacity="0.58"
                />
                {/* 4 corner antique gold diamonds */}
                {[
                  [xL + 8.5, yTear + 8.5],
                  [xR - 8.5, yTear + 8.5],
                  [xL + 8.5, yBotSeal - 8.5],
                  [xR - 8.5, yBotSeal - 8.5],
                ].map(([dx, dy], idx) => (
                  <polygon
                    key={idx}
                    points={`${dx},${dy - 2.8} ${dx + 2.8},${dy} ${dx},${dy + 2.8} ${dx - 2.8},${dy}`}
                    fill="#E2B263"
                    stroke="#5C4033"
                    strokeWidth="0.5"
                  />
                ))}
              </g>
            )}

            {/* 3D puffed pearlescent foil highlight & crease depth */}
            <path d={bodyPath} fill={`url(#${id('pillow-3d')})`} />
            <path d={bodyPath} fill={`url(#${id('vertical-pinch')})`} />
            <path d={bodyPath} fill={`url(#${id('diag-gloss')})`} />
          </g>

          {/* Warm cocoa storybook ink outline around pouch body */}
          <path
            d={bodyPath}
            fill="none"
            stroke="#5C4033"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />

          {/* Horizontal heat-seal crease lines */}
          <line
            x1={xL + 1}
            y1={yBotSeal}
            x2={xR - 1}
            y2={yBotSeal}
            stroke="#5C4033"
            strokeWidth="1.35"
            strokeOpacity="0.85"
          />
          <line
            x1={xL + 2}
            y1={yBotSeal - 1.5}
            x2={xR - 2}
            y2={yBotSeal - 1.5}
            stroke="#FFFDF8"
            strokeOpacity="0.55"
            strokeWidth="1"
          />

          {/* ── TIER-SPECIFIC STORYBOOK CREAM MEDALLION + FEATURED MASCOT ── */}
          {tier === 'mini' ? (
            <g>
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="29"
                fill="#FFFDF8"
                fillOpacity="0.65"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="26"
                fill="#FFFDF7"
                stroke="#6B4F3B"
                strokeWidth="1.7"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="22.8"
                fill={p.accent}
                fillOpacity="0.58"
                stroke={p.main}
                strokeWidth="0.9"
                strokeOpacity="0.38"
                strokeDasharray="2.5 2"
              />
            </g>
          ) : tier === 'standard' ? (
            <g>
              {/* Soft warm cream paper shadow halo */}
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy + 1.5}
                r="31.5"
                fill="#5C4033"
                fillOpacity="0.12"
              />
              {/* Antique champagne-gold scalloped storybook medallion */}
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="31"
                fill={`url(#${id('gold-trim')})`}
                stroke="#5C4033"
                strokeWidth="1.65"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="27.2"
                fill="#FFFDF7"
                stroke="#FFF8E7"
                strokeWidth="1.2"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="24.2"
                fill={p.accent}
                fillOpacity="0.52"
                stroke={p.main}
                strokeWidth="0.8"
                strokeOpacity="0.34"
              />
              {showDetail && (
                <g fill="#FEF08A" stroke="#855836" strokeWidth="0.7">
                  <polygon
                    points={`${spec.emblemCx - 27},${spec.emblemCy - 29} ${spec.emblemCx - 25.8},${spec.emblemCy - 25.8} ${spec.emblemCx - 22.5},${spec.emblemCy - 24.5} ${spec.emblemCx - 25.8},${spec.emblemCy - 23.2} ${spec.emblemCx - 27},${spec.emblemCy - 20} ${spec.emblemCx - 28.2},${spec.emblemCy - 23.2} ${spec.emblemCx - 31.5},${spec.emblemCy - 24.5} ${spec.emblemCx - 28.2},${spec.emblemCy - 25.8}`}
                  />
                  <polygon
                    points={`${spec.emblemCx + 27},${spec.emblemCy + 20} ${spec.emblemCx + 28.2},${spec.emblemCy + 23.2} ${spec.emblemCx + 31.2},${spec.emblemCy + 24.4} ${spec.emblemCx + 28.2},${spec.emblemCy + 25.6} ${spec.emblemCx + 27},${spec.emblemCy + 28.6} ${spec.emblemCx + 25.8},${spec.emblemCy + 25.6} ${spec.emblemCx + 22.8},${spec.emblemCy + 24.4} ${spec.emblemCx + 25.8},${spec.emblemCy + 23.2}`}
                  />
                </g>
              )}
            </g>
          ) : isStorybookPack ? (
            <g>
              {/* Delicate frosted-parchment antique-gold cameo ring so hand-painted cover art shines through */}
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="26"
                fill="none"
                stroke="#C59657"
                strokeWidth="0.95"
                strokeDasharray="2 2.5"
                opacity="0.72"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="23"
                fill="#FFFDF8"
                fillOpacity="0.62"
                stroke={`url(#${id('gold-trim')})`}
                strokeWidth="2.1"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="20.2"
                fill={p.accent}
                fillOpacity="0.22"
                stroke="#5C4033"
                strokeWidth="0.85"
                strokeOpacity="0.45"
              />
            </g>
          ) : (
            <g>
              {/* Deluxe celestial double-ring antique-gold filigree medallion */}
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy + 1.5}
                r="32.5"
                fill="#5C4033"
                fillOpacity="0.14"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="35.5"
                fill="none"
                stroke="#C59657"
                strokeWidth="1.05"
                strokeDasharray="2.5 2.5"
                opacity="0.78"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="31.5"
                fill={`url(#${id('gold-trim')})`}
                stroke="#5C4033"
                strokeWidth="1.7"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="27.5"
                fill="#FFFDF8"
                stroke="#FFFBEB"
                strokeWidth="1.2"
              />
              <circle
                cx={spec.emblemCx}
                cy={spec.emblemCy}
                r="24.5"
                fill={p.accent}
                fillOpacity="0.54"
                stroke="#D4A359"
                strokeWidth="0.9"
                strokeOpacity="0.5"
              />
              {/* Top & bottom cardinal antique-gold stars */}
              <polygon
                points={`${spec.emblemCx},${spec.emblemCy - 38.5} ${spec.emblemCx + 2},${spec.emblemCy - 33.5} ${spec.emblemCx + 7},${spec.emblemCy - 31.5} ${spec.emblemCx + 2},${spec.emblemCy - 29.5} ${spec.emblemCx},${spec.emblemCy - 24.5} ${spec.emblemCx - 2},${spec.emblemCy - 29.5} ${spec.emblemCx - 7},${spec.emblemCy - 31.5} ${spec.emblemCx - 2},${spec.emblemCy - 33.5}`}
                fill="#FEF08A"
                stroke="#855836"
                strokeWidth="0.8"
              />
              <polygon
                points={`${spec.emblemCx},${spec.emblemCy + 25} ${spec.emblemCx + 1.7},${spec.emblemCy + 29.3} ${spec.emblemCx + 5.8},${spec.emblemCy + 31} ${spec.emblemCx + 1.7},${spec.emblemCy + 32.7} ${spec.emblemCx},${spec.emblemCy + 37} ${spec.emblemCx - 1.7},${spec.emblemCy + 32.7} ${spec.emblemCx - 5.8},${spec.emblemCy + 31} ${spec.emblemCx - 1.7},${spec.emblemCy + 29.3}`}
                fill="#FEF08A"
                stroke="#855836"
                strokeWidth="0.75"
              />
            </g>
          )}

          {/* Featured Pack Mascot: transparent watercolor figurine for Storybook Editions, SVG critter for Classic */}
          {emblemFigurineSrc ? (
            <image
              href={emblemFigurineSrc}
              x={spec.emblemCx - 18.5}
              y={spec.emblemCy - 18.5}
              width="37"
              height="37"
              preserveAspectRatio="xMidYMid meet"
            />
          ) : (
            <g
              transform={`translate(${mascotTx}, ${mascotTy}) scale(${mascotScale.toFixed(3)})`}
              style={{ filter: 'saturate(0.92) sepia(0.06)' }}
            >
              {renderRegisteredCollectible(p.emblem, uid, packId)}
            </g>
          )}

          {/* Warm cocoa storybook tier ribbon nameplate below medallion */}
          {showDetail && (
            <g>
              <rect
                x={w / 2 - (isStorybookPack ? 30 : 28)}
                y={yBotSeal - 17.5}
                width={isStorybookPack ? 60 : 56}
                height="12.5"
                rx="6.25"
                fill={isStorybookPack ? '#6B3E26' : '#5C4033'}
                fillOpacity="0.9"
                stroke={tier === 'mini' ? '#E7E2D8' : '#FDE68A'}
                strokeWidth="1"
              />
              <text
                x={w / 2}
                y={yBotSeal - 8.8}
                textAnchor="middle"
                fill={tier === 'mini' ? '#FFFDF8' : '#FEF3C7'}
                fontSize={isStorybookPack ? '6.8' : '6.6'}
                fontWeight="800"
                letterSpacing={isStorybookPack ? '1.2' : '0.9'}
              >
                {isStorybookPack ? '繪本典藏' : spec.badgeLabel}
              </text>
            </g>
          )}
        </g>

        {/* ── LUMINOUS TEAR-SEAM GLOW (Stage 1 & 2 Opening Anticipation) ── */}
        {seamGlowColor && (
          <g>
            <rect
              x={xL - 3}
              y={yTear - 5}
              width={xR - xL + 6}
              height="10"
              rx="5"
              fill={`url(#${id('seam-glow')})`}
              opacity="0.85"
            />
            <line
              x1={xL}
              y1={yTear}
              x2={xR}
              y2={yTear}
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.95"
            />
          </g>
        )}

        {/* ── DETACHABLE TOP CRIMPED FOIL STRIP (tears off cleanly in Stage 2) ── */}
        <g>
          <g className={torn ? 'qv-pack-tear-strip' : undefined}>
            <path
              d={topSealPath}
              fill={`url(#${id('crimp-foil')})`}
              stroke="#5C4033"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <FoilCrimpFlutes xStart={xL + 2} xEnd={xR - 2} y1={7.5} y2={yTear - 1.5} />
            {/* Realistic tear-notch triangle on the left seal edge */}
            <polygon
              points={`${xL},${yTear - 4.5} ${xL + 4.2},${yTear - 2.2} ${xL},${yTear}`}
              fill="#5C4033"
              opacity="0.72"
            />
            {/* Top specular sheen across the crimped foil strip */}
            <line
              x1={xL + 2}
              y1={yTear - 2}
              x2={xR - 2}
              y2={yTear - 2}
              stroke="#FFFDF8"
              strokeOpacity="0.58"
              strokeWidth="1.1"
            />
          </g>
        </g>
      </svg>

      {/* GPU-composited diagonal foil sheen overlay (Deluxe ambient / Market hover) */}
      {showFoilOverlay && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-[10%] z-[2] overflow-hidden rounded-xl ${
            tier === 'deluxe' ? 'qv-pack-sheen-ambient' : 'qv-pack-sheen-hover'
          }`}
        />
      )}
    </div>
  );
});
PackEnvelopeArt.displayName = 'PackEnvelopeArt';

