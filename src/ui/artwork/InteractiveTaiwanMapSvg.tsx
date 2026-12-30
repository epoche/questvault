import React, { useId, useMemo, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { CheckCircle2, Compass, History, MapPin, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import {
  getSocialInteractiveForUnit,
  type TaiwanRegionId,
} from '../../subjects/explore/exploreTypes';

export { getSocialInteractiveForUnit, type TaiwanRegionId };
export type TaiwanLandmarkId = 'yushan' | 'xueshan' | 'zhuoshui' | 'chianan' | 'anping';

interface RegionInfo {
  id: TaiwanRegionId;
  name: string;
  english: string;
  fill: string;
  activeFill: string;
  cities: string;
  climateAndLandform: string;
  highlight: string;
  cx: number;
  cy: number;
}

const TAIWAN_REGIONS: readonly RegionInfo[] = [
  {
    id: 'north',
    name: '北部區域',
    english: 'Northern Taiwan',
    fill: '#BFDBFE',
    activeFill: '#3B82F6',
    cities: '基隆、台北、新北、桃園、新竹、宜蘭',
    climateAndLandform: '台北盆地與大屯火山群；冬季受東北季風影響多雨濕涼。',
    highlight: '九份山城、淡水紅毛城、新竹科學園區與基隆港皆位於北台灣！',
    cx: 266,
    cy: 76,
  },
  {
    id: 'central',
    name: '中部區域',
    english: 'Central Taiwan',
    fill: '#BBF7D0',
    activeFill: '#10B981',
    cities: '苗栗、台中、彰化、南投、雲林',
    climateAndLandform: '台中盆地、埔里盆地，並鄰近玉山山脈與全島最長的中央山脈；氣候四季溫和少雨。',
    highlight: '南投是全台唯一不靠海的縣市，擁有日月潭、玉山與最長河川濁水溪！',
    cx: 214,
    cy: 150,
  },
  {
    id: 'south',
    name: '南部區域',
    english: 'Southern Taiwan',
    fill: '#FDE68A',
    activeFill: '#F59E0B',
    cities: '嘉義、台南、高雄、屏東',
    climateAndLandform: '寬廣的嘉南平原與屏東平原；屬熱帶季風氣候，夏雨冬乾、陽光充足。',
    highlight: '台南是台灣開發最早的古都（安平古堡），嘉南平原更是「台灣穀倉」！',
    cx: 184,
    cy: 236,
  },
  {
    id: 'east',
    name: '東部區域',
    english: 'Eastern Taiwan',
    fill: '#A7F3D0',
    activeFill: '#0D9488',
    cities: '花蓮、台東',
    climateAndLandform: '中央山脈與海岸山脈夾出狹長的花東縱谷，面迎太平洋與黑潮暖流。',
    highlight: '太魯閣大理岩峽谷壯麗世界聞名，同時也是多元原住民族文化重鎮！',
    cx: 258,
    cy: 196,
  },
  {
    id: 'islands',
    name: '離島區域',
    english: 'Offshore Islands',
    fill: '#DDD6FE',
    activeFill: '#7C3AED',
    cities: '澎湖、金門、馬祖、綠島、蘭嶼、小琉球',
    climateAndLandform: '玄武岩火山島、花崗岩戰地島嶼與珊瑚礁島嶼，海洋生態豐富。',
    highlight: '澎湖柱狀玄武岩、金門風獅爺與蘭嶼達悟族拼板舟都是珍貴文化地景！',
    cx: 78,
    cy: 186,
  },
];

interface LandmarkInfo {
  id: TaiwanLandmarkId;
  name: string;
  english: string;
  emoji: string;
  region: TaiwanRegionId;
  x: number;
  y: number;
  fact: string;
}

const TAIWAN_LANDMARKS: readonly LandmarkInfo[] = [
  {
    id: 'xueshan',
    name: '雪山主峰',
    english: 'Xueshan (3,886 m)',
    emoji: '🏔️',
    region: 'central',
    x: 248,
    y: 112,
    fact: '台灣第二高峰，海拔 3,886 公尺，擁有冰河時期留下的壯觀圈谷地形！',
  },
  {
    id: 'yushan',
    name: '玉山主峰',
    english: 'Yushan (3,952 m)',
    emoji: '⛰️',
    region: 'central',
    x: 226,
    y: 186,
    fact: '台灣與東北亞第一高峰，海拔 3,952 公尺，是新台幣千元鈔票背面的主角！',
  },
  {
    id: 'zhuoshui',
    name: '濁水溪',
    english: 'Zhuoshui River (186 km)',
    emoji: '🌊',
    region: 'central',
    x: 192,
    y: 168,
    fact: '台灣最長的河川（約 186 公里），挾帶大量泥沙沖積出肥沃的彰化與雲林平原！',
  },
  {
    id: 'chianan',
    name: '嘉南大圳',
    english: 'Chianan Irrigation Canal',
    emoji: '🌾',
    region: 'south',
    x: 178,
    y: 208,
    fact: '日治時期由八田與一設計、搭配烏山頭水庫完工，把乾旱看天田變成豐收良田！',
  },
  {
    id: 'anping',
    name: '安平古堡',
    english: 'Anping Old Fort (1624)',
    emoji: '🏯',
    region: 'south',
    x: 166,
    y: 244,
    fact: '1624 年荷蘭人興建的熱蘭遮城，見證大航海時代與鄭成功時期的台灣海洋歷史！',
  },
];

export interface InteractiveTaiwanMapSvgProps {
  initialRegion?: TaiwanRegionId;
  onSpeakZh?: (text: string) => void;
}

export const InteractiveTaiwanMapSvg: React.FC<InteractiveTaiwanMapSvgProps> = ({
  initialRegion = 'north',
  onSpeakZh,
}) => {
  const uid = useId().replace(/:/g, '');
  const reducedMotion = Boolean(useReducedMotionConfig());
  const [selectedRegion, setSelectedRegion] = useState<TaiwanRegionId>(initialRegion);
  const [selectedLandmark, setSelectedLandmark] = useState<TaiwanLandmarkId | null>(null);
  const [exploredRegions, setExploredRegions] = useState<TaiwanRegionId[]>([initialRegion]);

  const activeRegion =
    TAIWAN_REGIONS.find((r) => r.id === selectedRegion) ?? TAIWAN_REGIONS[0];
  const activeLandmark = selectedLandmark
    ? TAIWAN_LANDMARKS.find((l) => l.id === selectedLandmark) ?? null
    : null;

  const handleSelectRegion = (regionId: TaiwanRegionId) => {
    setSelectedRegion(regionId);
    setSelectedLandmark(null);
    setExploredRegions((prev) => (prev.includes(regionId) ? prev : [...prev, regionId]));
  };

  const handleSelectLandmark = (lm: LandmarkInfo) => {
    setSelectedLandmark(lm.id);
    setSelectedRegion(lm.region);
    setExploredRegions((prev) => (prev.includes(lm.region) ? prev : [...prev, lm.region]));
  };

  const seaGradId = `${uid}-sea`;
  const islandShadowId = `${uid}-shadow`;
  const ridgeGradId = `${uid}-ridge`;

  return (
    <div
      data-taiwan-map-root="true"
      className="rounded-3xl border-2 border-[#E5DFD3] bg-[#FFFDF9] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <Compass className="h-5 w-5 text-[#2563EB]" />
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[#4A3426]">
            🗺️ 互動台灣地圖＆山川古蹟探索
          </h3>
        </div>
        <span
          data-taiwan-explored-count={exploredRegions.length}
          className="rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-1 text-xs font-extrabold text-[#0369A1] tabular-nums"
        >
          已探索 {exploredRegions.length} / {TAIWAN_REGIONS.length} 區域
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Interactive SVG Map */}
        <div className="md:col-span-6">
          <svg
            viewBox="0 0 420 340"
            role="img"
            aria-label="台灣五大區域與山川古蹟互動地圖"
            className="w-full h-auto rounded-2xl border-2 border-[#BAE6FD] bg-[#E0F2FE] select-none"
          >
            <defs>
              <linearGradient id={seaGradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#BAE6FD" />
              </linearGradient>
              <filter id={islandShadowId} x="-10%" y="-10%" width="120%" height="120%">
                <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#5C4033" floodOpacity="0.18" />
              </filter>
              <linearGradient id={ridgeGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#92400E" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#78350F" stopOpacity="0.18" />
              </linearGradient>
            </defs>

            {/* Ocean backdrop */}
            <rect x="0" y="0" width="420" height="340" fill={`url(#${seaGradId})`} />

            {/* Subtle ocean labels */}
            <text x="58" y="106" fontSize="11" fontWeight="800" fill="#0369A1" opacity="0.7">
              台灣海峽
            </text>
            <text x="322" y="186" fontSize="11" fontWeight="800" fill="#0369A1" opacity="0.7">
              太平洋
            </text>
            <text x="322" y="202" fontSize="10" fontWeight="700" fill="#0284C7" opacity="0.65">
              （黑潮暖流 ↑）
            </text>

            {/* Compass rose (top-right) */}
            <g transform="translate(366, 46)">
              <circle cx="0" cy="0" r="20" fill="#FFFDF9" stroke="#5C4033" strokeWidth="1.8" />
              <polygon points="0,-15 4,-3 -4,-3" fill="#DC2626" />
              <polygon points="0,15 4,3 -4,3" fill="#7C5D4A" />
              <text x="0" y="-23" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
                北 N
              </text>
            </g>

            {/* Offshore Islands Group (Penghu, Kinmen, Matsu + Lanyu/Green) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="點選離島區域"
              data-svg-region="islands"
              onClick={() => handleSelectRegion('islands')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectRegion('islands');
                }
              }}
              className="cursor-pointer outline-none"
              filter={`url(#${islandShadowId})`}
            >
              {/* Invisible generous hit area >= 44px */}
              <rect x="34" y="140" width="96" height="94" rx="18" fill="transparent" />
              {/* Matsu */}
              <circle
                cx="74"
                cy="68"
                r="8"
                fill={selectedRegion === 'islands' ? '#7C3AED' : '#DDD6FE'}
                stroke="#4A3426"
                strokeWidth={selectedRegion === 'islands' ? '2.8' : '2'}
              />
              {/* Kinmen */}
              <ellipse
                cx="62"
                cy="132"
                rx="14"
                ry="8"
                fill={selectedRegion === 'islands' ? '#7C3AED' : '#DDD6FE'}
                stroke="#4A3426"
                strokeWidth={selectedRegion === 'islands' ? '2.8' : '2'}
              />
              {/* Penghu */}
              <path
                d="M90 176 Q102 170 108 182 Q104 198 90 196 Q82 186 90 176 Z"
                fill={selectedRegion === 'islands' ? '#7C3AED' : '#DDD6FE'}
                stroke="#4A3426"
                strokeWidth={selectedRegion === 'islands' ? '2.8' : '2'}
              />
              {/* Green Island & Orchid Island */}
              <circle
                cx="296"
                cy="252"
                r="6"
                fill={selectedRegion === 'islands' ? '#7C3AED' : '#DDD6FE'}
                stroke="#4A3426"
                strokeWidth="1.8"
              />
              <circle
                cx="298"
                cy="282"
                r="7.5"
                fill={selectedRegion === 'islands' ? '#7C3AED' : '#DDD6FE'}
                stroke="#4A3426"
                strokeWidth="1.8"
              />
              <text
                x="76"
                y="214"
                textAnchor="middle"
                fontSize="12"
                fontWeight="900"
                fill={selectedRegion === 'islands' ? '#5B21B6' : '#4A3426'}
              >
                澎湖・金馬
              </text>
            </g>

            {/* Main Island Regions */}
            <g filter={`url(#${islandShadowId})`}>
              {/* North */}
              <path
                d="M242 42 Q266 28 292 42 Q314 58 308 86 Q296 106 276 112 L222 104 Q226 68 242 42 Z"
                fill={selectedRegion === 'north' ? '#3B82F6' : '#BFDBFE'}
                stroke="#4A3426"
                strokeWidth={selectedRegion === 'north' ? '3' : '2'}
                role="button"
                tabIndex={0}
                aria-label="點選北部區域"
                data-svg-region="north"
                onClick={() => handleSelectRegion('north')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectRegion('north');
                  }
                }}
                className="cursor-pointer outline-none"
              />
              {/* Central */}
              <path
                d="M222 104 L276 112 Q266 144 252 186 L168 188 Q174 146 196 122 Q208 110 222 104 Z"
                fill={selectedRegion === 'central' ? '#10B981' : '#BBF7D0'}
                stroke="#4A3426"
                strokeWidth={selectedRegion === 'central' ? '3' : '2'}
                role="button"
                tabIndex={0}
                aria-label="點選中部區域"
                data-svg-region="central"
                onClick={() => handleSelectRegion('central')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectRegion('central');
                  }
                }}
                className="cursor-pointer outline-none"
              />
              {/* South */}
              <path
                d="M168 188 L236 186 Q230 236 226 286 Q216 312 204 308 Q188 286 172 260 Q156 232 160 206 Z"
                fill={selectedRegion === 'south' ? '#F59E0B' : '#FDE68A'}
                stroke="#4A3426"
                strokeWidth={selectedRegion === 'south' ? '3' : '2'}
                role="button"
                tabIndex={0}
                aria-label="點選南部區域"
                data-svg-region="south"
                onClick={() => handleSelectRegion('south')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectRegion('south');
                  }
                }}
                className="cursor-pointer outline-none"
              />
              {/* East */}
              <path
                d="M276 112 Q294 120 296 146 Q288 198 264 250 Q246 280 226 286 Q230 236 236 186 L252 186 Q266 144 276 112 Z"
                fill={selectedRegion === 'east' ? '#0D9488' : '#A7F3D0'}
                stroke="#4A3426"
                strokeWidth={selectedRegion === 'east' ? '3' : '2'}
                role="button"
                tabIndex={0}
                aria-label="點選東部區域"
                data-svg-region="east"
                onClick={() => handleSelectRegion('east')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectRegion('east');
                  }
                }}
                className="cursor-pointer outline-none"
              />

              {/* Central Mountain Range Spine (visual geography cue) */}
              <path
                d="M266 96 L246 154 L232 222 L222 272"
                fill="none"
                stroke={`url(#${ridgeGradId})`}
                strokeWidth="10"
                strokeLinecap="round"
                pointerEvents="none"
              />

              {/* Zhuoshui River blue path */}
              <path
                d="M236 158 Q208 164 176 172"
                fill="none"
                stroke="#0284C7"
                strokeWidth="3.5"
                strokeLinecap="round"
                pointerEvents="none"
              />
            </g>

            {/* Region Labels */}
            <text x="268" y="78" textAnchor="middle" fontSize="13" fontWeight="900" fill={selectedRegion === 'north' ? '#FFFFFF' : '#4A3426'} pointerEvents="none">
              北部
            </text>
            <text x="210" y="148" textAnchor="middle" fontSize="13" fontWeight="900" fill={selectedRegion === 'central' ? '#FFFFFF' : '#4A3426'} pointerEvents="none">
              中部
            </text>
            <text x="192" y="252" textAnchor="middle" fontSize="13" fontWeight="900" fill={selectedRegion === 'south' ? '#FFFFFF' : '#4A3426'} pointerEvents="none">
              南部
            </text>
            <text x="264" y="200" textAnchor="middle" fontSize="13" fontWeight="900" fill={selectedRegion === 'east' ? '#FFFFFF' : '#4A3426'} pointerEvents="none">
              東部
            </text>

            {/* Landmark Pins */}
            {TAIWAN_LANDMARKS.map((lm) => {
              const active = selectedLandmark === lm.id;
              return (
                <g
                  key={lm.id}
                  transform={`translate(${lm.x}, ${lm.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`地標：${lm.name}`}
                  data-svg-landmark={lm.id}
                  onClick={() => handleSelectLandmark(lm)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectLandmark(lm);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  <circle cx="0" cy="0" r="18" fill="transparent" />
                  <circle
                    cx="0"
                    cy="0"
                    r={active ? 11 : 8}
                    fill={active ? '#E11D48' : '#FFFDF9'}
                    stroke="#4A3426"
                    strokeWidth="2.2"
                    className={reducedMotion ? '' : 'transition-all duration-150'}
                  />
                  <circle cx="0" cy="0" r="3" fill={active ? '#FFFDF9' : '#E11D48'} />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Controls & Bilingual Fact Card */}
        <div className="md:col-span-6 space-y-3">
          {/* Accessible >= 44px Region Pills */}
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold text-[#7C5D4A]">點選區域切換認識台灣：</div>
            <div className="flex flex-wrap gap-1.5">
              {TAIWAN_REGIONS.map((r) => {
                const active = selectedRegion === r.id && !selectedLandmark;
                return (
                  <button
                    key={r.id}
                    type="button"
                    data-taiwan-region={r.id}
                    aria-pressed={selectedRegion === r.id}
                    onClick={() => handleSelectRegion(r.id)}
                    className={`qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-colors ${
                      active
                        ? 'border-[#4A3426] bg-[#4A3426] text-white'
                        : selectedRegion === r.id
                          ? 'border-[#4A3426] bg-[#FEF3C7] text-[#4A3426]'
                          : 'border-[#E5DFD3] bg-white text-[#5C4033]'
                    }`}
                  >
                    <span>{r.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Iconic Landmark Pins */}
          <div className="space-y-1.5">
            <div className="text-xs font-extrabold text-[#7C5D4A]">必考山川與古蹟地標：</div>
            <div className="flex flex-wrap gap-1.5">
              {TAIWAN_LANDMARKS.map((lm) => {
                const active = selectedLandmark === lm.id;
                return (
                  <button
                    key={lm.id}
                    type="button"
                    data-taiwan-landmark={lm.id}
                    aria-pressed={active}
                    onClick={() => handleSelectLandmark(lm)}
                    className={`qv-btn inline-flex min-h-[44px] items-center gap-1 rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold transition-colors ${
                      active
                        ? 'border-[#BE123C] bg-[#FFF1F2] text-[#9F1239]'
                        : 'border-[#E5DFD3] bg-[#FAF7F2] text-[#5C4033] hover:border-[#4A3426]'
                    }`}
                  >
                    <span>{lm.emoji}</span>
                    <span>{lm.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Detail Card */}
          <div
            data-taiwan-detail-card="true"
            className="rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2] p-4 space-y-2"
          >
            {activeLandmark ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1 rounded-full bg-[#FFE4E6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#9F1239]">
                      <MapPin className="h-3 w-3" />
                      <span>{activeRegion.name}地標</span>
                    </div>
                    <h4 className="mt-1 font-display text-lg font-extrabold text-[#4A3426]">
                      {activeLandmark.emoji} {activeLandmark.name}
                    </h4>
                    <div className="text-xs font-bold text-[#7C5D4A]">{activeLandmark.english}</div>
                  </div>
                  {onSpeakZh && (
                    <button
                      type="button"
                      onClick={() => onSpeakZh(`${activeLandmark.name}。${activeLandmark.fact}`)}
                      aria-label="朗讀地標介紹"
                      className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="text-sm font-bold text-[#4A3426] leading-relaxed">
                  {activeLandmark.fact}
                </p>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-display text-lg font-extrabold text-[#4A3426]">
                      {activeRegion.name}
                    </h4>
                    <div className="text-xs font-bold text-[#7C5D4A]">{activeRegion.english}</div>
                  </div>
                  {onSpeakZh && (
                    <button
                      type="button"
                      onClick={() =>
                        onSpeakZh(
                          `${activeRegion.name}，包含${activeRegion.cities}。${activeRegion.climateAndLandform}${activeRegion.highlight}`,
                        )
                      }
                      aria-label="朗讀區域介紹"
                      className="qv-btn inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#BAE6FD] bg-[#F0F9FF] text-[#0369A1]"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="text-xs font-extrabold text-[#0369A1]">
                  📍 縣市：{activeRegion.cities}
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#4A3426] leading-relaxed">
                  🌦️ 地形氣候：{activeRegion.climateAndLandform}
                </p>
                <p className="text-xs sm:text-sm font-bold text-[#5C4033] leading-relaxed">
                  ✨ 必考特色：{activeRegion.highlight}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Taiwan History Interactive Timeline Sorter ────────────────────────────────
export interface HistoryEraItem {
  id: 'prehistoric' | 'sail' | 'zheng' | 'qing' | 'japanese' | 'modern';
  order: number;
  name: string;
  period: string;
  emoji: string;
  color: string;
  clue: string;
}

export const TAIWAN_HISTORY_ERAS: readonly HistoryEraItem[] = [
  {
    id: 'prehistoric',
    order: 0,
    name: '史前台灣',
    period: '距今數萬年前～1624 年前',
    emoji: '🏺',
    color: '#D97706',
    clue: '長濱文化、卑南玉器與十三行鐵器，尚無文字紀錄。',
  },
  {
    id: 'sail',
    order: 1,
    name: '荷西大航海',
    period: '1624～1662 年',
    emoji: '⛵',
    color: '#2563EB',
    clue: '荷蘭建熱蘭遮城、西班牙建聖薩爾瓦多城，台灣躍上國際貿易舞台。',
  },
  {
    id: 'zheng',
    order: 2,
    name: '明鄭時期',
    period: '1662～1683 年',
    emoji: '🏛️',
    color: '#7C3AED',
    clue: '鄭成功驅荷建承天府，陳永華興建全台首座孔廟與推動屯田開墾。',
  },
  {
    id: 'qing',
    order: 3,
    name: '清領時期',
    period: '1683～1895 年',
    emoji: '🍵',
    color: '#059669',
    clue: '八堡圳與瑠公圳興築、開港通商盛產茶糖樟腦，劉銘傳建首條鐵路。',
  },
  {
    id: 'japanese',
    order: 4,
    name: '日治時期',
    period: '1895～1945 年',
    emoji: '🚂',
    color: '#EA580C',
    clue: '縱貫鐵路全線通車、嘉南大圳落成、推動現代衛生與公學校教育。',
  },
  {
    id: 'modern',
    order: 5,
    name: '戰後與民主台灣',
    period: '1945 年～現代',
    emoji: '🗳️',
    color: '#DB2777',
    clue: '十大建設與竹科經濟起飛、1987 年解嚴與 1996 年總統直選邁向民主！',
  },
];

// Deterministic non-sorted presentation order for the challenge deck
const INITIAL_SHUFFLED_ORDER: readonly HistoryEraItem['id'][] = [
  'qing',
  'prehistoric',
  'japanese',
  'sail',
  'modern',
  'zheng',
];

export interface InteractiveTaiwanTimelineSvgProps {
  onSpeakZh?: (text: string) => void;
}

export const InteractiveTaiwanTimelineSvg: React.FC<InteractiveTaiwanTimelineSvgProps> = ({
  onSpeakZh,
}) => {
  const uid = useId().replace(/:/g, '');
  const [placedIds, setPlacedIds] = useState<HistoryEraItem['id'][]>([]);
  const [feedback, setFeedback] = useState<string>(
    '👆 依照時間從「最早 → 最新」，依序點選下方歷史時期卡片排進時間軸！',
  );
  const [isFeedbackError, setIsFeedbackError] = useState(false);

  const eraMap = useMemo(
    () => new Map(TAIWAN_HISTORY_ERAS.map((e) => [e.id, e])),
    [],
  );
  const isCompleted = placedIds.length === TAIWAN_HISTORY_ERAS.length;
  const nextExpected = TAIWAN_HISTORY_ERAS[placedIds.length];

  const handlePickEra = (era: HistoryEraItem) => {
    if (isCompleted || placedIds.includes(era.id)) return;
    if (era.order === placedIds.length) {
      const nextPlaced = [...placedIds, era.id];
      setPlacedIds(nextPlaced);
      setIsFeedbackError(false);
      if (nextPlaced.length === TAIWAN_HISTORY_ERAS.length) {
        const msg = '🎉 太厲害了！你已經把台灣六大歷史時期從古至今全部排對囉！';
        setFeedback(msg);
        onSpeakZh?.('太厲害了！你把台灣六大歷史時期全部排對了！');
      } else {
        setFeedback(`✅ 正確！第 ${nextPlaced.length} 站是「${era.name}」（${era.period}）：${era.clue}`);
      }
    } else {
      setIsFeedbackError(true);
      setFeedback(
        `💡 再想想看！「${era.name}」比較晚出現喔～第 ${placedIds.length + 1} 站提示：${nextExpected.clue}`,
      );
    }
  };

  const handleReset = () => {
    setPlacedIds([]);
    setIsFeedbackError(false);
    setFeedback('👆 依照時間從「最早 → 最新」，依序點選下方歷史時期卡片排進時間軸！');
  };

  const riverGradId = `${uid}-river`;

  return (
    <div
      data-timeline-root="true"
      className="rounded-3xl border-2 border-[#E5DFD3] bg-[#FFFDF9] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2">
          <History className="h-5 w-5 text-[#7C3AED]" />
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[#4A3426]">
            ⏳ 台灣歷史時光軸排序挑戰
          </h3>
        </div>
        <button
          type="button"
          data-timeline-reset="true"
          onClick={handleReset}
          className="qv-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-[#E5DFD3] bg-white px-3 py-1.5 text-xs font-extrabold text-[#5C4033] hover:border-[#4A3426]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>重排挑戰</span>
        </button>
      </div>

      {/* Illustrated SVG River-of-Time */}
      <svg
        viewBox="0 0 560 132"
        role="img"
        aria-label="台灣六大歷史時期互動時間軸"
        className="w-full h-auto rounded-2xl border-2 border-[#E5DFD3] bg-[#FAF7F2]"
      >
        <defs>
          <linearGradient
            id={riverGradId}
            gradientUnits="userSpaceOnUse"
            x1="46"
            y1="56"
            x2="516"
            y2="56"
          >
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="50%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
        </defs>

        {/* Connecting arrow track */}
        <line
          x1="46"
          y1="56"
          x2="516"
          y2="56"
          stroke={`url(#${riverGradId})`}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <polygon points="528,56 512,48 512,64" fill="#DB2777" />

        {TAIWAN_HISTORY_ERAS.map((era, idx) => {
          const x = 52 + idx * 88;
          const filled = idx < placedIds.length;
          const isNext = idx === placedIds.length;
          return (
            <g key={era.id} transform={`translate(${x}, 56)`} data-timeline-slot={idx}>
              <circle
                cx="0"
                cy="0"
                r={filled ? 22 : 18}
                fill={filled ? era.color : isNext ? '#FEF3C7' : '#FFFFFF'}
                stroke="#4A3426"
                strokeWidth={isNext ? '3' : '2.2'}
              />
              <text
                x="0"
                y="6"
                textAnchor="middle"
                fontSize={filled ? '18' : '13'}
                fontWeight="900"
                fill={filled ? '#FFFFFF' : '#7C5D4A'}
              >
                {filled ? era.emoji : `${idx + 1}`}
              </text>
              <text
                x="0"
                y="42"
                textAnchor="middle"
                fontSize="11"
                fontWeight="900"
                fill={filled ? '#4A3426' : '#7C5D4A'}
              >
                {filled ? era.name : `第 ${idx + 1} 時期`}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Feedback Banner */}
      <div
        data-timeline-feedback="true"
        className={`rounded-2xl border-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold leading-relaxed ${
          isCompleted
            ? 'border-[#10B981] bg-[#ECFDF5] text-[#047857]'
            : isFeedbackError
              ? 'border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]'
              : 'border-[#DDD6FE] bg-[#F5F3FF] text-[#5B21B6]'
        }`}
      >
        {isCompleted && <Sparkles className="inline h-4 w-4 mr-1" />}
        {feedback}
      </div>

      {/* Shuffled Era Deck */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {INITIAL_SHUFFLED_ORDER.map((id) => {
          const era = eraMap.get(id)!;
          const placed = placedIds.includes(era.id);
          return (
            <button
              key={era.id}
              type="button"
              data-timeline-card={era.id}
              disabled={placed}
              onClick={() => handlePickEra(era)}
              className={`qv-btn min-h-[54px] rounded-2xl border-2 px-3 py-2.5 text-left transition-all ${
                placed
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857] opacity-75'
                  : 'border-[#4A3426] bg-white hover:bg-[#FFFBEB] text-[#4A3426] shadow-[0_3px_0_#E5DFD3]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-display text-sm font-extrabold">
                  {era.emoji} {era.name}
                </span>
                {placed && <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0" />}
              </div>
              <p className="mt-0.5 text-[11px] font-semibold text-[#7C5D4A] line-clamp-2">
                {era.clue}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

