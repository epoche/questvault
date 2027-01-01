import React, { useId, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { FlaskConical, Volume2 } from 'lucide-react';
import {
  getScienceLabKindForUnit,
  SCIENCE_MINI_LAB_TABS,
  type ScienceMiniLabKind,
} from '../../subjects/explore/exploreTypes';

export { getScienceLabKindForUnit, SCIENCE_MINI_LAB_TABS, type ScienceMiniLabKind };

export interface InteractiveScienceLabSvgProps {
  kind: ScienceMiniLabKind;
  onSpeakZh?: (text: string) => void;
}

// ── 1. Acid / Base Litmus & Purple Cabbage Drop Lab ──────────────────────────
type LiquidId = 'lemon' | 'saltwater' | 'baking-soda' | 'vinegar';
const LIQUIDS: readonly {
  id: LiquidId;
  name: string;
  english: string;
  nature: 'acid' | 'neutral' | 'base';
  natureZh: string;
  beakerColor: string;
  cabbageColor: string;
  redLitmusResult: string;
  blueLitmusResult: string;
  explanation: string;
}[] = [
  {
    id: 'lemon',
    name: '檸檬汁',
    english: 'Lemon Juice',
    nature: 'acid',
    natureZh: '酸性水溶液',
    beakerColor: '#FEF08A',
    cabbageColor: '#FB7185',
    redLitmusResult: '#FDA4AF',
    blueLitmusResult: '#F43F5E',
    explanation: '檸檬汁是酸性！會讓藍色石蕊試紙變紅色，紫色高麗菜汁也變成偏紅粉紅色！',
  },
  {
    id: 'saltwater',
    name: '食鹽水',
    english: 'Salt Water',
    nature: 'neutral',
    natureZh: '中性水溶液',
    beakerColor: '#E0F2FE',
    cabbageColor: '#A855F7',
    redLitmusResult: '#FDA4AF',
    blueLitmusResult: '#93C5FD',
    explanation: '食鹽水是中性！紅、藍石蕊試紙都不會變色，紫色高麗菜汁維持原本的紫色！',
  },
  {
    id: 'baking-soda',
    name: '小蘇打水',
    english: 'Baking Soda',
    nature: 'base',
    natureZh: '鹼性水溶液',
    beakerColor: '#DCFCE7',
    cabbageColor: '#14B8A6',
    redLitmusResult: '#3B82F6',
    blueLitmusResult: '#93C5FD',
    explanation: '小蘇打水是鹼性！會讓紅色石蕊試紙變藍色，紫色高麗菜汁變成藍綠色！',
  },
  {
    id: 'vinegar',
    name: '白醋',
    english: 'White Vinegar',
    nature: 'acid',
    natureZh: '酸性水溶液',
    beakerColor: '#FEF9C3',
    cabbageColor: '#F43F5E',
    redLitmusResult: '#FDA4AF',
    blueLitmusResult: '#E11D48',
    explanation: '白醋是酸性！同樣讓藍色石蕊試紙變紅色（口訣：酸變紅、鹼變藍）！',
  },
];

const AcidBaseLab: React.FC<{ uid: string; onSpeakZh?: (text: string) => void }> = ({
  uid,
  onSpeakZh,
}) => {
  const [liquidId, setLiquidId] = useState<LiquidId>('lemon');
  const [dropped, setDropped] = useState(false);
  const liq = LIQUIDS.find((l) => l.id === liquidId) ?? LIQUIDS[0];
  const glassId = `${uid}-ab-glass`;

  return (
    <div className="space-y-3" data-science-lab-panel="acid-base">
      <div className="flex flex-wrap gap-1.5">
        {LIQUIDS.map((l) => (
          <button
            key={l.id}
            type="button"
            data-lab-liquid={l.id}
            aria-pressed={liquidId === l.id}
            onClick={() => {
              setLiquidId(l.id);
              setDropped(false);
            }}
            className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
              liquidId === l.id
                ? 'border-[#4A3426] bg-[#4A3426] text-white'
                : 'border-[#E5DFD3] bg-white text-[#5C4033]'
            }`}
          >
            {l.name}
          </button>
        ))}
        <button
          type="button"
          data-lab-action="drop-litmus"
          onClick={() => setDropped(true)}
          className="qv-btn ml-auto min-h-[44px] rounded-xl border-2 border-[#4A3426] bg-[#F59E0B] px-4 py-1.5 text-xs font-extrabold text-[#4A3426]"
        >
          💧 滴上試紙看變色
        </button>
      </div>

      <svg
        viewBox="0 0 420 180"
        role="img"
        aria-label="水溶液酸鹼石蕊試紙與紫色高麗菜汁實驗台"
        className="w-full h-auto rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2]"
      >
        <defs>
          <linearGradient id={glassId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Source Liquid Beaker */}
        <g transform="translate(30, 36)">
          <rect x="8" y="42" width="76" height="62" rx="8" fill={liq.beakerColor} />
          <rect x="6" y="14" width="80" height="92" rx="10" fill={`url(#${glassId})`} stroke="#4A3426" strokeWidth="2.4" />
          <text x="46" y="124" textAnchor="middle" fontSize="12" fontWeight="900" fill="#4A3426">
            {liq.name}
          </text>
        </g>

        {/* Red & Blue Litmus Strips */}
        <g transform="translate(152, 28)">
          <text x="64" y="12" textAnchor="middle" fontSize="11" fontWeight="800" fill="#5C4033">
            石蕊試紙測試區
          </text>
          {/* Red litmus */}
          <rect x="10" y="24" width="108" height="24" rx="6" fill="#FDA4AF" stroke="#4A3426" strokeWidth="2" />
          {dropped && (
            <circle cx="64" cy="36" r="10" fill={liq.redLitmusResult} stroke="#4A3426" strokeWidth="1.2" />
          )}
          <text x="64" y="62" textAnchor="middle" fontSize="10" fontWeight="800" fill="#7C5D4A">
            紅試紙：{dropped ? (liq.nature === 'base' ? '變成藍色！' : '保持紅色') : '尚未滴液'}
          </text>

          {/* Blue litmus */}
          <rect x="10" y="76" width="108" height="24" rx="6" fill="#93C5FD" stroke="#4A3426" strokeWidth="2" />
          {dropped && (
            <circle cx="64" cy="88" r="10" fill={liq.blueLitmusResult} stroke="#4A3426" strokeWidth="1.2" />
          )}
          <text x="64" y="114" textAnchor="middle" fontSize="10" fontWeight="800" fill="#7C5D4A">
            藍試紙：{dropped ? (liq.nature === 'acid' ? '變成紅色！' : '保持藍色') : '尚未滴液'}
          </text>
        </g>

        {/* Purple Cabbage Indicator Beaker */}
        <g transform="translate(306, 36)">
          <rect
            x="8"
            y="42"
            width="76"
            height="62"
            rx="8"
            fill={dropped ? liq.cabbageColor : '#A855F7'}
          />
          <rect x="6" y="14" width="80" height="92" rx="10" fill={`url(#${glassId})`} stroke="#4A3426" strokeWidth="2.4" />
          <text x="46" y="124" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
            紫高麗菜汁
          </text>
        </g>
      </svg>

      <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3 flex items-start justify-between gap-2">
        <p className="text-xs sm:text-sm font-bold text-[#4A3426] leading-relaxed">
          {dropped
            ? `🔬 實驗結果（${liq.natureZh}）：${liq.explanation}`
            : `先選好水溶液「${liq.name}」，再按「💧 滴上試紙看變色」觀察紅藍石蕊試紙與紫色高麗菜汁的變化！`}
        </p>
        {onSpeakZh && dropped && (
          <button
            type="button"
            onClick={() => onSpeakZh(liq.explanation)}
            aria-label="朗讀實驗結論"
            className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

// ── 2. Series vs Parallel Circuits Lab ───────────────────────────────────────
const CircuitsLab: React.FC<{ uid: string; onSpeakZh?: (text: string) => void }> = ({
  uid,
  onSpeakZh,
}) => {
  const [mode, setMode] = useState<'series' | 'parallel'>('series');
  const [switchClosed, setSwitchClosed] = useState(true);
  const [bulb1Removed, setBulb1Removed] = useState(false);

  const bulb1Lit = switchClosed && !bulb1Removed;
  const bulb2Lit = mode === 'series' ? switchClosed && !bulb1Removed : switchClosed;
  const glowId = `${uid}-bulb-glow`;

  const conclusion = !switchClosed
    ? '開關打開形成「斷路」，電流過不去，兩顆燈泡都不會亮！'
    : mode === 'series'
      ? bulb1Removed
        ? '串聯電路只有一條通路！拔掉燈泡 1 後整條斷路，燈泡 2 也跟著熄滅！'
        : '串聯電路中電流依序流過兩顆燈泡，電壓平分所以亮度比較柔和。'
      : bulb1Removed
        ? '並聯電路各自有獨立通路！就算拔掉燈泡 1，燈泡 2 依然維持正常亮度（與單顆相同）！'
        : '並聯電路每顆燈泡都直接連接電池，兩顆都能維持與單顆相同的正常亮度（比串聯亮）！';

  return (
    <div className="space-y-3" data-science-lab-panel="circuits">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          data-lab-circuit-mode="series"
          aria-pressed={mode === 'series'}
          onClick={() => setMode('series')}
          className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
            mode === 'series'
              ? 'border-[#4A3426] bg-[#2563EB] text-white'
              : 'border-[#E5DFD3] bg-white text-[#5C4033]'
          }`}
        >
          🔗 燈泡串聯 (Series)
        </button>
        <button
          type="button"
          data-lab-circuit-mode="parallel"
          aria-pressed={mode === 'parallel'}
          onClick={() => setMode('parallel')}
          className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
            mode === 'parallel'
              ? 'border-[#4A3426] bg-[#059669] text-white'
              : 'border-[#E5DFD3] bg-white text-[#5C4033]'
          }`}
        >
          🔀 燈泡並聯 (Parallel)
        </button>
        <button
          type="button"
          data-lab-toggle-switch="true"
          onClick={() => setSwitchClosed((v) => !v)}
          className="qv-btn min-h-[44px] rounded-xl border-2 border-[#4A3426] bg-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#92400E]"
        >
          {switchClosed ? '⚡ 開關：接通' : '⭕ 開關：斷開'}
        </button>
        <button
          type="button"
          data-lab-toggle-bulb="1"
          onClick={() => setBulb1Removed((v) => !v)}
          className="qv-btn min-h-[44px] rounded-xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#5C4033]"
        >
          {bulb1Removed ? '💡 裝回燈泡 1' : '🔧 拔掉燈泡 1 測試'}
        </button>
      </div>

      <svg
        viewBox="0 0 420 180"
        role="img"
        aria-label="串聯與並聯電路互動實驗台"
        className="w-full h-auto rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2]"
      >
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="1" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {mode === 'series' ? (
          <>
            {/* Series loop */}
            <path
              d="M70 54 L152 54 M192 54 L268 54 M308 54 L350 54 L350 142 L236 142 M186 142 L70 142 L70 54"
              fill="none"
              stroke={bulb2Lit ? '#D97706' : '#7C5D4A'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Bulb 1 */}
            <g transform="translate(172, 54)">
              {bulb1Lit && <circle cx="0" cy="0" r="24" fill={`url(#${glowId})`} />}
              <circle
                cx="0"
                cy="0"
                r="16"
                fill={bulb1Removed ? '#F5F5F4' : bulb1Lit ? '#FDE047' : '#E7E5E4'}
                stroke="#4A3426"
                strokeWidth="2.2"
                strokeDasharray={bulb1Removed ? '4 3' : undefined}
              />
              <text x="0" y="34" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
                {bulb1Removed ? '燈泡 1（拔除）' : '燈泡 1'}
              </text>
            </g>
            {/* Bulb 2 */}
            <g transform="translate(288, 54)">
              {bulb2Lit && <circle cx="0" cy="0" r="24" fill={`url(#${glowId})`} />}
              <circle
                cx="0"
                cy="0"
                r="16"
                fill={bulb2Lit ? '#FDE047' : '#E7E5E4'}
                stroke="#4A3426"
                strokeWidth="2.2"
              />
              <text x="0" y="34" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
                燈泡 2
              </text>
            </g>
          </>
        ) : (
          <>
            {/* Main parallel trunk stays energized whenever either branch conducts */}
            <path
              d="M70 42 L126 42 M70 42 L70 142 L186 142 M236 142 L350 142 L350 86"
              fill="none"
              stroke={bulb1Lit || bulb2Lit ? '#D97706' : '#7C5D4A'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Top Bulb 1 branch */}
            <path
              d="M126 42 L212 42 M252 42 L350 42 L350 86"
              fill="none"
              stroke={bulb1Lit ? '#D97706' : '#7C5D4A'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Middle Bulb 2 branch */}
            <path
              d="M126 42 L126 86 L212 86 M252 86 L350 86"
              fill="none"
              stroke={bulb2Lit ? '#D97706' : '#7C5D4A'}
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Bulb 1 top branch */}
            <g transform="translate(232, 42)">
              {bulb1Lit && <circle cx="0" cy="0" r="30" fill={`url(#${glowId})`} />}
              <circle
                cx="0"
                cy="0"
                r="16"
                fill={bulb1Removed ? '#F5F5F4' : bulb1Lit ? '#FACC15' : '#E7E5E4'}
                stroke="#4A3426"
                strokeWidth="2.2"
                strokeDasharray={bulb1Removed ? '4 3' : undefined}
              />
              <text x="0" y="-22" textAnchor="middle" fontSize="10" fontWeight="900" fill="#4A3426">
                {bulb1Removed ? '燈泡 1（拔除）' : bulb1Lit ? '燈泡 1（正常亮度）' : '燈泡 1（熄滅）'}
              </text>
            </g>
            {/* Bulb 2 middle branch */}
            <g transform="translate(232, 86)">
              {bulb2Lit && <circle cx="0" cy="0" r="30" fill={`url(#${glowId})`} />}
              <circle
                cx="0"
                cy="0"
                r="16"
                fill={bulb2Lit ? '#FACC15' : '#E7E5E4'}
                stroke="#4A3426"
                strokeWidth="2.2"
              />
              <text x="0" y="26" textAnchor="middle" fontSize="10" fontWeight="900" fill="#4A3426">
                燈泡 2（{bulb2Lit ? '維持正常亮度！' : '熄滅'}）
              </text>
            </g>
          </>
        )}

        {/* Battery */}
        <g transform="translate(46, 76)">
          <rect x="0" y="0" width="46" height="36" rx="8" fill="#10B981" stroke="#4A3426" strokeWidth="2.2" />
          <text x="23" y="23" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFFFFF">
            + 電池
          </text>
        </g>

        {/* Switch */}
        <g transform="translate(186, 142)">
          <circle cx="0" cy="0" r="5" fill="#4A3426" />
          <circle cx="50" cy="0" r="5" fill="#4A3426" />
          <line
            x1="0"
            y1="0"
            x2={switchClosed ? '50' : '44'}
            y2={switchClosed ? '0' : '-14'}
            stroke="#DC2626"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text x="25" y="22" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
            {switchClosed ? '通路（接通）' : '斷路（打開）'}
          </text>
        </g>
      </svg>

      <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3 flex items-start justify-between gap-2">
        <p className="text-xs sm:text-sm font-bold text-[#4A3426] leading-relaxed">⚡ {conclusion}</p>
        {onSpeakZh && (
          <button
            type="button"
            onClick={() => onSpeakZh(conclusion)}
            aria-label="朗讀電路結論"
            className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

// ── 3. Moon Phases Orbit Lab ─────────────────────────────────────────────────
type MoonPhaseId = 'new' | 'first-quarter' | 'full' | 'last-quarter';
const MOON_PHASES: readonly {
  id: MoonPhaseId;
  lunar: string;
  name: string;
  english: string;
  mx: number;
  my: number;
  explanation: string;
}[] = [
  {
    id: 'new',
    lunar: '農曆初一',
    name: '新月（朔）',
    english: 'New Moon',
    mx: 224,
    my: 90,
    explanation: '農曆初一月球在太陽和地球中間，背對太陽的暗面朝向地球，幾乎看不見月亮！',
  },
  {
    id: 'first-quarter',
    lunar: '農曆初七、八',
    name: '上弦月',
    english: 'First Quarter',
    mx: 158,
    my: 34,
    explanation: '農曆初七、八是上弦月，台灣夜晚抬頭看右半邊發亮，像英文字母 D！',
  },
  {
    id: 'full',
    lunar: '農曆十五',
    name: '滿月（望）',
    english: 'Full Moon',
    mx: 92,
    my: 90,
    explanation: '農曆十五地球在太陽與月球中間，整片被太陽照亮的圓面朝向地球，又大又圓！',
  },
  {
    id: 'last-quarter',
    lunar: '農曆廿二、三',
    name: '下弦月',
    english: 'Last Quarter',
    mx: 158,
    my: 146,
    explanation: '農曆廿二、三是下弦月，換成左半邊發亮，常在半夜到清晨出現於天空！',
  },
];

const MoonPhasesLab: React.FC<{ uid: string; onSpeakZh?: (text: string) => void }> = ({
  uid,
  onSpeakZh,
}) => {
  const [phaseId, setPhaseId] = useState<MoonPhaseId>('first-quarter');
  const active = MOON_PHASES.find((m) => m.id === phaseId) ?? MOON_PHASES[1];
  const spaceId = `${uid}-space`;
  const moonClipId = `${uid}-moon-clip`;

  return (
    <div className="space-y-3" data-science-lab-panel="moon-phases">
      <div className="flex flex-wrap gap-1.5">
        {MOON_PHASES.map((m) => (
          <button
            key={m.id}
            type="button"
            data-lab-moon-phase={m.id}
            aria-pressed={phaseId === m.id}
            onClick={() => setPhaseId(m.id)}
            className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
              phaseId === m.id
                ? 'border-[#4A3426] bg-[#312E81] text-white'
                : 'border-[#E5DFD3] bg-white text-[#5C4033]'
            }`}
          >
            {m.lunar} · {m.name}
          </button>
        ))}
      </div>

      <svg
        viewBox="0 0 420 180"
        role="img"
        aria-label="月相公轉軌道與地球實見月相實驗台"
        className="w-full h-auto rounded-2xl border-2 border-[#4A3426]"
      >
        <defs>
          <linearGradient id={spaceId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="100%" stopColor="#312E81" />
          </linearGradient>
          <clipPath id={moonClipId}>
            <circle cx="348" cy="84" r="34" />
          </clipPath>
        </defs>

        <rect x="0" y="0" width="420" height="180" fill={`url(#${spaceId})`} />

        {/* Sunlight rays from right */}
        <g stroke="#FDE047" strokeWidth="2" strokeDasharray="4 4" opacity="0.7">
          <line x1="278" y1="44" x2="242" y2="44" />
          <line x1="278" y1="90" x2="242" y2="90" />
          <line x1="278" y1="136" x2="242" y2="136" />
        </g>
        <text x="278" y="24" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FDE047">
          ☀️ 太陽光
        </text>

        {/* Orbit ring */}
        <ellipse cx="158" cy="90" rx="66" ry="56" fill="none" stroke="#818CF8" strokeWidth="2" strokeDasharray="5 4" />
        {/* Earth */}
        <circle cx="158" cy="90" r="20" fill="#38BDF8" stroke="#FFFDF9" strokeWidth="2" />
        <path d="M148 82 Q158 76 164 88 Q156 100 148 92 Z" fill="#22C55E" />
        <text x="158" y="94" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFDF9">
          地球
        </text>

        {/* Orbiting Moon */}
        <g transform={`translate(${active.mx}, ${active.my})`}>
          <circle cx="0" cy="0" r="14" fill="#475569" stroke="#FDE047" strokeWidth="2.4" />
          {/* Right half always lit by sun on right */}
          <path d="M0 -14 A14 14 0 0 1 0 14 Z" fill="#FEF08A" />
        </g>

        {/* Earth-View Preview Box */}
        <rect x="298" y="24" width="100" height="132" rx="14" fill="#312E81" stroke="#A5B4FC" strokeWidth="2" />
        <text x="348" y="42" textAnchor="middle" fontSize="10" fontWeight="900" fill="#E0E7FF">
          地球看到的樣子
        </text>
        <circle cx="348" cy="84" r="34" fill="#334155" stroke="#E0E7FF" strokeWidth="2" />
        <g clipPath={`url(#${moonClipId})`}>
          {phaseId === 'full' && <circle cx="348" cy="84" r="34" fill="#FEF08A" />}
          {phaseId === 'first-quarter' && <rect x="348" y="48" width="38" height="72" fill="#FEF08A" />}
          {phaseId === 'last-quarter' && <rect x="310" y="48" width="38" height="72" fill="#FEF08A" />}
        </g>
        <text x="348" y="142" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FEF08A">
          {active.name}
        </text>
      </svg>

      <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3 flex items-start justify-between gap-2">
        <p className="text-xs sm:text-sm font-bold text-[#4A3426] leading-relaxed">
          🌙 {active.lunar}（{active.english}）：{active.explanation}
        </p>
        {onSpeakZh && (
          <button
            type="button"
            onClick={() => onSpeakZh(active.explanation)}
            aria-label="朗讀月相說明"
            className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

// ── 4. Light Reflection & Refraction Lab ─────────────────────────────────────
const LightOpticsLab: React.FC<{ uid: string; onSpeakZh?: (text: string) => void }> = ({
  uid,
  onSpeakZh,
}) => {
  const [mode, setMode] = useState<'reflect' | 'refract'>('reflect');
  const [angleDeg, setAngleDeg] = useState<20 | 35 | 50 | 65>(35);
  const waterId = `${uid}-water`;

  const rad = (angleDeg * Math.PI) / 180;
  // Snell's law n_air = 1.0, n_water = 1.333
  const refractedRad = Math.asin(Math.sin(rad) / 1.333);
  const refractedDeg = Math.round((refractedRad * 180) / Math.PI);

  const cx = 210;
  const cy = 96;
  const len = 82;
  const inX = cx - Math.sin(rad) * len;
  const inY = cy - Math.cos(rad) * len;
  const refX = cx + Math.sin(rad) * len;
  const refY = cy - Math.cos(rad) * len;
  const subX = cx + Math.sin(refractedRad) * 74;
  const subY = cy + Math.cos(refractedRad) * 74;

  const summary =
    mode === 'reflect'
      ? `光的反射定律：入射角 ${angleDeg}° 等於反射角 ${angleDeg}°！`
      : `光的折射現象：光線從空氣斜射入水中，速度變慢而偏向法線（入射角 ${angleDeg}° → 折射角約 ${refractedDeg}°）！`;

  return (
    <div className="space-y-3" data-science-lab-panel="light-optics">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          data-lab-optics-mode="reflect"
          aria-pressed={mode === 'reflect'}
          onClick={() => setMode('reflect')}
          className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
            mode === 'reflect'
              ? 'border-[#4A3426] bg-[#D97706] text-white'
              : 'border-[#E5DFD3] bg-white text-[#5C4033]'
          }`}
        >
          🪞 鏡面反射
        </button>
        <button
          type="button"
          data-lab-optics-mode="refract"
          aria-pressed={mode === 'refract'}
          onClick={() => setMode('refract')}
          className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
            mode === 'refract'
              ? 'border-[#4A3426] bg-[#0284C7] text-white'
              : 'border-[#E5DFD3] bg-white text-[#5C4033]'
          }`}
        >
          💧 水中折射
        </button>
        {([20, 35, 50, 65] as const).map((deg) => (
          <button
            key={deg}
            type="button"
            data-lab-optics-angle={deg}
            aria-pressed={angleDeg === deg}
            onClick={() => setAngleDeg(deg)}
            className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold tabular-nums ${
              angleDeg === deg
                ? 'border-[#4A3426] bg-[#4A3426] text-white'
                : 'border-[#E5DFD3] bg-white text-[#5C4033]'
            }`}
          >
            入射角 {deg}°
          </button>
        ))}
      </div>

      <svg
        viewBox="0 0 420 180"
        role="img"
        aria-label="光的反射與折射角度實驗台"
        className="w-full h-auto rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2]"
      >
        <defs>
          <linearGradient id={waterId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
        </defs>

        {/* Medium below interface */}
        {mode === 'refract' ? (
          <rect x="0" y={cy} width="420" height={180 - cy} fill={`url(#${waterId})`} />
        ) : (
          <rect x="40" y={cy} width="340" height="14" rx="4" fill="#CBD5E1" stroke="#4A3426" strokeWidth="2" />
        )}
        <line x1="0" y1={cy} x2="420" y2={cy} stroke="#4A3426" strokeWidth="2.4" />

        {/* Normal line */}
        <line x1={cx} y1="14" x2={cx} y2="170" stroke="#7C5D4A" strokeWidth="1.8" strokeDasharray="5 4" />
        <text x={cx + 8} y="24" fontSize="10" fontWeight="800" fill="#7C5D4A">
          法線 (Normal)
        </text>

        {/* Incident ray */}
        <line x1={inX} y1={inY} x2={cx} y2={cy} stroke="#E11D48" strokeWidth="4" strokeLinecap="round" />
        <circle cx={inX} cy={inY} r="7" fill="#E11D48" stroke="#4A3426" strokeWidth="1.8" />

        {/* Outgoing ray */}
        {mode === 'reflect' ? (
          <line x1={cx} y1={cy} x2={refX} y2={refY} stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
        ) : (
          <line x1={cx} y1={cy} x2={subX} y2={subY} stroke="#0369A1" strokeWidth="4" strokeLinecap="round" />
        )}

        {/* Readout badges */}
        <text x="86" y="42" textAnchor="middle" fontSize="11" fontWeight="900" fill="#BE123C">
          入射角 = {angleDeg}°
        </text>
        <text
          x="334"
          y={mode === 'reflect' ? '42' : '152'}
          textAnchor="middle"
          fontSize="11"
          fontWeight="900"
          fill={mode === 'reflect' ? '#B45309' : '#0369A1'}
        >
          {mode === 'reflect' ? `反射角 = ${angleDeg}°` : `折射角 ≈ ${refractedDeg}°（偏向法線）`}
        </text>
      </svg>

      <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3 flex items-start justify-between gap-2">
        <p className="text-xs sm:text-sm font-bold text-[#4A3426] leading-relaxed">🔦 {summary}</p>
        {onSpeakZh && (
          <button
            type="button"
            onClick={() => onSpeakZh(summary)}
            aria-label="朗讀光學結論"
            className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

// ── 5. Magnet Poles & Electromagnet Coils Lab ────────────────────────────────
const MagnetElectromagnetLab: React.FC<{ uid: string; onSpeakZh?: (text: string) => void }> = ({
  uid,
  onSpeakZh,
}) => {
  const [subMode, setSubMode] = useState<'poles' | 'electromagnet'>('poles');
  const [rightFlipped, setRightFlipped] = useState(false); // false => N faces S (attract), true => N faces N (repel)
  const [batteries, setBatteries] = useState<1 | 2>(1);
  const [coils, setCoils] = useState<20 | 40 | 60>(20);
  const ironGradId = `${uid}-iron`;

  const isAttract = !rightFlipped;
  const liftedClips = batteries * (coils / 10); // 2, 4, 6, 8, 12 paperclips!

  const summary =
    subMode === 'poles'
      ? isAttract
        ? '異極相吸！左邊磁鐵的 N 極靠近右邊的 S 極，兩塊磁鐵會緊緊吸在一起！'
        : '同極相斥！兩個 N 極面對面時會彼此推開，就像看不見的彈簧！'
      : `通電線圈變成電磁鐵！串聯 ${batteries} 顆電池加上纏繞 ${coils} 圈線圈，共吸起了 ${liftedClips} 根迴紋針！電池越多、線圈越密，磁力越強！`;

  return (
    <div className="space-y-3" data-science-lab-panel="magnet-electromagnet">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          data-lab-magnet-mode="poles"
          aria-pressed={subMode === 'poles'}
          onClick={() => setSubMode('poles')}
          className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
            subMode === 'poles'
              ? 'border-[#4A3426] bg-[#E11D48] text-white'
              : 'border-[#E5DFD3] bg-white text-[#5C4033]'
          }`}
        >
          🧲 磁極相吸／相斥
        </button>
        <button
          type="button"
          data-lab-magnet-mode="electromagnet"
          aria-pressed={subMode === 'electromagnet'}
          onClick={() => setSubMode('electromagnet')}
          className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
            subMode === 'electromagnet'
              ? 'border-[#4A3426] bg-[#7C3AED] text-white'
              : 'border-[#E5DFD3] bg-white text-[#5C4033]'
          }`}
        >
          🔋 電磁鐵線圈強弱
        </button>

        {subMode === 'poles' ? (
          <button
            type="button"
            data-lab-magnet-flip="true"
            onClick={() => setRightFlipped((v) => !v)}
            className="qv-btn ml-auto min-h-[44px] rounded-xl border-2 border-[#4A3426] bg-[#FEF3C7] px-3.5 py-1.5 text-xs font-extrabold text-[#92400E]"
          >
            🔄 翻轉右側磁鐵
          </button>
        ) : (
          <>
            <button
              type="button"
              data-lab-battery={batteries === 1 ? '2' : '1'}
              onClick={() => setBatteries((b) => (b === 1 ? 2 : 1))}
              className="qv-btn min-h-[44px] rounded-xl border-2 border-[#4A3426] bg-[#DCFCE7] px-3 py-1.5 text-xs font-extrabold text-[#065F46]"
            >
              🔋 電池：{batteries} 顆
            </button>
            {([20, 40, 60] as const).map((c) => (
              <button
                key={c}
                type="button"
                data-lab-coil={c}
                aria-pressed={coils === c}
                onClick={() => setCoils(c)}
                className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold tabular-nums ${
                  coils === c
                    ? 'border-[#4A3426] bg-[#4A3426] text-white'
                    : 'border-[#E5DFD3] bg-white text-[#5C4033]'
                }`}
              >
                {c} 圈
              </button>
            ))}
          </>
        )}
      </div>

      <svg
        viewBox="0 0 420 180"
        role="img"
        aria-label="磁極推拉與電磁鐵線圈實驗台"
        className="w-full h-auto rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2]"
      >
        <defs>
          <linearGradient id={ironGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>

        {subMode === 'poles' ? (
          <>
            {/* Left Magnet [S | N] */}
            <g transform={`translate(${isAttract ? 84 : 52}, 68)`}>
              <rect x="0" y="0" width="54" height="44" rx="6" fill="#2563EB" stroke="#4A3426" strokeWidth="2.2" />
              <rect x="54" y="0" width="54" height="44" rx="6" fill="#E11D48" stroke="#4A3426" strokeWidth="2.2" />
              <text x="27" y="28" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">S</text>
              <text x="81" y="28" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">N</text>
            </g>

            {/* Force indicator */}
            <text
              x="210"
              y="52"
              textAnchor="middle"
              fontSize="14"
              fontWeight="900"
              fill={isAttract ? '#059669' : '#DC2626'}
            >
              {isAttract ? '→ 異極相吸 ←' : '← 同極相斥 →'}
            </text>

            {/* Right Magnet [S | N] or [N | S] */}
            <g transform={`translate(${isAttract ? 228 : 260}, 68)`}>
              <rect
                x="0"
                y="0"
                width="54"
                height="44"
                rx="6"
                fill={rightFlipped ? '#E11D48' : '#2563EB'}
                stroke="#4A3426"
                strokeWidth="2.2"
              />
              <rect
                x="54"
                y="0"
                width="54"
                height="44"
                rx="6"
                fill={rightFlipped ? '#2563EB' : '#E11D48'}
                stroke="#4A3426"
                strokeWidth="2.2"
              />
              <text x="27" y="28" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">
                {rightFlipped ? 'N' : 'S'}
              </text>
              <text x="81" y="28" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">
                {rightFlipped ? 'S' : 'N'}
              </text>
            </g>
          </>
        ) : (
          <>
            {/* Connecting circuit wires from battery pack to coil (routed cleanly below paperclips) */}
            <path
              d={`M74 64 L114 64 L114 54 L146 54 M274 54 L322 54 L322 142 L52 142 L52 ${batteries === 2 ? 116 : 80}`}
              fill="none"
              stroke="#D97706"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {batteries === 2 && (
              <line x1="52" y1="80" x2="52" y2="88" stroke="#D97706" strokeWidth="3" />
            )}
            {/* Batteries on left */}
            <g transform="translate(30, 52)">
              <rect x="0" y="0" width="44" height="28" rx="6" fill="#10B981" stroke="#4A3426" strokeWidth="2" />
              <text x="22" y="18" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">電池 1</text>
              {batteries === 2 && (
                <>
                  <rect x="0" y="36" width="44" height="28" rx="6" fill="#059669" stroke="#4A3426" strokeWidth="2" />
                  <text x="22" y="54" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">電池 2</text>
                </>
              )}
            </g>
            {/* Iron core + copper coils */}
            <rect x="130" y="42" width="160" height="24" rx="8" fill={`url(#${ironGradId})`} stroke="#4A3426" strokeWidth="2.2" />
            {Array.from({ length: coils / 5 }).map((_, i) => (
              <line
                key={i}
                x1={146 + i * (128 / (coils / 5))}
                y1="38"
                x2={146 + i * (128 / (coils / 5))}
                y2="70"
                stroke="#D97706"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            ))}
            {/* Lifted paperclips */}
            <g transform="translate(148, 86)">
              {Array.from({ length: liftedClips }).map((_, idx) => {
                const col = idx % 6;
                const row = Math.floor(idx / 6);
                return (
                  <rect
                    key={idx}
                    x={col * 22}
                    y={row * 26}
                    width="12"
                    height="20"
                    rx="5"
                    fill="none"
                    stroke="#4A3426"
                    strokeWidth="2.4"
                  />
                );
              })}
            </g>
            <text x="210" y="162" textAnchor="middle" fontSize="12" fontWeight="900" fill="#6D28D9">
              共吸起 {liftedClips} 根迴紋針！
            </text>
          </>
        )}
      </svg>

      <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3 flex items-start justify-between gap-2">
        <p className="text-xs sm:text-sm font-bold text-[#4A3426] leading-relaxed">🧲 {summary}</p>
        {onSpeakZh && (
          <button
            type="button"
            onClick={() => onSpeakZh(summary)}
            aria-label="朗讀磁力實驗結論"
            className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

// ── 6. Lever Fulcrum & Arm Balance Lab ───────────────────────────────────────
const LeverBalanceLab: React.FC<{ uid: string; onSpeakZh?: (text: string) => void }> = ({
  uid,
  onSpeakZh,
}) => {
  const [effortArm, setEffortArm] = useState<1 | 2 | 4>(4);
  const woodId = `${uid}-wood`;
  // Load is fixed: 200g at loadArm = 2 -> torque = 400
  const requiredForce = 400 / effortArm; // 400g (費力), 200g (等臂), 100g (省力)
  const statusLabel =
    effortArm > 2 ? '✨ 省力槓桿（施力臂 > 抗力臂）' : effortArm === 2 ? '⚖️ 等臂平衡（不省力也不費力）' : '💪 費力槓桿（施力臂 < 抗力臂）';
  const summary = `左邊重物 200 克在距離支點 2 格處；把施力點移到右邊第 ${effortArm} 格時，只要用 ${requiredForce} 克的力氣就能舉起它（${requiredForce} × ${effortArm} = 200 × 2）！`;

  return (
    <div className="space-y-3" data-science-lab-panel="lever-balance">
      <div className="flex flex-wrap gap-1.5">
        {([1, 2, 4] as const).map((arm) => (
          <button
            key={arm}
            type="button"
            data-lab-lever-arm={arm}
            aria-pressed={effortArm === arm}
            onClick={() => setEffortArm(arm)}
            className={`qv-btn min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold ${
              effortArm === arm
                ? 'border-[#4A3426] bg-[#059669] text-white'
                : 'border-[#E5DFD3] bg-white text-[#5C4033]'
            }`}
          >
            施力臂 {arm} 格（需 {400 / arm}g）
          </button>
        ))}
      </div>

      <svg
        viewBox="0 0 420 180"
        role="img"
        aria-label="槓桿原理施力臂與省力平衡實驗台"
        className="w-full h-auto rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2]"
      >
        <defs>
          <linearGradient id={woodId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>

        {/* Ground & Fulcrum */}
        <line x1="36" y1="154" x2="384" y2="154" stroke="#7C5D4A" strokeWidth="2.4" />
        <polygon points="210,104 190,154 230,154" fill="#7C5D4A" stroke="#4A3426" strokeWidth="2.2" />
        <text x="210" y="170" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
          ▲ 支點 (Fulcrum)
        </text>

        {/* Lever Beam */}
        <rect x="46" y="92" width="328" height="14" rx="7" fill={`url(#${woodId})`} stroke="#4A3426" strokeWidth="2.2" />

        {/* Tick marks (4 units left & right, 36px per unit) */}
        {[-4, -3, -2, -1, 1, 2, 3, 4].map((u) => (
          <circle key={u} cx={210 + u * 36} cy="99" r="3" fill="#4A3426" />
        ))}

        {/* Fixed Load Box at -2 (x=138) */}
        <g transform="translate(114, 52)">
          <rect x="0" y="0" width="48" height="40" rx="8" fill="#E11D48" stroke="#4A3426" strokeWidth="2.2" />
          <text x="24" y="25" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFFFFF">
            200g
          </text>
          <text x="24" y="-8" textAnchor="middle" fontSize="10" fontWeight="800" fill="#BE123C">
            抗力臂 2 格
          </text>
        </g>

        {/* Movable Effort Weight at +effortArm */}
        <g transform={`translate(${210 + effortArm * 36 - 24}, 52)`}>
          <rect x="0" y="0" width="48" height="40" rx="8" fill="#059669" stroke="#4A3426" strokeWidth="2.2" />
          <text x="24" y="25" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFFFFF">
            {requiredForce}g
          </text>
          <text x="24" y="-8" textAnchor="middle" fontSize="10" fontWeight="800" fill="#047857">
            施力臂 {effortArm} 格
          </text>
        </g>

        <text x="210" y="24" textAnchor="middle" fontSize="12" fontWeight="900" fill="#4A3426">
          {statusLabel}
        </text>
      </svg>

      <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF7F2] px-4 py-3 flex items-start justify-between gap-2">
        <p className="text-xs sm:text-sm font-bold text-[#4A3426] leading-relaxed">⚖️ {summary}</p>
        {onSpeakZh && (
          <button
            type="button"
            onClick={() => onSpeakZh(summary)}
            aria-label="朗讀槓桿結論"
            className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export const InteractiveScienceLabSvg: React.FC<InteractiveScienceLabSvgProps> = ({
  kind,
  onSpeakZh,
}) => {
  const uid = useId().replace(/:/g, '');
  // Ensure Reduced Motion config is respected by reactive animations if added
  useReducedMotionConfig();
  const meta = SCIENCE_MINI_LAB_TABS.find((t) => t.id === kind) ?? SCIENCE_MINI_LAB_TABS[0];

  return (
    <div
      data-science-lab-root={kind}
      className="rounded-3xl border-2 border-[#E5DFD3] bg-[#FFFDF9] p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-[#059669]" />
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[#4A3426]">
            {meta.emoji} 動手做科學實驗台：{meta.label}
          </h3>
        </div>
        <span className="rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-extrabold text-[#047857]">
          {meta.english}
        </span>
      </div>

      {kind === 'acid-base' && <AcidBaseLab uid={uid} onSpeakZh={onSpeakZh} />}
      {kind === 'circuits' && <CircuitsLab uid={uid} onSpeakZh={onSpeakZh} />}
      {kind === 'moon-phases' && <MoonPhasesLab uid={uid} onSpeakZh={onSpeakZh} />}
      {kind === 'light-optics' && <LightOpticsLab uid={uid} onSpeakZh={onSpeakZh} />}
      {kind === 'magnet-electromagnet' && <MagnetElectromagnetLab uid={uid} onSpeakZh={onSpeakZh} />}
      {kind === 'lever-balance' && <LeverBalanceLab uid={uid} onSpeakZh={onSpeakZh} />}
    </div>
  );
};
