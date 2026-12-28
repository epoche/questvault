import React, { useId } from 'react';
import type { Learning14DayTrend } from '../../core/analytics';

interface ParentTrendSvgProps {
  trend: Learning14DayTrend;
}

/**
 * Pure original, zero-dependency SVG chart showing 14-day daily completed runs (bars)
 * and daily average accuracy % (smooth line + dots), with full useId() isolation.
 */
export const ParentTrendSvg: React.FC<ParentTrendSvgProps> = ({ trend }) => {
  const uid = useId().replace(/:/g, '');
  const width = 640;
  const height = 224;
  const padLeft = 42;
  const padRight = 40;
  const padTop = 32;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const days = trend.days;
  const count = Math.max(1, days.length);
  const slotW = plotW / count;
  const barW = Math.min(24, slotW * 0.56);
  const maxRuns = Math.max(3, trend.maxDailyRuns);

  const accPoints: { x: number; y: number; pct: number; idx: number }[] = [];
  days.forEach((d, idx) => {
    if (d.avgAccuracyPct !== null) {
      const cx = padLeft + slotW * (idx + 0.5);
      const cy = padTop + plotH * (1 - d.avgAccuracyPct / 100);
      accPoints.push({ x: cx, y: cy, pct: d.avgAccuracyPct, idx });
    }
  });

  const linePath = accPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto select-none"
      role="img"
      aria-label={`14-day learning trend: ${trend.totalRuns14d} quests across ${trend.activeDays14d} active days`}
    >
      <defs>
        <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>

      {/* Chart Background */}
      <rect
        x="2"
        y="2"
        width={width - 4}
        height={height - 4}
        rx="18"
        fill="#FFFFFF"
        stroke="#E5DFD3"
        strokeWidth="1.6"
      />

      {/* Legend (top-right, cleanly inside padTop) */}
      <g transform={`translate(${width - 236}, 16)`}>
        <rect x="0" y="-7" width="11" height="11" rx="3" fill={`url(#${uid}-bar)`} />
        <text x="16" y="2" fontSize="10.5" fontWeight="800" fill="#44403C">
          每日闖關數
        </text>
        <circle cx="96" cy="-1.5" r="4" fill="#059669" />
        <line x1="87" y1="-1.5" x2="105" y2="-1.5" stroke="#059669" strokeWidth="2.4" />
        <text x="111" y="2" fontSize="10.5" fontWeight="800" fill="#047857">
          平均正確率 (%)
        </text>
      </g>

      {/* Horizontal Gridlines (0%, 50%, 100%) */}
      {[0, 50, 100].map((pct) => {
        const y = padTop + plotH * (1 - pct / 100);
        return (
          <g key={pct}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke={pct === 0 ? '#CBD5E1' : '#F1F5F9'}
              strokeWidth={pct === 0 ? 1.6 : 1.2}
              strokeDasharray={pct === 0 ? undefined : '4 4'}
            />
            <text
              x={width - padRight + 6}
              y={y + 3.5}
              fontSize="9.5"
              fontWeight="800"
              fill="#059669"
            >
              {pct}%
            </text>
          </g>
        );
      })}

      {/* Left Y-axis ticks (0 and maxRuns, aligned to barMaxH) */}
      <text
        x={padLeft - 8}
        y={padTop + 18 + 4}
        textAnchor="end"
        fontSize="9.5"
        fontWeight="800"
        fill="#2563EB"
      >
        {maxRuns}關
      </text>
      <text x={padLeft - 8} y={padTop + plotH + 4} textAnchor="end" fontSize="9.5" fontWeight="800" fill="#78716C">
        0
      </text>

      {/* Daily Run Bars */}
      {days.map((d, idx) => {
        const cx = padLeft + slotW * (idx + 0.5);
        const barMaxH = plotH - 18;
        const barH = d.runs > 0 ? Math.max(8, (d.runs / maxRuns) * barMaxH) : 0;
        const barY = padTop + plotH - barH;
        const accY =
          d.avgAccuracyPct !== null ? padTop + plotH * (1 - d.avgAccuracyPct / 100) : null;
        const labelAboveY = barY - 5;
        const collidesWithDot = accY !== null && Math.abs(labelAboveY - accY) < 15;
        const placeInsideBar = collidesWithDot && barH >= 20;
        const showLabel = idx === days.length - 1 || idx % 2 === 1;
        return (
          <g key={d.dateKey}>
            {d.runs > 0 ? (
              <>
                <rect
                  x={cx - barW / 2}
                  y={barY}
                  width={barW}
                  height={barH}
                  rx="6"
                  fill={`url(#${uid}-bar)`}
                  opacity="0.88"
                />
                <text
                  x={cx}
                  y={placeInsideBar ? padTop + plotH - 6 : labelAboveY}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="900"
                  fill={placeInsideBar ? '#FFFFFF' : '#1D4ED8'}
                >
                  {d.runs}
                </text>
              </>
            ) : (
              <rect
                x={cx - barW / 2}
                y={padTop + plotH - 3}
                width={barW}
                height="3"
                rx="1.5"
                fill="#E7E5E4"
              />
            )}

            {showLabel && (
              <text
                x={cx}
                y={height - 14}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={idx === days.length - 1 ? '900' : '700'}
                fill={idx === days.length - 1 ? '#1C1917' : '#78716C'}
              >
                {idx === days.length - 1 ? '今天' : d.shortLabel}
              </text>
            )}
          </g>
        );
      })}

      {/* Accuracy Polyline + Dots */}
      {accPoints.length >= 2 && (
        <path
          d={linePath}
          fill="none"
          stroke="#059669"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {accPoints.map((pt) => (
        <g key={`acc-${pt.idx}`}>
          <circle
            cx={pt.x}
            cy={pt.y}
            r="4.5"
            fill="#FFFFFF"
            stroke="#059669"
            strokeWidth="2.5"
          />
        </g>
      ))}

      {/* Empty-state friendly callout */}
      {trend.totalRuns14d === 0 && (
        <text
          x={width / 2}
          y={padTop + plotH / 2 + 4}
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="800"
          fill="#78716C"
        >
          近 14 天尚無闖關紀錄，完成第 1 關後這裡會自動畫出成長曲線！
        </text>
      )}
    </svg>
  );
};

interface FlexibleTrendSvgProps {
  trend: import('../../core/learningTrends').FlexibleLearningTrend;
}

/**
 * Flexible period SVG chart supporting Day / Week / Month auto-bucketing and
 * QuestVault / OneStudy+ / Combined stacked bars + smooth accuracy/score curve,
 * with strict React useId() gradient isolation.
 */
export const FlexibleTrendSvg: React.FC<FlexibleTrendSvgProps> = ({ trend }) => {
  const uid = useId().replace(/:/g, '');
  const width = 680;
  const height = 240;
  const padLeft = 44;
  const padRight = 42;
  const padTop = 36;
  const padBottom = 40;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const buckets = trend.buckets;
  const count = Math.max(1, buckets.length);
  const slotW = plotW / count;
  const barW = Math.min(28, Math.max(8, slotW * 0.58));
  const maxVal = Math.max(3, trend.maxBucketCount);

  const linePoints: { x: number; y: number; pct: number; idx: number }[] = [];
  buckets.forEach((b, idx) => {
    if (b.linePct !== null) {
      const cx = padLeft + slotW * (idx + 0.5);
      const cy = padTop + plotH * (1 - b.linePct / 100);
      linePoints.push({ x: cx, y: cy, pct: b.linePct, idx });
    }
  });

  const linePath = linePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const primaryLegend =
    trend.scope === 'onestudy'
      ? '觀看＋語音回報'
      : trend.scope === 'combined'
        ? 'QuestVault 闖關'
        : 'QuestVault 闖關';
  const secondaryLegend =
    trend.scope === 'onestudy'
      ? '3 天延遲驗收'
      : trend.scope === 'combined'
        ? 'OneStudy+ 學習'
        : null;
  const unitSuffix = trend.scope === 'onestudy' ? '堂' : '次';
  const hasAnyInRange = buckets.some((b) => b.primaryCount > 0);
  const labelStep = count > 16 ? 3 : count > 10 ? 2 : 1;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto select-none"
      role="img"
      data-trend-chart="flexible"
      data-trend-scope={trend.scope}
      aria-label={`${trend.startDate} 至 ${trend.endDate} 學習趨勢圖（共 ${trend.activeDays} 個活躍日）`}
    >
      <defs>
        <linearGradient id={`${uid}-primary`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={trend.scope === 'onestudy' ? '#F472B6' : '#60A5FA'} />
          <stop offset="100%" stopColor={trend.scope === 'onestudy' ? '#DB2777' : '#2563EB'} />
        </linearGradient>
        <linearGradient id={`${uid}-secondary`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={trend.scope === 'onestudy' ? '#A78BFA' : '#F472B6'} />
          <stop offset="100%" stopColor={trend.scope === 'onestudy' ? '#7C3AED' : '#DB2777'} />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width={width - 4}
        height={height - 4}
        rx="18"
        fill="#FFFFFF"
        stroke="#E5DFD3"
        strokeWidth="1.6"
      />

      {/* Legend */}
      <g transform={`translate(${secondaryLegend ? width - 388 : width - 252}, 18)`}>
        <rect x="0" y="-7" width="11" height="11" rx="3" fill={`url(#${uid}-primary)`} />
        <text x="15" y="2" fontSize="10.5" fontWeight="800" fill="#44403C">
          {primaryLegend}
        </text>
        {secondaryLegend && (
          <g transform="translate(116, 0)">
            <rect x="0" y="-7" width="11" height="11" rx="3" fill={`url(#${uid}-secondary)`} />
            <text x="15" y="2" fontSize="10.5" fontWeight="800" fill="#44403C">
              {secondaryLegend}
            </text>
          </g>
        )}
        <g transform={`translate(${secondaryLegend ? 236 : 112}, 0)`}>
          <circle cx="9" cy="-1.5" r="4" fill="#059669" />
          <line x1="0" y1="-1.5" x2="18" y2="-1.5" stroke="#059669" strokeWidth="2.4" />
          <text x="24" y="2" fontSize="10.5" fontWeight="800" fill="#047857">
            {trend.lineMetricLabelZh}
          </text>
        </g>
      </g>

      {/* Horizontal Gridlines (0%, 50%, 100%) */}
      {[0, 50, 100].map((pct) => {
        const y = padTop + plotH * (1 - pct / 100);
        return (
          <g key={pct}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke={pct === 0 ? '#CBD5E1' : '#F1F5F9'}
              strokeWidth={pct === 0 ? 1.6 : 1.2}
              strokeDasharray={pct === 0 ? undefined : '4 4'}
            />
            <text
              x={width - padRight + 6}
              y={y + 3.5}
              fontSize="9.5"
              fontWeight="800"
              fill="#059669"
            >
              {pct}%
            </text>
          </g>
        );
      })}

      {/* Left Y-axis ticks */}
      <text
        x={padLeft - 8}
        y={padTop + 18 + 4}
        textAnchor="end"
        fontSize="9.5"
        fontWeight="800"
        fill={trend.scope === 'onestudy' ? '#BE185D' : '#2563EB'}
      >
        {maxVal}
        {unitSuffix}
      </text>
      <text
        x={padLeft - 8}
        y={padTop + plotH + 4}
        textAnchor="end"
        fontSize="9.5"
        fontWeight="800"
        fill="#78716C"
      >
        0
      </text>

      {/* Period Bars */}
      {buckets.map((b, idx) => {
        const cx = padLeft + slotW * (idx + 0.5);
        const barMaxH = plotH - 18;
        const totalH = b.primaryCount > 0 ? Math.max(8, (b.primaryCount / maxVal) * barMaxH) : 0;
        const secRatio =
          b.primaryCount > 0 ? Math.min(1, Math.max(0, b.secondaryCount / b.primaryCount)) : 0;
        const secH = totalH > 0 && b.secondaryCount > 0 ? Math.max(4, totalH * secRatio) : 0;
        const baseH = Math.max(0, totalH - secH);
        const barTopY = padTop + plotH - totalH;
        const baseY = padTop + plotH - baseH;
        const lineY = b.linePct !== null ? padTop + plotH * (1 - b.linePct / 100) : null;
        const labelAboveY = barTopY - 5;
        const collidesWithDot = lineY !== null && Math.abs(labelAboveY - lineY) < 15;
        const placeInsideBar = collidesWithDot && totalH >= 20;
        const showLabel = idx === buckets.length - 1 || idx % labelStep === 0;

        return (
          <g key={b.key}>
            <title>
              {`${b.rangeLabel}：共 ${b.primaryCount} ${unitSuffix}` +
                (b.linePct !== null ? `，${trend.lineMetricLabelZh.replace(' (%)', '')} ${b.linePct}%` : '')}
            </title>
            {b.primaryCount > 0 ? (
              <>
                {baseH > 0 && (
                  <rect
                    x={cx - barW / 2}
                    y={baseY}
                    width={barW}
                    height={baseH}
                    rx={secH > 0 ? '3' : '6'}
                    fill={`url(#${uid}-primary)`}
                    opacity="0.9"
                  />
                )}
                {secH > 0 && (
                  <rect
                    x={cx - barW / 2}
                    y={barTopY}
                    width={barW}
                    height={secH}
                    rx="5"
                    fill={`url(#${uid}-secondary)`}
                    opacity="0.92"
                  />
                )}
                <text
                  x={cx}
                  y={placeInsideBar ? padTop + plotH - 6 : labelAboveY}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="900"
                  fill={
                    placeInsideBar
                      ? '#FFFFFF'
                      : trend.scope === 'onestudy'
                        ? '#BE185D'
                        : '#1D4ED8'
                  }
                >
                  {b.primaryCount}
                </text>
              </>
            ) : (
              <rect
                x={cx - barW / 2}
                y={padTop + plotH - 3}
                width={barW}
                height="3"
                rx="1.5"
                fill="#E7E5E4"
              />
            )}

            {showLabel && (
              <text
                x={cx}
                y={height - 14}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight={idx === buckets.length - 1 ? '900' : '700'}
                fill={idx === buckets.length - 1 ? '#1C1917' : '#78716C'}
              >
                {b.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Smooth Accuracy / Score / Verification Curve */}
      {linePoints.length >= 2 && (
        <path
          d={linePath}
          fill="none"
          stroke="#059669"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {linePoints.map((pt) => (
        <g key={`ln-${pt.idx}`}>
          <circle
            cx={pt.x}
            cy={pt.y}
            r="4.2"
            fill="#FFFFFF"
            stroke="#059669"
            strokeWidth="2.4"
          />
        </g>
      ))}

      {!hasAnyInRange && (
        <text
          x={width / 2}
          y={padTop + plotH / 2 + 4}
          textAnchor="middle"
          fontSize="12"
          fontWeight="800"
          fill="#78716C"
        >
          {trend.scope === 'onestudy'
            ? '此日期區間尚無 OneStudy+ 回報紀錄，完成第 1 堂影片語音回報就會畫出曲線！'
            : '此日期區間尚無學習紀錄，完成第 1 關或切換日期區間即可檢視成長曲線！'}
        </text>
      )}
    </svg>
  );
};

interface ReturnTaiwanSubjectProgressSvgProps {
  summary: import('../../core/externalCourses').ReturnTaiwanProgressSummary;
}

const SUBJECT_BAR_COLORS: Record<string, { start: string; end: string }> = {
  chinese: { start: '#F472B6', end: '#BE185D' },
  math: { start: '#34D399', end: '#047857' },
  science: { start: '#38BDF8', end: '#0369A1' },
  social: { start: '#FBBF24', end: '#B45309' },
  life: { start: '#4ADE80', end: '#15803D' },
  english: { start: '#60A5FA', end: '#1D4ED8' },
};

const STATUS_PILL_STYLE: Record<
  import('../../core/externalCourses').SubjectPaceStatus,
  { bg: string; stroke: string; text: string; label: string }
> = {
  completed: { bg: '#ECFDF5', stroke: '#6EE7B7', text: '#047857', label: '已完課' },
  ahead: { bg: '#ECFDF5', stroke: '#6EE7B7', text: '#047857', label: '超前' },
  'on-track': { bg: '#EFF6FF', stroke: '#93C5FD', text: '#1D4ED8', label: '符合節奏' },
  behind: { bg: '#FEF2F2', stroke: '#FCA5A5', text: '#B91C1C', label: '需加速' },
  'no-target': { bg: '#F5F5F4', stroke: '#D6D3D1', text: '#57534E', label: '未設目標' },
};

/**
 * Horizontal per-subject Return-to-Taiwan completion percentage SVG chart.
 * Displays completed %, parent-verified mastery %, realistic weekly slot guidance,
 * and a vertical dashed "today expected %" benchmark line across all subjects.
 */
export const ReturnTaiwanSubjectProgressSvg: React.FC<ReturnTaiwanSubjectProgressSvgProps> = ({
  summary,
}) => {
  const uid = useId().replace(/:/g, '');
  const rows = summary.bySubject;
  const width = 680;
  const headerH = 44;
  const rowH = 52;
  const footerH = 22;
  const height = headerH + Math.max(1, rows.length) * rowH + footerH;

  const labelX = 16;
  const barX = 162;
  const barW = 284;
  const barH = 18;
  const rightX = barX + barW + 14;
  const verifiedGradId = `rt-ver-${uid}`;

  const expectedPct = summary.expectedPctToday;
  const expectedLineX =
    expectedPct !== null ? barX + (Math.max(0, Math.min(100, expectedPct)) / 100) * barW : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-chart-kind="return-taiwan-subjects"
      aria-label={`返台銜接各科目進度百分比圖表，總進度 ${summary.overallPct}%`}
      className="w-full h-auto block select-none"
    >
      <defs>
        <linearGradient id={verifiedGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        {rows.map((row) => {
          const colors = SUBJECT_BAR_COLORS[row.subjectId] ?? { start: '#60A5FA', end: '#1D4ED8' };
          return (
            <linearGradient
              key={row.subjectId}
              id={`rt-bar-${uid}-${row.subjectId}`}
              x1="0"
              y1="0"
              x2="1"
              y2="0"
            >
              <stop offset="0%" stopColor={colors.start} />
              <stop offset="100%" stopColor={colors.end} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Surface frame */}
      <rect
        x="0.75"
        y="0.75"
        width={width - 1.5}
        height={height - 1.5}
        rx="18"
        fill="#FFFDF9"
        stroke="#E5DFD3"
        strokeWidth="1.5"
      />

      {/* Top Legend */}
      <g fontSize="10.5" fontWeight="800" fill="#57534E">
        <rect x="16" y="13" width="10" height="10" rx="3" fill="#EC4899" />
        <text x="31" y="21.5">
          各科已完成 %
        </text>
        <rect x="114" y="13" width="10" height="10" rx="3" fill={`url(#${verifiedGradId})`} />
        <text x="129" y="21.5">
          家長真懂認證 %
        </text>
        {expectedPct !== null && (
          <>
            <line
              x1="234"
              y1="13"
              x2="234"
              y2="24"
              stroke="#EA580C"
              strokeWidth="2"
              strokeDasharray="3 2"
            />
            <text x="242" y="21.5" fill="#C2410C">
              今日應達基準線（{expectedPct}%）
            </text>
          </>
        )}
        <text x={width - 16} y="21.5" textAnchor="end" fill="#78716C">
          總進度 {summary.completedLessons}/{summary.totalLessons} 堂（{summary.overallPct}%）
        </text>
      </g>

      {/* Background percentage gridlines (25%, 50%, 75%, 100%) */}
      {[0, 25, 50, 75, 100].map((mark) => {
        const gx = barX + (mark / 100) * barW;
        return (
          <g key={`grid-${mark}`}>
            <line
              x1={gx}
              y1={headerH - 4}
              x2={gx}
              y2={height - footerH + 2}
              stroke="#EFECE6"
              strokeWidth="1"
              strokeDasharray={mark === 0 || mark === 100 ? undefined : '3 3'}
            />
            <text
              x={gx}
              y={height - 7}
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="#A8A29E"
            >
              {mark}%
            </text>
          </g>
        );
      })}

      {/* Subject rows */}
      {rows.length === 0 ? (
        <text
          x={width / 2}
          y={headerH + rowH / 2}
          textAnchor="middle"
          fontSize="12"
          fontWeight="800"
          fill="#78716C"
        >
          請選擇至少一個科目或匯入課程，即可顯示各科返台進度百分比圖表。
        </text>
      ) : (
        rows.map((row, idx) => {
          const rowTop = headerH + idx * rowH;
          const barY = rowTop + 14;
          const fillW = Math.max(0, Math.min(barW, (row.pct / 100) * barW));
          const verW = Math.max(0, Math.min(fillW, (row.verifiedPct / 100) * barW));
          const pill = STATUS_PILL_STYLE[row.status];

          return (
            <g key={row.subjectId}>
              <title>
                {`${row.labelZh}：已完成 ${row.completedLessons}/${row.totalLessons} 堂（${row.pct}%），家長真懂認證 ${row.verifiedCount} 堂${
                  row.plannedFutureLessons > 0 ? `，含未來規劃 ${row.plannedFutureLessons} 堂` : ''
                }${
                  row.requiredLessonsPerWeek !== null
                    ? `，建議每週 ${row.recommendedWeeklySlot} 堂（需求 ${row.requiredLessonsPerWeek} 堂/有效週）`
                    : ''
                }`}
              </title>

              {idx > 0 && (
                <line
                  x1="16"
                  y1={rowTop}
                  x2={width - 16}
                  y2={rowTop}
                  stroke="#F5F2EB"
                  strokeWidth="1"
                />
              )}

              {/* Left label: Emoji + Subject + counts */}
              <text x={labelX} y={rowTop + 21} fontSize="13" fontWeight="900" fill="#1C1917">
                {row.emoji} {row.labelZh}
              </text>
              <text x={labelX} y={rowTop + 37} fontSize="9.8" fontWeight="700" fill="#78716C">
                {row.completedLessons}/{row.totalLessons} 堂
                {row.plannedFutureSemesters > 0 ? ` · 含後${row.plannedFutureSemesters}學期` : ''}
              </text>

              {/* Progress bar track */}
              <rect
                x={barX}
                y={barY}
                width={barW}
                height={barH}
                rx="9"
                fill="#F3EFE7"
                stroke="#E5DFD3"
                strokeWidth="1"
              />

              {/* Completed % bar */}
              {fillW > 0 && (
                <rect
                  x={barX}
                  y={barY}
                  width={Math.max(8, fillW)}
                  height={barH}
                  rx="9"
                  fill={`url(#rt-bar-${uid}-${row.subjectId})`}
                />
              )}

              {/* Parent-verified mastery bottom stripe */}
              {verW > 0 && (
                <rect
                  x={barX}
                  y={barY + barH - 5}
                  width={Math.max(6, verW)}
                  height="5"
                  rx="2.5"
                  fill={`url(#${verifiedGradId})`}
                />
              )}

              {/* Right column: Percentage + Status pill + Recommended pace */}
              <text
                x={rightX + 32}
                y={rowTop + 23}
                textAnchor="end"
                fontSize="13"
                fontWeight="900"
                fill="#1C1917"
              >
                {row.pct}%
              </text>

              <rect
                x={rightX + 40}
                y={rowTop + 10}
                width="54"
                height="18"
                rx="9"
                fill={pill.bg}
                stroke={pill.stroke}
                strokeWidth="1"
              />
              <text
                x={rightX + 67}
                y={rowTop + 22}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="800"
                fill={pill.text}
              >
                {pill.label}
              </text>

              <text
                x={width - 16}
                y={rowTop + 22}
                textAnchor="end"
                fontSize="10.2"
                fontWeight="800"
                fill={row.status === 'behind' ? '#B91C1C' : '#57534E'}
              >
                {row.remainingLessons === 0
                  ? '全數完成'
                  : row.requiredLessonsPerWeek !== null
                    ? `建議 ${row.recommendedWeeklySlot} 堂/週`
                    : `目前 ${row.currentPacePerWeek} 堂/週`}
              </text>

              {/* Sub-note: ahead/behind delta when target is set */}
              {row.deltaLessonsVsSchedule !== null && row.remainingLessons > 0 && (
                <text
                  x={width - 16}
                  y={rowTop + 38}
                  textAnchor="end"
                  fontSize="9.2"
                  fontWeight="700"
                  fill={row.status === 'behind' ? '#DC2626' : '#78716C'}
                >
                  {row.deltaLessonsVsSchedule > 0
                    ? `較基準線超前 +${row.deltaLessonsVsSchedule} 堂`
                    : row.deltaLessonsVsSchedule < 0
                      ? `較基準線落後 ${Math.abs(row.deltaLessonsVsSchedule)} 堂`
                      : `尚餘 ${row.remainingLessons} 堂`}
                </text>
              )}
            </g>
          );
        })
      )}

      {/* Vertical dashed Expected Progress Benchmark Line across all rows */}
      {expectedLineX !== null && rows.length > 0 && (
        <g>
          <line
            x1={expectedLineX}
            y1={headerH - 4}
            x2={expectedLineX}
            y2={height - footerH + 2}
            stroke="#EA580C"
            strokeWidth="2.2"
            strokeDasharray="4 3"
          />
          <circle cx={expectedLineX} cy={headerH - 4} r="3.5" fill="#EA580C" />
        </g>
      )}
    </svg>
  );
};


