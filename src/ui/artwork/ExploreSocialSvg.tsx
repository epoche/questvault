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
              <stop offset="0%" stopColor="#E6F5FC" />
              <stop offset="60%" stopColor="#CFEBF8" />
              <stop offset="100%" stopColor="#B8E1F4" />
            </linearGradient>
            <linearGradient id={landId} x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#A7E8B5" />
              <stop offset="52%" stopColor="#5EC47D" />
              <stop offset="100%" stopColor="#359A62" />
            </linearGradient>
          </defs>

          <rect x="8" y="8" width="344" height="194" rx="18" fill={`url(#${seaId})`} stroke="#93C5FD" strokeWidth="2" />

          {/* Subtle storybook ocean wave arcs */}
          <g fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.55">
            <path d="M 30 92 Q 38 88 46 92 Q 54 96 62 92" />
            <path d="M 278 46 Q 286 42 294 46 Q 302 50 310 46" />
            <path d="M 284 156 Q 292 152 300 156 Q 308 160 316 156" />
            <path d="M 48 162 Q 56 158 64 162" />
          </g>

          {/* Mini Compass top-left */}
          <g transform="translate(36, 38)">
            <circle cx="0" cy="0" r="14" fill="#FFFDF9" stroke="#5C4033" strokeWidth="1.5" />
            <polygon points="0,-10 3,0 -3,0" fill="#E11D48" />
            <polygon points="0,10 3,0 -3,0" fill="#A89A8C" />
            <text x="0" y="-16" textAnchor="middle" fontSize="9" fontWeight="900" fill="#4A3426">北 N</text>
          </g>

          {/* Outer Islands (Kinmen, Matsu, Penghu archipelago, Green Island, Orchid Island) */}
          <g>
            {/* Matsu */}
            <path d="M 112 36 Q 116 32 120 35 Q 118 40 113 39 Z" fill={region === 'islands' ? '#F59E0B' : '#65C983'} stroke="#4A3426" strokeWidth="1.1" />
            {/* Kinmen */}
            <path d="M 88 76 Q 94 72 99 75 Q 98 81 91 80 Z" fill={region === 'islands' ? '#F59E0B' : '#65C983'} stroke="#4A3426" strokeWidth="1.1" />
            {/* Penghu archipelago */}
            <circle cx="122" cy="111" r="4.2" fill={region === 'islands' ? '#F59E0B' : '#65C983'} stroke="#4A3426" strokeWidth="1.1" />
            <circle cx="117" cy="116" r="2.2" fill={region === 'islands' ? '#F59E0B' : '#65C983'} stroke="#4A3426" strokeWidth="0.9" />
            <circle cx="127" cy="117" r="2" fill={region === 'islands' ? '#F59E0B' : '#65C983'} stroke="#4A3426" strokeWidth="0.9" />
            {/* Green Island & Orchid Island */}
            <circle cx="232" cy="130" r="3.6" fill={region === 'islands' || region === 'east' ? '#F59E0B' : '#65C983'} stroke="#4A3426" strokeWidth="1.1" />
            <path d="M 237 149 Q 241 145 245 149 Q 243 155 238 153 Z" fill={region === 'islands' || region === 'east' ? '#F59E0B' : '#65C983'} stroke="#4A3426" strokeWidth="1.1" />
            {revealed && (
              <>
                <text x="82" y="79" textAnchor="end" fontSize="9.5" fontWeight="800" fill="#0369A1">金門</text>
                <text x="106" y="39" textAnchor="end" fontSize="9.5" fontWeight="800" fill="#0369A1">馬祖</text>
                <text x="122" y="102" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0369A1">澎湖</text>
                <text x="251" y="153" textAnchor="start" fontSize="9.5" fontWeight="800" fill="#0369A1">蘭嶼</text>
              </>
            )}
          </g>

          {/* Soft coastal water halo & authentic sculpted Taiwan Main Island silhouette */}
          <path
            d="M 192 25 C 200 26, 209 32, 214 39 C 216 43, 212 48, 214 55 C 217 64, 216 79, 213 94 C 210 109, 206 126, 198 142 C 194 150, 191 160, 188 168 C 185 170, 181 168, 179 162 C 175 152, 165 144, 158 133 C 151 122, 147 109, 149 95 C 151 82, 155 70, 162 57 C 169 44, 179 31, 192 25 Z"
            fill="#FFFFFF"
            opacity="0.45"
            transform="scale(1.04) translate(-7, -3.5)"
          />
          <path
            d="M 192 25 C 200 26, 209 32, 214 39 C 216 43, 212 48, 214 55 C 217 64, 216 79, 213 94 C 210 109, 206 126, 198 142 C 194 150, 191 160, 188 168 C 185 170, 181 168, 179 162 C 175 152, 165 144, 158 133 C 151 122, 147 109, 149 95 C 151 82, 155 70, 162 57 C 169 44, 179 31, 192 25 Z"
            fill={`url(#${landId})`}
            stroke="#4A3426"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Subtle painted mountain shading along eastern-central spine */}
          <path
            d="M 197 44 C 203 64, 203 92, 195 124 C 192 135, 188 144, 185 150 C 184 134, 186 106, 189 80 C 191 64, 193 52, 197 44 Z"
            fill="#2D6E49"
            opacity="0.22"
          />

          {/* Regional highlight overlay */}
          {region === 'north' && (
            <ellipse cx="192" cy="44" rx="18" ry="13" fill="#FDE047" fillOpacity="0.62" stroke="#CA8A04" strokeWidth="1.6" />
          )}
          {region === 'central' && (
            <ellipse cx="171" cy="88" rx="18" ry="17" fill="#FDE047" fillOpacity="0.62" stroke="#CA8A04" strokeWidth="1.6" />
          )}
          {region === 'south' && (
            <ellipse cx="174" cy="134" rx="17" ry="19" fill="#FDE047" fillOpacity="0.62" stroke="#CA8A04" strokeWidth="1.6" />
          )}
          {region === 'east' && (
            <ellipse cx="204" cy="96" rx="10" ry="33" fill="#FDE047" fillOpacity="0.62" stroke="#CA8A04" strokeWidth="1.6" />
          )}

          {/* Central Mountain Range storybook peak chevrons */}
          {(overlay === 'landforms' || overlay === 'position' || overlay === 'monsoon') && (
            <g fill="none" stroke="#6B4423" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M 192 56 L 197 48 L 202 56 M 189 76 L 195 66 L 201 76 M 187 98 L 193 88 L 199 98 M 184 120 L 190 110 L 196 120 M 181 140 L 186 132 L 191 140" />
            </g>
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
              <path d="M 272 56 L 230 78" stroke="#1D4ED8" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="224,81 235,81 230,71" fill="#1D4ED8" />
              <text x="276" y="64" textAnchor="start" fontSize="10" fontWeight="900" fill="#1D4ED8">
                {revealed ? '冬：東北季風' : '冬季風向 ?'}
              </text>
              <path d="M 102 162 L 142 138" stroke="#EA580C" strokeWidth="3.5" strokeLinecap="round" />
              <polygon points="148,134 137,135 142,145" fill="#EA580C" />
              <text x="24" y="136" textAnchor="start" fontSize="10" fontWeight="900" fill="#EA580C">
                {revealed ? '夏：西南季風' : '夏季風向 ?'}
              </text>
            </g>
          )}

          {/* Historical Ports / Sites with clean leader lines so labels never collide with coast */}
          {overlay === 'ports' && (
            <g>
              {[
                { x: 189, y: 34, name: '淡水・雞籠', lx: 158, ly: 50 },
                { x: 158, y: 88, name: '鹿港', lx: 144, ly: 92 },
                { x: 162, y: 132, name: '安平(台南)', lx: 148, ly: 137 },
              ].map((pt, idx) => (
                <g key={idx}>
                  <line x1={pt.x} y1={pt.y} x2={pt.lx + 3} y2={pt.ly - 3} stroke="#991B1B" strokeWidth="1.2" strokeDasharray="2 2" />
                  <circle cx={pt.x} cy={pt.y} r="4.2" fill="#DC2626" stroke="#FFFDF9" strokeWidth="1.5" />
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
                { x: 184, y: 34, name: '十三行・大坌坑', lx: 152, ly: 56, anchor: 'end' as const, line: true },
                { x: 193, y: 45, name: '圓山遺址（台北）', lx: 224, ly: 64, anchor: 'start' as const, line: true },
                { x: 206, y: 112, name: '長濱文化（台東）', lx: 226, ly: 108, anchor: 'start' as const, line: false },
                { x: 198, y: 136, name: '卑南遺址（台東）', lx: 248, ly: 136, anchor: 'start' as const, line: true },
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
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '特色 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'japanese-modern' && (
            <g data-social-visual="japanese-modern">
              {[
                { x: 74, icon: '🕒', title: '星期制守時', sub: '標準時間與時刻表', color: '#B45309' },
                { x: 180, icon: '🚰', title: '現代衛生', sub: '自來水與防疫觀念', color: '#0284C7' },
                { x: 286, icon: '🏫', title: '新式學校', sub: '公學校基礎教育', color: '#059669' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill={it.color}>
                    {it.title}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '制度 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'world-continents' && (
            <g data-social-visual="world-continents">
              <rect x="20" y="24" width="320" height="146" rx="14" fill="#DBEAFE" stroke="#60A5FA" strokeWidth="1.8" />
              {/* Stylized continents */}
              <path d="M 38 48 Q 74 38 92 64 Q 80 86 58 84 Q 36 74 38 48 Z" fill="#86EFAC" stroke="#4A3426" strokeWidth="1.4" />
              <path d="M 76 92 Q 96 92 98 118 Q 86 146 74 136 Q 68 112 76 92 Z" fill="#86EFAC" stroke="#4A3426" strokeWidth="1.4" />
              <path d="M 140 44 Q 170 38 180 58 Q 162 68 142 64 Z" fill="#FDE68A" stroke="#4A3426" strokeWidth="1.4" />
              <path d="M 146 72 Q 178 72 184 106 Q 168 134 152 124 Q 138 98 146 72 Z" fill="#FDBA74" stroke="#4A3426" strokeWidth="1.4" />
              <path d="M 184 40 Q 246 34 268 62 Q 254 92 214 90 Q 186 82 184 40 Z" fill="#A7F3D0" stroke="#4A3426" strokeWidth="1.4" />
              <path d="M 244 106 Q 278 102 284 126 Q 266 138 244 128 Z" fill="#FBCFE8" stroke="#4A3426" strokeWidth="1.4" />
              <rect x="92" y="152" width="176" height="10" rx="5" fill="#F8FAFC" stroke="#93C5FD" strokeWidth="1.2" />
              {/* Taiwan highlight pin in East Asia / West Pacific */}
              <circle cx="256" cy="82" r="5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
              <text x="64" y="68" textAnchor="middle" fontSize="9" fontWeight="900" fill="#14532D">北美洲</text>
              <text x="84" y="118" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#14532D">南美</text>
              <text x="160" y="56" textAnchor="middle" fontSize="9" fontWeight="900" fill="#92400E">歐洲</text>
              <text x="163" y="102" textAnchor="middle" fontSize="9" fontWeight="900" fill="#9A3412">非洲</text>
              <text x="220" y="66" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#065F46">亞洲</text>
              <text x="264" y="122" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#9D174D">大洋洲</text>
              <text x="304" y="88" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1D4ED8">太平洋</text>
              <text x="256" y="72" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#B91C1C">台灣</text>
            </g>
          )}

          {spec.mode === 'world-culture' && (
            <g data-social-visual="world-culture">
              {[
                { x: 74, icon: '🏡', title: '熱帶高腳屋', sub: '架高防潮通風', color: '#059669' },
                { x: 180, icon: '🏔️', title: '寒帶尖頂屋', sub: '利於積雪滑落', color: '#2563EB' },
                { x: 286, icon: '🌏', title: '多元尊重', sub: '欣賞差異破刻板', color: '#7C3AED' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill={it.color}>
                    {it.title}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '特色 = ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'media-literacy' && (
            <g data-social-visual="media-literacy">
              {[
                { x: 74, icon: '✋', title: '1. 停下來', sub: '不急著轉傳', color: '#DC2626' },
                { x: 180, icon: '🔎', title: '2. 看來源', sub: '確認作者官網', color: '#D97706' },
                { x: 286, icon: '✅', title: '3. 查事實', sub: '交叉比對媒體', color: '#059669' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill={it.color}>
                    {it.title}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '查證步驟 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'digital-safety' && (
            <g data-social-visual="digital-safety">
              {[
                { x: 74, icon: '🔒', title: '守住個資', sub: '不公開住址密碼', color: '#2563EB' },
                { x: 180, icon: '💬', title: '友善留言', sub: '拒絕網路霸凌', color: '#059669' },
                { x: 286, icon: '🛡️', title: '遇險求助', sub: '截圖告訴師長', color: '#7C3AED' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill={it.color}>
                    {it.title}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '網安原則 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'ai-copyright' && (
            <g data-social-visual="ai-copyright">
              {[
                { x: 74, icon: '©️', title: '尊重著作權', sub: '標明引用出處', color: '#0284C7' },
                { x: 180, icon: '🤖', title: '善用 AI 輔助', sub: '仍須核對事實', color: '#7C3AED' },
                { x: 286, icon: '🧠', title: '獨立思考', sub: '用自己的話寫', color: '#059669' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill={it.color}>
                    {it.title}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '數位素養 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'counties-parks' && (
            <g data-social-visual="counties-parks">
              {[
                { x: 74, icon: '🏙️', title: '六都直轄市', sub: '北新桃中南高', color: '#2563EB' },
                { x: 180, icon: '🏞️', title: '22 縣市與河川', sub: '濁水溪・高屏溪', color: '#0284C7' },
                { x: 286, icon: '⛰️', title: '9 座國家公園', sub: '玉山・太魯閣・墾丁', color: '#059669' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="10.5" fontWeight="900" fill={it.color}>
                    {it.title}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="8.8" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '台灣分區 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'industry-population' && (
            <g data-social-visual="industry-population">
              {[
                { x: 74, icon: '🌾', title: '一級產業', sub: '農林漁牧業', color: '#16A34A' },
                { x: 180, icon: '🏭', title: '二級產業', sub: '製造與營建業', color: '#D97706' },
                { x: 286, icon: '💻', title: '三級產業', sub: '服務・觀光・資訊', color: '#4F46E5' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill={it.color}>
                    {it.title}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '產業分類 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'history-turns' && (
            <g data-social-visual="history-turns">
              <line x1="40" y1="98" x2="320" y2="98" stroke="#5C4033" strokeWidth="3" />
              {[
                { x: 64, yr: '1874/1895', label: revealed ? '牡丹社・馬關' : '清末轉折', color: '#D97706' },
                { x: 144, yr: '1930', label: revealed ? '霧社事件' : '日治抗爭', color: '#DC2626' },
                { x: 224, yr: '1947/1953', label: revealed ? '二二八・土改' : '戰後重建', color: '#2563EB' },
                { x: 300, yr: '1987/1995', label: revealed ? '解嚴・健保' : '民主福利', color: '#059669' },
              ].map((n) => (
                <g key={n.x}>
                  <circle cx={n.x} cy="98" r="10" fill={n.color} stroke="#FFFFFF" strokeWidth="2.2" />
                  <text x={n.x} y="76" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#4A3426">{n.yr}</text>
                  <text x={n.x} y="126" textAnchor="middle" fontSize="9.5" fontWeight="900" fill={n.color}>{n.label}</text>
                </g>
              ))}
              <text x="180" y="42" textAnchor="middle" fontSize="11" fontWeight="900" fill="#4A3426">
                台灣近代歷史關鍵里程碑
              </text>
            </g>
          )}

          {spec.mode === 'civil-law-18' && (
            <g data-social-visual="civil-law-18">
              {[
                { x: 74, icon: '⚖️', title: '民法 18 歲', sub: '2023 新制成年', color: '#7C3AED' },
                { x: 180, icon: '🗳️', title: '投票 20 歲', sub: '憲法選舉權', color: '#2563EB' },
                { x: 286, icon: '🛒', title: '消保 7 日', sub: '網購猶豫期', color: '#059669' },
              ].map((it, idx) => (
                <g key={idx}>
                  <rect x={it.x - 48} y="44" width="96" height="106" rx="14" fill="#FFFFFF" stroke={it.color} strokeWidth="2" />
                  <text x={it.x} y="82" textAnchor="middle" fontSize="26">{it.icon}</text>
                  <text x={it.x} y="112" textAnchor="middle" fontSize="11" fontWeight="900" fill={it.color}>
                    {revealed ? it.title : `法治焦點 ${idx + 1}`}
                  </text>
                  <text x={it.x} y="134" textAnchor="middle" fontSize="9" fontWeight="800" fill="#5C4033">
                    {revealed ? it.sub : '權利與年齡 ?'}
                  </text>
                </g>
              ))}
            </g>
          )}

          {spec.mode === 'contour-econ' && (
            <g data-social-visual="contour-econ">
              {/* Left: Contour rings (west/甲 dense = steep, east/乙 sparse = gentle) */}
              <rect x="24" y="34" width="148" height="122" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.8" />
              <ellipse cx="98" cy="94" rx="54" ry="34" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
              <ellipse cx="90" cy="94" rx="34" ry="22" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.6" />
              <ellipse cx="82" cy="94" rx="15" ry="10" fill="#7DD3FC" stroke="#0369A1" strokeWidth="1.6" />
              <text x="36" y="97" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0369A1">甲</text>
              <text x="160" y="97" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0369A1">乙</text>
              <text x="36" y="110" textAnchor="middle" fontSize="8" fontWeight="800" fill="#64748B">西</text>
              <text x="160" y="110" textAnchor="middle" fontSize="8" fontWeight="800" fill="#64748B">東</text>
              <text x="98" y="50" textAnchor="middle" fontSize="10" fontWeight="900" fill="#0369A1">
                {revealed ? '等高線密＝陡・疏＝緩' : '觀察甲（西）乙（東）線距'}
              </text>
              <text x="98" y="146" textAnchor="middle" fontSize="9" fontWeight="800" fill="#4A3426">
                {revealed ? '甲（西側）較陡・乙（東側）較緩' : '哪一側坡度比較陡？'}
              </text>
              {/* Right: Opportunity cost & Supply/Demand */}
              <rect x="188" y="34" width="148" height="122" rx="12" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.8" />
              <text x="262" y="56" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#B45309">理財與選擇</text>
              <text x="262" y="88" textAnchor="middle" fontSize="22">⚖️ 💳</text>
              <text x="262" y="118" textAnchor="middle" fontSize="9.2" fontWeight="900" fill="#4A3426">
                {revealed ? '機會成本＝放棄最佳選項' : '資源有限須取捨'}
              </text>
              <text x="262" y="142" textAnchor="middle" fontSize="9" fontWeight="800" fill="#57534E">
                {revealed ? '供不應求漲價・數位記帳' : '供需與電子支付'}
              </text>
            </g>
          )}

          <SocialCaptionPill text={badgeText} y={190} bg="#FFFFFF" fg="#4C1D95" />
        </svg>
      );
    }
  }
};
