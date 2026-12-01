import { AttritionAnalytics } from '../types/hr';

interface KpiStripProps {
  analytics: AttritionAnalytics;
  baseline: AttritionAnalytics;
  isFiltered: boolean;
}

export function KpiStrip({ analytics, baseline, isFiltered }: KpiStripProps) {
  const rateDiff = analytics.attritionRate - baseline.attritionRate;
  const rateDiffText =
    isFiltered && baseline.totalHeadcount > 0
      ? `${rateDiff >= 0 ? '+' : ''}${rateDiff.toFixed(1)} pts vs. ${baseline.attritionRate.toFixed(1)}% org avg`
      : `Exits / Headcount × 100 · ${analytics.highPerfRate.toFixed(1)}% among Rating 4–5`;

  const tenureDiff = analytics.avgTenureLeavers - analytics.avgTenureStayers;
  const tenureText =
    analytics.totalExits > 0
      ? `vs. ${analytics.avgTenureStayers.toFixed(2)} yrs stayers (${tenureDiff >= 0 ? '+' : ''}${tenureDiff.toFixed(2)} yrs)`
      : 'No exits in current selection';

  const rateAlertLabel =
    analytics.attritionRate >= 30
      ? 'Elevated rate'
      : analytics.attritionRate >= 22
      ? 'Moderate rate'
      : 'Below threshold';

  const rateToneClass =
    analytics.attritionRate >= 30
      ? 'text-red-700'
      : analytics.attritionRate >= 22
      ? 'text-amber-700'
      : 'text-teal-700';

  return (
    <section aria-label="Key attrition metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <p className="text-xs font-medium text-slate-500">Headcount in Selection</p>
        <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {analytics.totalHeadcount.toLocaleString()}
        </p>
        <p className="mt-2 text-xs text-slate-500 tabular-nums">
          {analytics.activeEmployees.toLocaleString()} active · {analytics.totalExits.toLocaleString()} exited
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <p className="text-xs font-medium text-slate-500">Total Exits</p>
        <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {analytics.totalExits.toLocaleString()}
        </p>
        <p className="mt-2 text-xs text-slate-500 tabular-nums">
          {analytics.voluntaryExits.toLocaleString()} voluntary ({analytics.voluntaryShareOfExits.toFixed(1)}%) ·{' '}
          {analytics.involuntaryExits.toLocaleString()} involuntary
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs font-medium text-slate-500">Attrition Rate</p>
          <span className={`text-xs font-medium ${rateToneClass}`}>{rateAlertLabel}</span>
        </div>
        <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {analytics.attritionRate.toFixed(2)}%
        </p>
        <p className="mt-2 text-xs text-slate-500 tabular-nums">{rateDiffText}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <p className="text-xs font-medium text-slate-500">Avg Tenure of Leavers</p>
        <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {analytics.totalExits > 0 ? `${analytics.avgTenureLeavers.toFixed(2)} yrs` : '—'}
        </p>
        <p className="mt-2 text-xs text-slate-500 tabular-nums">{tenureText}</p>
      </div>
    </section>
  );
}
