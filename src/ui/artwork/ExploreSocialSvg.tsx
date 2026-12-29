import React, { useId } from 'react';
import type { ExploreSocialVisualSpec } from '../../subjects/explore/exploreTypes';

export interface ExploreSocialSvgProps {
  spec: ExploreSocialVisualSpec;
  revealed?: boolean;
  className?: string;
}

const SocialCaptionPill: React.FC<{ text?: string; y?: number; bg?: string; fg?: string }> = ({
  text,
  y = 190,
  bg = '#FFFFFF',
  fg = '#1E3A8A',
}) => {
  if (!text) return null;
  const approxW = Math.min(334, Math.max(112, text.length * 12 + 24));
  return (
    <g>
      <rect
        x={180 - approxW / 2}
        y={y - 13}
        width={approxW}
        height={22}
        rx={11}
        fill={bg}
        stroke="#CBD5E1"
        strokeWidth={1.2}
      />
      <text
        x={180}
        y={y + 2}
        textAnchor="middle"
        fontSize={11}
        fontWeight={800}
        fill={fg}
      >
        {text}
      </text>
    </g>
  );
};

export const ExploreSocialSvg: React.FC<ExploreSocialSvgProps> = ({
  spec,
  revealed = false,
  className = '',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const badgeText = revealed ? (spec.answerLabel ?? spec.caption) : spec.caption;

  switch (spec.kind) {
    case 'taiwan-map': {
      const seaId = `${uid}-sea`;
      const landId = `${uid}-land`;
      const region = spec.highlightRegion ?? 'all';
      const overlay = spec.overlay ?? 'position';

      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`台灣地圖圖解：${spec.caption ?? overlay}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={seaId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
            <linearGradient id={landId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#86EFAC" />
              <stop offset="100%" stopColor="#22C55E" />
            </linearGradient>
          </defs>

          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${seaId})`} stroke="#7DD3FC" strokeWidth="2" />

          {/* Mini Compass top-left */}
          <g transform="translate(36, 36)">
            <circle cx="0" cy="0" r="14" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.6" />
            <polygon points="0,-10 3,0 -3,0" fill="#DC2626" />
            <polygon points="0,10 3,0 -3,0" fill="#94A3B8" />
            <text x="0" y="-16" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0369A1">北 N</text>
          </g>

          {/* Outer Islands (Kinmen, Matsu, Penghu, Green Island, Orchid Island) */}
          <g>
            {/* Matsu */}
            <circle cx="116" cy="36" r="4.5" fill={region === 'islands' ? '#F59E0B' : '#4ADE80'} stroke="#166534" strokeWidth="1.2" />
            {/* Kinmen */}
            <circle cx="94" cy="76" r="5" fill={region === 'islands' ? '#F59E0B' : '#4ADE80'} stroke="#166534" strokeWidth="1.2" />
            {/* Penghu */}
            <circle cx="122" cy="112" r="5.5" fill={region === 'islands' ? '#F59E0B' : '#4ADE80'} stroke="#166534" strokeWidth="1.2" />
            {/* Green Island & Orchid Island */}
            <circle cx="236" cy="128" r="4" fill={region === 'islands' || region === 'east' ? '#F59E0B' : '#4ADE80'} stroke="#166534" strokeWidth="1.2" />
            <circle cx="242" cy="150" r="4.5" fill={region === 'islands' || region === 'east' ? '#F59E0B' : '#4ADE80'} stroke="#166534" strokeWidth="1.2" />
            {revealed && (
              <>
                <text x="80" y="79" textAnchor="end" fontSize="9.5" fontWeight="800" fill="#0369A1">金門</text>
                <text x="108" y="39" textAnchor="end" fontSize="9.5" fontWeight="800" fill="#0369A1">馬祖</text>
                <text x="122" y="102" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0369A1">澎湖</text>
                <text x="252" y="153" textAnchor="start" fontSize="9.5" fontWeight="800" fill="#0369A1">蘭嶼</text>
              </>
            )}
          </g>

          {/* Taiwan Main Island (original clean sweet-potato silhouette) */}
          <path
            d="M 192 28 C 206 34, 214 48, 215 68 C 216 90, 212 114, 202 138 C 194 155, 188 166, 183 168 C 176 164, 168 148, 158 130 C 149 112, 146 92, 152 72 C 158 52, 174 34, 192 28 Z"
            fill={`url(#${landId})`}
            stroke="#166534"
            strokeWidth="2.4"
          />

          {/* Regional highlight overlay */}
          {region === 'north' && (
            <ellipse cx="188" cy="48" rx="18" ry="14" fill="#FDE047" fillOpacity="0.65" stroke="#CA8A04" strokeWidth="1.8" />
          )}
          {region === 'central' && (
            <ellipse cx="170" cy="86" rx="18" ry="18" fill="#FDE047" fillOpacity="0.65" stroke="#CA8A04" strokeWidth="1.8" />
          )}
          {region === 'south' && (
            <ellipse cx="174" cy="134" rx="18" ry="20" fill="#FDE047" fillOpacity="0.65" stroke="#CA8A04" strokeWidth="1.8" />
          )}
          {region === 'east' && (
            <ellipse cx="204" cy="96" rx="11" ry="34" fill="#FDE047" fillOpacity="0.65" stroke="#CA8A04" strokeWidth="1.8" />
          )}

          {/* Central Mountain Range ridge */}
          {(overlay === 'landforms' || overlay === 'position' || overlay === 'monsoon') && (
            <path
              d="M 198 46 L 194 64 L 200 82 L 192 102 L 196 122 L 187 146"
              fill="none"
              stroke="#78350F"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="4 3"
            />
          )}

          {/* Tropic of Cancer line */}
          {overlay === 'position' && (
            <g>
              <line x1="60" y1="112" x2="310" y2="112" stroke="#DC2626" strokeWidth="1.8" strokeDasharray="5 4" />
              <text x="314" y="108" textAnchor="end" fontSize="9.5" fontWeight="900" fill="#DC2626">
                {revealed ? '北回歸線 23.5°N' : '虛線 = ?'}
              </text>
              <text x="48" y="138" textAnchor="start" fontSize="10" fontWeight="900" fill="#0369A1">
                {revealed ? '西：台灣海峽' : '西側海域 ?'}
              </text>
              <text x="252" y="76" textAnchor="start" fontSize="10" fontWeight="900" fill="#0369A1">
                {revealed ? '東：太平洋' : '東側大洋 ?'}
              </text>
            </g>
          )}

          {/* Monsoon arrows (positioned cleanly below pinLabel y=18..40 & clear of arrow shafts) */}
          {overlay === 'monsoon' && (
            <g>
              {/* Winter NE Monsoon */}
              <path d="M 272 56 L 230 78" stroke="#1D4ED8" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="224,81 235,81 230,71" fill="#1D4ED8" />
              <text x="276" y="64" textAnchor="start" fontSize="10" fontWeight="900" fill="#1D4ED8">
                {revealed ? '冬：東北季風' : '冬季風向 ?'}
              </text>
              {/* Summer SW Monsoon */}
              <path d="M 102 162 L 142 138" stroke="#EA580C" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="148,134 137,135 142,145" fill="#EA580C" />
              <text x="24" y="136" textAnchor="start" fontSize="10" fontWeight="900" fill="#EA580C">
                {revealed ? '夏：西南季風' : '夏季風向 ?'}
              </text>
            </g>
          )}

          {/* Historical Ports / Sites (labels placed cleanly to the left of main island away from top-right pinLabel) */}
          {overlay === 'ports' && (
            <g>
              {[
                { x: 186, y: 38, name: '淡水・雞籠', lx: 174, ly: 42 },
                { x: 158, y: 88, name: '鹿港', lx: 146, ly: 92 },
                { x: 164, y: 132, name: '安平(台南)', lx: 152, ly: 136 },
              ].map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
                  <text
                    x={pt.lx}
                    y={pt.ly}
                    textAnchor="end"
                    fontSize="10"
                    fontWeight="900"
                    fill="#991B1B"
                  >
                    {revealed ? pt.name : `據點 ${idx + 1}`}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Landform / Indigenous / Specialty markers */}
          {overlay === 'landforms' && (
            <g>
              <text x="48" y="96" textAnchor="start" fontSize="10" fontWeight="900" fill="#166534">
                {revealed ? '西：平原與盆地' : '西部地形 ?'}
              </text>
              <text x="234" y="88" textAnchor="start" fontSize="10" fontWeight="900" fill="#78350F">
                {revealed ? '中東：高山縱谷' : '中央山脈 ?'}
              </text>
            </g>
          )}

          {overlay === 'indigenous' && (
            <g>
              <text x="236" y="64" textAnchor="start" fontSize="10" fontWeight="900" fill="#7C3AED">
                {revealed ? '官方認定 16 族' : '多元原住民族'}
              </text>
              <text x="236" y="84" textAnchor="start" fontSize="9.5" fontWeight="800" fill="#5B21B6">
                {revealed ? '山海共生・語言祭典' : '山海共生・各有特色'}
              </text>
            </g>
          )}

          {overlay === 'specialties' && (
            <g>
              <text x="234" y="54" textAnchor="start" fontSize="10" fontWeight="900" fill="#15803D">
                {revealed ? '北：茶葉與丘陵' : '北部特產 ?'}
              </text>
              <text x="234" y="96" textAnchor="start" fontSize="10" fontWeight="900" fill="#B45309">
                {revealed ? '東：好米與釋迦' : '東部特產 ?'}
              </text>
              <text x="44" y="138" textAnchor="start" fontSize="10" fontWeight="900" fill="#C2410C">
                {revealed ? '南：蔗糖與熱帶水果' : '南部特產 ?'}
              </text>
            </g>
          )}

          {overlay === 'prehistoric' && (
            <g data-social-visual="prehistoric-map">
              {[
                { x: 180, y: 36, name: '十三行・大坌坑', lx: 158, ly: 58, anchor: 'end' as const, line: true },
                { x: 192, y: 46, name: '圓山遺址（台北）', lx: 224, ly: 64, anchor: 'start' as const, line: true },
                { x: 205, y: 112, name: '長濱文化（台東）', lx: 224, ly: 106, anchor: 'start' as const, line: false },
                { x: 198, y: 136, name: '卑南遺址（台東）', lx: 252, ly: 134, anchor: 'start' as const, line: true },
              ].map((site, idx) => (
                <g key={idx}>
                  {site.line && (
                    <line
                      x1={site.x}
                      y1={site.y}
                      x2={site.anchor === 'end' ? site.lx + 3 : site.lx - 3}
                      y2={site.ly - 3}
                      stroke="#D97706"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                  )}
                  <circle cx={site.x} cy={site.y} r="5" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.6" />
                  <text
                    x={site.lx}
                    y={site.ly}
                    textAnchor={site.anchor}
                    fontSize="9.5"
                    fontWeight="900"
                    fill="#92400E"
                  >
                    {revealed ? site.name : `史前遺址 ${idx + 1}`}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.pinLabel && revealed && (() => {
            const pinW = Math.min(144, Math.max(108, Math.round(spec.pinLabel.length * 10.5 + 24)));
            const pinX = 344 - pinW;
            return (
              <g>
                <rect x={pinX} y="16" width={pinW} height="22" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
                <text x={pinX + pinW / 2} y="31" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#92400E">
                  📍 {spec.pinLabel}
                </text>
              </g>
            );
          })()}

          <SocialCaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#0369A1" />
        </svg>
      );
    }

    case 'compass-map': {
      const bgId = `${uid}-cmp-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`地圖與社區方位圖：${spec.caption ?? spec.mode}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEFCE8" />
              <stop offset="100%" stopColor="#ECFDF5" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#BBF7D0" strokeWidth="2" />

          {spec.mode === 'compass' && (
            <g>
              {/* 3x3 Community Map Grid with School at center */}
              <rect x="134" y="68" width="92" height="44" rx="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
              <text x="180" y="95" textAnchor="middle" fontSize="12" fontWeight="900" fill="#1E3A8A">🏫 學校</text>

              {/* North: Park */}
              <rect x="134" y="20" width="92" height="34" rx="8" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.8" />
              <text x="180" y="42" textAnchor="middle" fontSize="11" fontWeight="900" fill="#166534">🌳 公園</text>

              {/* South: Library */}
              <rect x="134" y="126" width="92" height="34" rx="8" fill="#FCE7F3" stroke="#DB2777" strokeWidth="1.8" />
              <text x="180" y="148" textAnchor="middle" fontSize="11" fontWeight="900" fill="#9D174D">📚 圖書館</text>

              {/* West: Hospital */}
              <rect x="28" y="72" width="88" height="36" rx="8" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.8" />
              <text x="72" y="95" textAnchor="middle" fontSize="11" fontWeight="900" fill="#991B1B">🏥 醫院</text>

              {/* East: Station */}
              <rect x="244" y="72" width="88" height="36" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
              <text x="288" y="95" textAnchor="middle" fontSize="11" fontWeight="900" fill="#92400E">🚆 車站</text>

              {/* Top-left compass rose */}
              <g transform="translate(54, 38)">
                <circle cx="0" cy="0" r="15" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
                <polygon points="0,-11 3,0 -3,0" fill="#DC2626" />
                <polygon points="0,11 3,0 -3,0" fill="#94A3B8" />
                <text x="0" y="-17" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#DC2626">北 N</text>
              </g>
            </g>
          )}

          {spec.mode === 'legend' && (
            <g>
              {[
                { x: 34, y: 42, sym: '✚', label: '醫院' },
                { x: 192, y: 42, sym: '📮', label: '郵局' },
                { x: 34, y: 104, sym: '🏫', label: '學校' },
                { x: 192, y: 104, sym: '🚆', label: '火車站' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x} y={it.y} width="134" height="46" rx="12" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
                  <text x={it.x + 28} y={it.y + 30} textAnchor="middle" fontSize="20" fill="#DC2626">{it.sym}</text>
                  <text x={it.x + 86} y={it.y + 28} textAnchor="middle" fontSize="12" fontWeight="900" fill="#1E293B">
                    {revealed ? it.label : '? = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'scale' && (
            <g>
              <text x="180" y="54" textAnchor="middle" fontSize="12" fontWeight="900" fill="#1E3A8A">
                地圖圖示比例尺（每 1 格 = 100 公尺）
              </text>
              {/* Scale bar */}
              <rect x="60" y="76" width="80" height="18" fill="#1E293B" stroke="#1E293B" strokeWidth="2" />
              <rect x="140" y="76" width="80" height="18" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <rect x="220" y="76" width="80" height="18" fill="#1E293B" stroke="#1E293B" strokeWidth="2" />
              <text x="60" y="114" textAnchor="middle" fontSize="11" fontWeight="900" fill="#334155">0</text>
              <text x="140" y="114" textAnchor="middle" fontSize="11" fontWeight="900" fill="#334155">100m</text>
              <text x="220" y="114" textAnchor="middle" fontSize="11" fontWeight="900" fill="#334155">
                {revealed ? '200m' : '?'}
              </text>
              <text x="300" y="114" textAnchor="middle" fontSize="11" fontWeight="900" fill="#334155">
                {revealed ? '300m' : '?'}
              </text>
              <text x="180" y="148" textAnchor="middle" fontSize="12" fontWeight="900" fill={revealed ? '#059669' : '#475569'}>
                {revealed ? '地圖距離 × 比例尺 = 實際距離' : '地圖上 3 格實際距離 = ?'}
              </text>
            </g>
          )}

          {(spec.mode === 'neighborhood' || spec.mode === 'old-street') && (
            <g>
              {(spec.mode === 'neighborhood'
                ? [
                    { x: 64, icon: '🚓', label: '派出所' },
                    { x: 142, icon: '🚒', label: '消防隊' },
                    { x: 220, icon: '🏥', label: '診所醫院' },
                    { x: 296, icon: '📮', label: '郵局' },
                  ]
                : [
                    { x: 64, icon: '🏮', label: '老街古蹟' },
                    { x: 142, icon: '🚂', label: '蒸汽火車' },
                    { x: 220, icon: '🚇', label: '捷運' },
                    { x: 296, icon: '🚄', label: '台灣高鐵' },
                  ]
              ).map((item, idx) => (
                <g key={idx}>
                  <rect x={item.x - 34} y="52" width="68" height="92" rx="14" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
                  <text x={item.x} y="92" textAnchor="middle" fontSize="24">{item.icon}</text>
                  <text x={item.x} y="126" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E293B">
                    {revealed ? item.label : '設施 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          <SocialCaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#166534" />
        </svg>
      );
    }

    case 'history-timeline': {
      const bgId = `${uid}-hist-bg`;
      const eras: {
        id: 'prehistoric' | 'sail' | 'qing' | 'japanese' | 'modern';
        x: number;
        short: string;
        year: string;
        color: string;
      }[] = [
        { id: 'prehistoric', x: 46, short: '史前', year: '原住民先民', color: '#16A34A' },
        { id: 'sail', x: 113, short: '大航海', year: '荷西・鄭氏', color: '#2563EB' },
        { id: 'qing', x: 180, short: '清帝國', year: '開港茶糖', color: '#D97706' },
        { id: 'japanese', x: 247, short: '日治', year: '縱貫鐵路', color: '#7C3AED' },
        { id: 'modern', x: 314, short: '現代', year: '民主台灣', color: '#DB2777' },
      ];

      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`台灣歷史時間軸：${spec.caption ?? spec.highlightEra}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="100%" stopColor="#FDF2F8" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#FDE68A" strokeWidth="2" />

          <text x="180" y="34" textAnchor="middle" fontSize="12" fontWeight="900" fill="#78350F">
            台灣五大時期歷史時間軸
          </text>

          {/* Horizontal timeline bar */}
          <line x1="36" y1="92" x2="324" y2="92" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />

          {eras.map((era, idx) => {
            const isHl = spec.highlightEra === era.id;
            // Anti-spoiler: hide all era names before answering so chronological order questions are never spoiled
            const hideLabel = !revealed;
            return (
              <g key={era.id}>
                <circle
                  cx={era.x}
                  cy="92"
                  r={isHl ? 17 : 12}
                  fill={isHl ? era.color : '#FFFFFF'}
                  stroke={era.color}
                  strokeWidth={isHl ? 3.5 : 2.5}
                />
                <text
                  x={era.x}
                  y="96"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="900"
                  fill={isHl ? '#FFFFFF' : era.color}
                >
                  {idx + 1}
                </text>
                <text
                  x={era.x}
                  y="64"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="900"
                  fill={isHl ? era.color : '#44403C'}
                >
                  {hideLabel ? '？時期' : era.short}
                </text>
                <text
                  x={era.x}
                  y="132"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="800"
                  fill="#57534E"
                >
                  {hideLabel ? '？' : era.year}
                </text>
              </g>
            );
          })}

          <SocialCaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#92400E" />
        </svg>
      );
    }

    case 'civic-diagram': {
      const bgId = `${uid}-civ-bg`;
      return (
        <svg
          viewBox="0 0 360 210"
          role="img"
          aria-label={`生活公民與防災圖解：${spec.caption ?? spec.mode}`}
          className={`w-full h-auto max-h-[210px] select-none ${className}`}
        >
          <defs>
            <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F3FF" />
              <stop offset="100%" stopColor="#EFF6FF" />
            </linearGradient>
          </defs>
          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${bgId})`} stroke="#DDD6FE" strokeWidth="2" />

          {spec.mode === 'needs-wants' && (
            <g>
              {/* Balance scale comparing Needs vs Wants */}
              <polygon points="180,118 164,154 196,154" fill="#64748B" />
              <line x1="76" y1="112" x2="284" y2="112" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
              <rect x="46" y="48" width="108" height="54" rx="12" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
              <text x="100" y="72" textAnchor="middle" fontSize="13" fontWeight="900" fill="#166534">
                {revealed ? '需要 Needs' : '左盤 A'}
              </text>
              <text x="100" y="92" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#15803D">
                水・食物・課本
              </text>

              <rect x="206" y="48" width="108" height="54" rx="12" fill="#FCE7F3" stroke="#DB2777" strokeWidth="2" />
              <text x="260" y="72" textAnchor="middle" fontSize="13" fontWeight="900" fill="#9D174D">
                {revealed ? '想要 Wants' : '右盤 B'}
              </text>
              <text x="260" y="92" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#BE185D">
                限量玩具・零食
              </text>
            </g>
          )}

          {spec.mode === 'democracy-vote' && (
            <g>
              {[
                { x: 64, icon: '💬', label: '理性討論' },
                { x: 180, icon: '🗳️', label: revealed ? '多數決投票' : '表決方式 ?' },
                { x: 296, icon: '🤝', label: revealed ? '尊重少數' : '共同遵守 ?' },
              ].map((st, idx) => (
                <g key={idx}>
                  {idx > 0 && <path d={`M ${st.x - 68} 92 L ${st.x - 44} 92`} stroke="#7C3AED" strokeWidth="3.5" />}
                  <rect x={st.x - 40} y="48" width="80" height="88" rx="14" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2.2" />
                  <text x={st.x} y="88" textAnchor="middle" fontSize="26">{st.icon}</text>
                  <text x={st.x} y="122" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#5B21B6">
                    {st.label}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'disaster-kit' && (
            <g>
              {/* Emergency Go-Bag + 3 Earthquake Steps */}
              {[
                { x: 68, icon: '💧', label: '飲用水乾糧' },
                { x: 180, icon: '🔦', label: '手電筒哨子' },
                { x: 292, icon: '🩹', label: '急救藥品' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 44} y="42" width="88" height="84" rx="14" fill="#FFFFFF" stroke="#DC2626" strokeWidth="2" />
                  <text x={it.x} y="80" textAnchor="middle" fontSize="26">
                    {revealed ? it.icon : '❓'}
                  </text>
                  <text x={it.x} y="110" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#991B1B">
                    {revealed ? it.label : '防災物品 ?'}
                  </text>
                </g>
              ))}
              <text x="180" y="152" textAnchor="middle" fontSize="12" fontWeight="900" fill="#B91C1C">
                {revealed ? '地震保命 3 步驟：趴下・掩護・穩住' : '地震發生時保命步驟 = ?'}
              </text>
            </g>
          )}

          {spec.mode === 'eco-3r' && (
            <g>
              {[
                { x: 74, icon: '🛍️', label: '自備環保袋' },
                { x: 180, icon: '♻️', label: '資源分類回收' },
                { x: 286, icon: '💡', label: '隨手關燈省水' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 44} y="46" width="88" height="92" rx="14" fill="#FFFFFF" stroke="#059669" strokeWidth="2" />
                  <text x={it.x} y="90" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="124" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#065F46">
                    {revealed ? it.label : '環保行動 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {(spec.mode === 'family' || spec.mode === 'school-rules') && (
            <g>
              {(spec.mode === 'family'
                ? [
                    { x: 74, icon: '🏠', label: '分工合作' },
                    { x: 180, icon: '💬', label: '耐心傾聽' },
                    { x: 286, icon: '❤️', label: '互相感謝' },
                  ]
                : [
                    { x: 74, icon: '🚶', label: '走廊慢行' },
                    { x: 180, icon: '🙋', label: '舉手發言' },
                    { x: 286, icon: '🧹', label: '一起整潔' },
                  ]
              ).map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 44} y="46" width="88" height="92" rx="14" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2" />
                  <text x={it.x} y="90" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="124" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E3A8A">
                    {revealed ? it.label : '好習慣 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'five-powers' && (
            <g data-social-visual="five-powers">
              <rect x="96" y="22" width="168" height="28" rx="10" fill="#4C1D95" />
              <text x="180" y="40" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#FFFFFF">
                中華民國憲法（根本大法）
              </text>
              {[
                { x: 48, name: '行政', duty: '執行政策', color: '#2563EB' },
                { x: 114, name: '立法', duty: '制定法律', color: '#059669' },
                { x: 180, name: '司法', duty: '公平審判', color: '#D97706' },
                { x: 246, name: '考試', duty: '選拔人才', color: '#7C3AED' },
                { x: 312, name: '監察', duty: '監督政府', color: '#DC2626' },
              ].map((p, idx) => (
                <g key={idx}>
                  <line x1="180" y1="50" x2={p.x} y2="72" stroke="#94A3B8" strokeWidth="1.6" />
                  <rect x={p.x - 28} y="72" width="56" height="82" rx="10" fill="#FFFFFF" stroke={p.color} strokeWidth="2" />
                  <text x={p.x} y="102" textAnchor="middle" fontSize="11.5" fontWeight="900" fill={p.color}>
                    {p.name}
                  </text>
                  <text x={p.x} y="132" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#334155">
                    {revealed ? p.duty : '職權 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'crc-rights' && (
            <g data-social-visual="crc-rights">
              <text x="180" y="34" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#6D28D9">
                聯合國兒童權利公約（CRC）四大權利
              </text>
              {[
                { x: 98, y: 52, icon: '🩺', title: '生存權', sub: '健康成長' },
                { x: 262, y: 52, icon: '🛡️', title: '受保護權', sub: '遠離傷害' },
                { x: 98, y: 112, icon: '📚', title: '發展權', sub: '受教遊戲' },
                { x: 262, y: 112, icon: '🗣️', title: '表意參與權', sub: '說出想法' },
              ].map((r, idx) => (
                <g key={idx}>
                  <rect x={r.x - 74} y={r.y} width="148" height="48" rx="12" fill="#FFFFFF" stroke="#8B5CF6" strokeWidth="2" />
                  <text x={r.x - 48} y={r.y + 30} textAnchor="middle" fontSize="20">{r.icon}</text>
                  <text x={r.x + 12} y={r.y + 22} textAnchor="middle" fontSize="11" fontWeight="900" fill="#4C1D95">
                    {revealed ? r.title : `權利 ${idx + 1} ?`}
                  </text>
                  <text x={r.x + 12} y={r.y + 39} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#6D28D9">
                    {r.sub}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'qing-beliefs' && (
            <g data-social-visual="qing-beliefs">
              {[
                { x: 74, icon: '🌊', title: '水利水圳', sub: '八堡圳・瑠公圳', color: '#0284C7' },
                { x: 180, icon: '🏮', title: '多元信仰', sub: '媽祖・土地公・義民爺', color: '#DC2626' },
                { x: 286, icon: '🤝', title: '族群交流', sub: '拓墾聚落與合作', color: '#D97706' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill={it.color}>
                    {it.title}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#475569">
                    {revealed ? it.sub : '特色 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          <SocialCaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#4C1D95" />
        </svg>
      );
    }
  }
};
