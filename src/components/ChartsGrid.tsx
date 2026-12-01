import { useMemo, useState } from 'react';
import { AttritionAnalytics, CohortStat, FilterState } from '../types/hr';

interface ChartsGridProps {
  analytics: AttritionAnalytics;
  filters: FilterState;
  onToggleFilter: (key: 'department' | 'jobLevel' | 'location', value: string) => void;
}

type HotspotTab = 'department' | 'jobLevel' | 'location';
type ExitReasonTab = 'all' | 'highPerf';
type FactorTab =
  | 'overtime'
  | 'satisfaction'
  | 'manager'
  | 'ctc'
  | 'tenure'
  | 'promo'
  | 'performance';

export function ChartsGrid({ analytics, filters, onToggleFilter }: ChartsGridProps) {
  const [hotspotTab, setHotspotTab] = useState<HotspotTab>('department');
  const [reasonTab, setReasonTab] = useState<ExitReasonTab>('all');
  const [factorTab, setFactorTab] = useState<FactorTab>('overtime');
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredFactorIdx, setHoveredFactorIdx] = useState<number | null>(null);

  const hotspotData: CohortStat[] = useMemo(() => {
    if (hotspotTab === 'department') return analytics.byDepartment;
    if (hotspotTab === 'jobLevel') return analytics.byJobLevel;
    return analytics.byLocation;
  }, [analytics, hotspotTab]);

  const hotspotTakeaway = useMemo(() => {
    if (hotspotData.length === 0) return 'No records available in this view.';
    const sorted = [...hotspotData].sort((a, b) => b.rate - a.rate);
    const top = sorted[0];
    const bottom = sorted[sorted.length - 1];
    if (sorted.length === 1) {
      return `${top.label} records ${top.rate.toFixed(1)}% attrition (${top.exits} exits out of ${top.total}).`;
    }
    return `${top.label} leads at ${top.rate.toFixed(1)}% (${top.exits}/${top.total}), ${(top.rate - bottom.rate).toFixed(1)} pts above ${bottom.label} (${bottom.rate.toFixed(1)}%).`;
  }, [hotspotData]);

  const maxHotspotRate = useMemo(() => {
    const maxVal = Math.max(analytics.attritionRate, ...hotspotData.map((d) => d.rate), 10);
    return Math.ceil(maxVal / 10) * 10;
  }, [hotspotData, analytics.attritionRate]);

  // Donut calculations
  const activeReasons = reasonTab === 'all' ? analytics.exitReasonsAll : analytics.exitReasonsHighPerf;
  const donutMetrics = useMemo(() => {
    if (reasonTab === 'all') {
      const total = analytics.totalExits;
      const vol = analytics.voluntaryExits;
      const inv = analytics.involuntaryExits;
      const volPct = total > 0 ? (vol / total) * 100 : 0;
      return { total, vol, inv, volPct };
    }
    const inv = activeReasons.find((r) => r.reason === 'Performance / restructuring')?.count ?? 0;
    const total = analytics.highPerfExits;
    const vol = Math.max(0, total - inv);
    const volPct = total > 0 ? (vol / total) * 100 : 0;
    return { total, vol, inv, volPct };
  }, [reasonTab, analytics, activeReasons]);

  const reasonTakeaway = useMemo(() => {
    if (activeReasons.length === 0) return 'No exit records in the current selection.';
    const top = activeReasons[0];
    const second = activeReasons[1];
    const scope = reasonTab === 'all' ? 'All exits' : 'Strong performers (Rating 4–5)';
    return `${scope}: ${donutMetrics.volPct.toFixed(1)}% voluntary; top recorded reason is ${top.reason} (${top.count} exits, ${top.shareOfExits.toFixed(1)}%)${
      second ? `, followed by ${second.reason} (${second.count}).` : '.'
    }`;
  }, [activeReasons, reasonTab, donutMetrics.volPct]);

  // Monthly trajectory calculations
  const monthly = analytics.monthlyExits;
  const maxMonthlyTotal = useMemo(() => Math.max(...monthly.map((m) => m.total), 5), [monthly]);
  const monthlyTakeaway = useMemo(() => {
    if (monthly.length === 0) return 'No dated exits recorded in the current selection.';
    const peak = [...monthly].sort((a, b) => b.total - a.total)[0];
    const avg = monthly.reduce((s, m) => s + m.total, 0) / monthly.length;
    return `Exits peaked in ${peak.monthLabel} (${peak.total} exits: ${peak.voluntary} voluntary, ${peak.involuntary} involuntary) vs. ${avg.toFixed(1)} monthly average.`;
  }, [monthly]);

  // Factor association data
  const factorConfig = useMemo(() => {
    switch (factorTab) {
      case 'overtime':
        return {
          data: analytics.byOvertime,
          caption: 'Overtime vs. standard hours attrition rate',
          takeaway: (() => {
            const yes = analytics.byOvertime.find((d) => d.label.includes('Yes'));
            const no = analytics.byOvertime.find((d) => d.label.includes('No'));
            if (!yes || !no) return 'Filter includes only one overtime cohort.';
            return `Overtime is associated with ${(yes.rate - no.rate).toFixed(1)} pts higher attrition (${yes.rate.toFixed(1)}% vs. ${no.rate.toFixed(1)}%).`;
          })(),
        };
      case 'satisfaction':
        return {
          data: analytics.bySatisfaction.map((d) => ({ ...d, label: `Rating ${d.label}` })),
          caption: 'Job Satisfaction score (1 = lowest, 5 = highest)',
          takeaway: (() => {
            const low = analytics.bySatisfaction.filter((d) => Number(d.label) <= 2);
            const t = low.reduce((a, b) => a + b.total, 0);
            const e = low.reduce((a, b) => a + b.exits, 0);
            const lowRate = t > 0 ? (e / t) * 100 : 0;
            return `Low satisfaction (Ratings 1–2) is associated with ${lowRate.toFixed(1)}% attrition (${e}/${t} employees).`;
          })(),
        };
      case 'manager':
        return {
          data: analytics.byManagerRating.map((d) => ({ ...d, label: `Mgr ${d.label}` })),
          caption: 'Manager Rating score (1 = lowest, 5 = highest)',
          takeaway: (() => {
            const low = analytics.byManagerRating.filter((d) => Number(d.label) <= 2);
            const high = analytics.byManagerRating.filter((d) => Number(d.label) >= 4);
            const lowR = low.reduce((a, b) => a + b.total, 0) > 0 ? (low.reduce((a, b) => a + b.exits, 0) / low.reduce((a, b) => a + b.total, 0)) * 100 : 0;
            const highR = high.reduce((a, b) => a + b.total, 0) > 0 ? (high.reduce((a, b) => a + b.exits, 0) / high.reduce((a, b) => a + b.total, 0)) * 100 : 0;
            return `Employees with low manager ratings (1–2) show ${lowR.toFixed(1)}% attrition vs. ${highR.toFixed(1)}% for ratings 4–5.`;
          })(),
        };
      case 'ctc':
        return {
          data: analytics.byCtcBand,
          caption: 'Annual compensation bands (INR Lakhs)',
          takeaway: `Leavers average ₹${analytics.avgCtcLeavers.toFixed(2)}L CTC vs. ₹${analytics.avgCtcStayers.toFixed(2)}L for active stayers.`,
        };
      case 'tenure':
        return {
          data: analytics.byTenureBand,
          caption: 'Years of tenure bands',
          takeaway: (() => {
            const first = analytics.byTenureBand[0];
            return first
              ? `Early-tenure staff (${first.label}) exhibit ${first.rate.toFixed(1)}% attrition; overall leaver tenure averages ${analytics.avgTenureLeavers.toFixed(2)} yrs.`
              : `Average leaver tenure is ${analytics.avgTenureLeavers.toFixed(2)} yrs.`;
          })(),
        };
      case 'promo':
        return {
          data: analytics.byPromoGapBand,
          caption: 'Years since last promotion',
          takeaway: `Average promotion gap is ${analytics.avgPromoGapLeavers.toFixed(2)} yrs for leavers vs. ${analytics.avgPromoGapStayers.toFixed(2)} yrs for stayers.`,
        };
      case 'performance':
        return {
          data: analytics.byPerformanceRating.map((d) => ({ ...d, label: `Perf ${d.label}` })),
          caption: 'Annual performance rating (4–5 = Strong Performers)',
          takeaway: `Strong performers (Ratings 4–5) exited at ${analytics.highPerfRate.toFixed(1)}% (${analytics.highPerfExits} of ${analytics.highPerfTotal} staff).`,
        };
    }
  }, [factorTab, analytics]);

  const maxFactorRate = useMemo(() => {
    const maxVal = Math.max(analytics.attritionRate, ...factorConfig.data.map((d) => d.rate), 10);
    return Math.ceil(maxVal / 10) * 10;
  }, [factorConfig.data, analytics.attritionRate]);

  // SVG constants for Line Chart
  const svgW = 540;
  const svgH = 210;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const lineCoords = useMemo(() => {
    if (monthly.length === 0) return [];
    return monthly.map((m, idx) => {
      const x = monthly.length === 1 ? padL + plotW / 2 : padL + (idx / (monthly.length - 1)) * plotW;
      const yTotal = padT + plotH - (m.total / maxMonthlyTotal) * plotH;
      const yVol = padT + plotH - (m.voluntary / maxMonthlyTotal) * plotH;
      const yInv = padT + plotH - (m.involuntary / maxMonthlyTotal) * plotH;
      return { x, yTotal, yVol, yInv, point: m };
    });
  }, [monthly, maxMonthlyTotal, plotW, plotH]);

  const totalPath = lineCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yTotal.toFixed(1)}`).join(' ');
  const volPath = lineCoords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yVol.toFixed(1)}`).join(' ');
  const areaPath =
    lineCoords.length > 0
      ? `${totalPath} L ${lineCoords[lineCoords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${lineCoords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  // Donut SVG geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const volDash = (donutMetrics.volPct / 100) * circumference;

  return (
    <section id="visuals" aria-label="Attrition visual analysis" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">Visual Evidence</h2>
          <p className="text-sm text-slate-600">
            Four distinct chart views synced to your active cohort filters. Click bars in the Hotspot chart to filter.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 1: Horizontal Bar Chart (Hotspots) */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  1. Attrition Hotspots (Horizontal Bar)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Selection average dashed at {analytics.attritionRate.toFixed(1)}%
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'department', label: 'Department' },
                    { id: 'jobLevel', label: 'Job Level' },
                    { id: 'location', label: 'Location' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setHotspotTab(t.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      hotspotTab === t.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
              Takeaway: {hotspotTakeaway}
            </p>
          </div>

          <div className="relative space-y-2.5 pt-1">
            {hotspotData.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No cohort data for current filters.</p>
            ) : (
              hotspotData.map((row) => {
                const widthPct = Math.min(100, (row.rate / maxHotspotRate) * 100);
                const avgPct = Math.min(100, (analytics.attritionRate / maxHotspotRate) * 100);
                const isSelected =
                  (hotspotTab === 'department' && filters.department === row.label) ||
                  (hotspotTab === 'jobLevel' && filters.jobLevel === row.label) ||
                  (hotspotTab === 'location' && filters.location === row.label);
                const isHigh = row.rate > analytics.attritionRate + 2;

                return (
                  <button
                    key={row.label}
                    type="button"
                    onClick={() => onToggleFilter(hotspotTab, row.label)}
                    className={`w-full text-left group rounded-lg p-1.5 -mx-1.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                    }`}
                    title={`Click to ${isSelected ? 'clear' : 'filter by'} ${row.label}`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1 gap-2">
                      <span className="font-medium text-slate-800 truncate">{row.label}</span>
                      <span className="font-mono tabular-nums text-slate-600 shrink-0">
                        <strong className={isHigh ? 'text-red-700' : 'text-slate-900'}>
                          {row.rate.toFixed(1)}%
                        </strong>{' '}
                        <span className="text-slate-400">
                          ({row.exits}/{row.total})
                        </span>
                      </span>
                    </div>
                    <div className="relative h-3.5 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className={`h-full rounded-sm transition-all duration-300 ${
                          isHigh ? 'bg-red-600' : 'bg-slate-700'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute top-0 bottom-0 border-l border-dashed border-slate-900/60"
                        style={{ left: `${avgPct}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </article>

        {/* CHART 2: Donut + Ranked Exit Reasons */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  2. Exit Type &amp; Recorded Reasons (Donut)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Voluntary vs. Involuntary mix and primary exit drivers
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setReasonTab('all')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    reasonTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Exits ({analytics.totalExits})
                </button>
                <button
                  type="button"
                  onClick={() => setReasonTab('highPerf')}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    reasonTab === 'highPerf'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Rating 4–5 ({analytics.highPerfExits})
                </button>
              </div>
            </div>

            <p className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
              Takeaway: {reasonTakeaway}
            </p>
          </div>

          {donutMetrics.total === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No exits recorded in this selection.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center pt-1">
              <div className="sm:col-span-5 flex flex-col items-center">
                <svg viewBox="0 0 140 140" className="w-36 h-36" role="img" aria-label="Voluntary versus involuntary exit donut chart">
                  <circle cx="70" cy="70" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="18" />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#0F172A"
                    strokeWidth="18"
                    strokeDasharray={`${volDash} ${circumference}`}
                    transform="rotate(-90 70 70)"
                  />
                  <text x="70" y="66" textAnchor="middle" className="fill-slate-900 font-mono text-lg font-semibold">
                    {donutMetrics.volPct.toFixed(1)}%
                  </text>
                  <text x="70" y="83" textAnchor="middle" className="fill-slate-500 text-[10px]">
                    Voluntary
                  </text>
                </svg>
                <div className="mt-2 flex items-center gap-4 text-xs text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-slate-900 rounded-xs" aria-hidden="true" />
                    Voluntary: {donutMetrics.vol}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-slate-300 rounded-xs" aria-hidden="true" />
                    Involuntary: {donutMetrics.inv}
                  </span>
                </div>
              </div>

              <div className="sm:col-span-7 space-y-2">
                {activeReasons.map((item) => (
                  <div key={item.reason} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-700 truncate">{item.reason}</span>
                      <span className="font-mono tabular-nums text-slate-600 shrink-0">
                        {item.count} ({item.shareOfExits.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-sm"
                        style={{ width: `${Math.min(100, item.shareOfExits * 2.5)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* CHART 3: Line / Area Trajectory Chart */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  3. Monthly Exit Trajectory (Line &amp; Area)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hover or focus any month to inspect voluntary vs. involuntary exits
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-slate-900" aria-hidden="true" />
                  Total Exits
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-teal-600" aria-hidden="true" />
                  Voluntary
                </span>
              </div>
            </div>

            <p className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
              Takeaway: {monthlyTakeaway}
            </p>
          </div>

          {monthly.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No monthly exit dates in the current selection.</p>
          ) : (
            <div className="space-y-2">
              <div className="h-6 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums px-1">
                {hoveredMonthIdx !== null && lineCoords[hoveredMonthIdx] ? (
                  <>
                    <span className="font-semibold text-slate-900">
                      {lineCoords[hoveredMonthIdx].point.monthLabel}: {lineCoords[hoveredMonthIdx].point.total} exits
                    </span>
                    <span>
                      Voluntary: {lineCoords[hoveredMonthIdx].point.voluntary} · Involuntary:{' '}
                      {lineCoords[hoveredMonthIdx].point.involuntary}
                    </span>
                  </>
                ) : (
                  <>
                    <span>{monthly[0].monthLabel} – {monthly[monthly.length - 1].monthLabel}</span>
                    <span>Total across period: {analytics.totalExits} exits</span>
                  </>
                )}
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-52 overflow-visible"
                role="img"
                aria-label="Monthly exit trend line chart"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const yVal = Math.round(maxMonthlyTotal * t);
                  const y = padT + plotH - t * plotH;
                  return (
                    <g key={t}>
                      <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                      <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-slate-400 font-mono text-[10px]">
                        {yVal}
                      </text>
                    </g>
                  );
                })}

                {areaPath && <path d={areaPath} fill="#0F172A" fillOpacity="0.06" />}
                {totalPath && <path d={totalPath} fill="none" stroke="#0F172A" strokeWidth="2.2" />}
                {volPath && <path d={volPath} fill="none" stroke="#0D9488" strokeWidth="2" strokeDasharray="4 3" />}

                {lineCoords.map((c, idx) => {
                  const isHovered = hoveredMonthIdx === idx;
                  return (
                    <g
                      key={c.point.monthKey}
                      onMouseEnter={() => setHoveredMonthIdx(idx)}
                      onMouseLeave={() => setHoveredMonthIdx(null)}
                      className="cursor-pointer"
                    >
                      <rect x={c.x - 18} y={padT} width={36} height={plotH + padB} fill="transparent" />
                      {isHovered && (
                        <line x1={c.x} y1={padT} x2={c.x} y2={padT + plotH} stroke="#94A3B8" strokeWidth="1" />
                      )}
                      <circle
                        cx={c.x}
                        cy={c.yTotal}
                        r={isHovered ? 5 : 3.2}
                        fill="#0F172A"
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />
                      <circle cx={c.x} cy={c.yVol} r={isHovered ? 4 : 2.5} fill="#0D9488" />
                      <text
                        x={c.x}
                        y={svgH - 8}
                        textAnchor="middle"
                        className={`font-mono text-[10px] ${isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'}`}
                      >
                        {c.point.monthLabel.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </article>

        {/* CHART 4: Multi-Factor Vertical Column Chart */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  4. Experience, Pay &amp; Tenure Associations (Column)
                </h3>
                <span className="text-xs text-slate-500">{factorConfig.caption}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'overtime', label: 'Overtime' },
                    { id: 'satisfaction', label: 'Satisfaction' },
                    { id: 'manager', label: 'Manager' },
                    { id: 'ctc', label: 'Pay (CTC)' },
                    { id: 'tenure', label: 'Tenure' },
                    { id: 'promo', label: 'Promo Gap' },
                    { id: 'performance', label: 'Perf Rating' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setFactorTab(t.id);
                      setHoveredFactorIdx(null);
                    }}
                    className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      factorTab === t.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2">
              Takeaway: {factorConfig.takeaway}
            </p>
          </div>

          {factorConfig.data.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No records in this selection.</p>
          ) : (
            <div className="space-y-2 pt-1">
              <div className="h-5 flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                {hoveredFactorIdx !== null && factorConfig.data[hoveredFactorIdx] ? (
                  <span className="text-slate-900 font-medium">
                    {factorConfig.data[hoveredFactorIdx].label}: {factorConfig.data[hoveredFactorIdx].rate.toFixed(2)}% (
                    {factorConfig.data[hoveredFactorIdx].exits} exits / {factorConfig.data[hoveredFactorIdx].total} staff)
                  </span>
                ) : (
                  <span>Dashed line = selection avg ({analytics.attritionRate.toFixed(1)}%)</span>
                )}
              </div>

              <div className="relative h-44 pt-5 pb-1 flex items-end gap-2 sm:gap-3 border-b border-slate-200">
                {/* Average reference line */}
                <div
                  aria-hidden="true"
                  className="absolute left-0 right-0 border-t border-dashed border-slate-400 pointer-events-none"
                  style={{ bottom: `${Math.min(95, (analytics.attritionRate / maxFactorRate) * 100)}%` }}
                />

                {factorConfig.data.map((bucket, idx) => {
                  const barHeightPct = Math.max(4, Math.min(100, (bucket.rate / maxFactorRate) * 100));
                  const isElevated = bucket.rate > analytics.attritionRate + 2;
                  return (
                    <div
                      key={bucket.label}
                      onMouseEnter={() => setHoveredFactorIdx(idx)}
                      onMouseLeave={() => setHoveredFactorIdx(null)}
                      className="flex-1 h-full flex flex-col justify-end items-center gap-1 cursor-default"
                    >
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-800">
                        {bucket.rate.toFixed(1)}%
                      </span>
                      <div className="w-full max-w-[54px] flex-1 flex items-end justify-center">
                        <div
                          className={`w-full rounded-t-md transition-all duration-300 ${
                            isElevated ? 'bg-red-600' : 'bg-slate-800'
                          } ${hoveredFactorIdx === idx ? 'opacity-90' : 'opacity-100'}`}
                          style={{ height: `${barHeightPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-start gap-2 sm:gap-3 pt-1">
                {factorConfig.data.map((bucket) => (
                  <div key={bucket.label} className="flex-1 text-center">
                    <p className="text-[11px] font-medium text-slate-800 truncate">{bucket.label}</p>
                    <p className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {bucket.exits}/{bucket.total}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
