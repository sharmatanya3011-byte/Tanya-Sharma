import {
  AttritionAnalytics,
  BusinessQuestionAnswer,
  CohortStat,
  EmployeeRecord,
  ExitReasonStat,
  FilterState,
  MonthlyExitPoint,
  RecommendedAction,
  StoryNarrative,
} from '../types/hr';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function avgField(records: EmployeeRecord[], field: keyof EmployeeRecord): number {
  if (records.length === 0) return 0;
  const sum = records.reduce((acc, r) => acc + Number(r[field] || 0), 0);
  return round2(sum / records.length);
}

function groupByKey(
  records: EmployeeRecord[],
  getKey: (r: EmployeeRecord) => string,
  sortMode: 'rateDesc' | 'order' = 'rateDesc',
  fixedOrder?: string[]
): CohortStat[] {
  const map = new Map<string, { total: number; exits: number; vol: number; inv: number }>();

  if (fixedOrder) {
    for (const k of fixedOrder) {
      map.set(k, { total: 0, exits: 0, vol: 0, inv: 0 });
    }
  }

  for (const r of records) {
    const key = getKey(r);
    const entry = map.get(key) || { total: 0, exits: 0, vol: 0, inv: 0 };
    entry.total += 1;
    if (r.Attrition === 'Yes') {
      entry.exits += 1;
      if (r.Exit_Type === 'Voluntary') entry.vol += 1;
      else entry.inv += 1;
    }
    map.set(key, entry);
  }

  const list: CohortStat[] = Array.from(map.entries())
    .filter(([, v]) => v.total > 0)
    .map(([label, v]) => ({
      label,
      total: v.total,
      exits: v.exits,
      voluntaryExits: v.vol,
      involuntaryExits: v.inv,
      rate: v.total > 0 ? round2((v.exits / v.total) * 100) : 0,
    }));

  if (sortMode === 'rateDesc') {
    list.sort((a, b) => b.rate - a.rate || b.exits - a.exits);
  }
  return list;
}

function computeExitReasons(exits: EmployeeRecord[]): ExitReasonStat[] {
  const map = new Map<string, number>();
  for (const r of exits) {
    const reason = r.Exit_Reason || 'Unspecified';
    map.set(reason, (map.get(reason) || 0) + 1);
  }
  const total = exits.length;
  return Array.from(map.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      shareOfExits: total > 0 ? round2((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

function parseExitMonth(exitDate: string): { key: string; label: string } | null {
  if (!exitDate) return null;
  const parts = exitDate.split('/');
  if (parts.length === 3) {
    const m = parseInt(parts[0], 10);
    const y = parseInt(parts[2], 10);
    if (m >= 1 && m <= 12 && y >= 2000) {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        key: `${y}-${String(m).padStart(2, '0')}`,
        label: `${monthNames[m - 1]} ${String(y).slice(-2)}`,
      };
    }
  }
  const d = new Date(exitDate);
  if (!Number.isNaN(d.getTime())) {
    const m = d.getMonth() + 1;
    const y = d.getFullYear();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      key: `${y}-${String(m).padStart(2, '0')}`,
      label: `${monthNames[m - 1]} ${String(y).slice(-2)}`,
    };
  }
  return null;
}

export function applyFilters(records: EmployeeRecord[], filters: FilterState): EmployeeRecord[] {
  const q = filters.search.trim().toLowerCase();
  return records.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.Location !== filters.location) return false;
    if (filters.workMode !== 'All' && r.Work_Mode !== filters.workMode) return false;
    if (filters.overtime !== 'All' && r.Overtime !== filters.overtime) return false;
    if (filters.exitType !== 'All') {
      if (filters.exitType === 'Active') {
        if (r.Attrition !== 'No') return false;
      } else if (r.Attrition !== 'Yes' || r.Exit_Type !== filters.exitType) {
        return false;
      }
    }
    if (q) {
      const hay = `${r.Employee_ID} ${r.Department} ${r.Job_Level} ${r.Location} ${r.Exit_Reason}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computeAnalytics(records: EmployeeRecord[]): AttritionAnalytics {
  const exits = records.filter((r) => r.Attrition === 'Yes');
  const stayers = records.filter((r) => r.Attrition === 'No');
  const voluntary = exits.filter((r) => r.Exit_Type === 'Voluntary');
  const involuntary = exits.filter((r) => r.Exit_Type !== 'Voluntary');

  const highPerf = records.filter((r) => r.Performance_Rating >= 4);
  const highPerfExits = highPerf.filter((r) => r.Attrition === 'Yes');

  const monthlyMap = new Map<string, MonthlyExitPoint>();
  for (const r of exits) {
    const parsed = parseExitMonth(r.Exit_Date);
    if (!parsed) continue;
    const existing = monthlyMap.get(parsed.key) || {
      monthKey: parsed.key,
      monthLabel: parsed.label,
      total: 0,
      voluntary: 0,
      involuntary: 0,
    };
    existing.total += 1;
    if (r.Exit_Type === 'Voluntary') existing.voluntary += 1;
    else existing.involuntary += 1;
    monthlyMap.set(parsed.key, existing);
  }
  const monthlyExits = Array.from(monthlyMap.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  const levelOrder = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager'];
  const ratingOrder = ['1', '2', '3', '4', '5'];
  const tenureOrder = ['< 1 yr', '1-2 yrs', '2-4 yrs', '4-6 yrs', '6+ yrs'];
  const ctcOrder = ['< 5L', '5-8L', '8-12L', '12-18L', '18L+'];
  const promoOrder = ['< 1 yr', '1-2 yrs', '2-3 yrs', '3+ yrs'];

  return {
    totalHeadcount: records.length,
    totalExits: exits.length,
    activeEmployees: stayers.length,
    attritionRate: records.length > 0 ? round2((exits.length / records.length) * 100) : 0,
    voluntaryExits: voluntary.length,
    involuntaryExits: involuntary.length,
    voluntaryShareOfExits: exits.length > 0 ? round2((voluntary.length / exits.length) * 100) : 0,
    avgTenureLeavers: avgField(exits, 'Tenure_Years'),
    avgTenureStayers: avgField(stayers, 'Tenure_Years'),
    avgCtcLeavers: avgField(exits, 'Annual_CTC_Lakh'),
    avgCtcStayers: avgField(stayers, 'Annual_CTC_Lakh'),
    avgPromoGapLeavers: avgField(exits, 'Years_Since_Promotion'),
    avgPromoGapStayers: avgField(stayers, 'Years_Since_Promotion'),
    avgCommuteLeavers: avgField(exits, 'Commute_Minutes'),
    avgCommuteStayers: avgField(stayers, 'Commute_Minutes'),
    avgTrainingLeavers: avgField(exits, 'Training_Hours'),
    avgTrainingStayers: avgField(stayers, 'Training_Hours'),
    highPerfTotal: highPerf.length,
    highPerfExits: highPerfExits.length,
    highPerfRate: highPerf.length > 0 ? round2((highPerfExits.length / highPerf.length) * 100) : 0,
    byDepartment: groupByKey(records, (r) => r.Department, 'rateDesc'),
    byJobLevel: groupByKey(records, (r) => r.Job_Level, 'order', levelOrder),
    byLocation: groupByKey(records, (r) => r.Location, 'rateDesc'),
    byWorkMode: groupByKey(records, (r) => r.Work_Mode, 'rateDesc'),
    byOvertime: groupByKey(records, (r) => (r.Overtime === 'Yes' ? 'Overtime: Yes' : 'Overtime: No'), 'order', [
      'Overtime: Yes',
      'Overtime: No',
    ]),
    bySatisfaction: groupByKey(records, (r) => String(r.Job_Satisfaction), 'order', ratingOrder),
    byWorkLifeBalance: groupByKey(records, (r) => String(r.Work_Life_Balance), 'order', ratingOrder),
    byManagerRating: groupByKey(records, (r) => String(r.Manager_Rating), 'order', ratingOrder),
    byPerformanceRating: groupByKey(records, (r) => String(r.Performance_Rating), 'order', ratingOrder),
    byTenureBand: groupByKey(
      records,
      (r) => {
        if (r.Tenure_Years < 1) return '< 1 yr';
        if (r.Tenure_Years < 2) return '1-2 yrs';
        if (r.Tenure_Years < 4) return '2-4 yrs';
        if (r.Tenure_Years < 6) return '4-6 yrs';
        return '6+ yrs';
      },
      'order',
      tenureOrder
    ),
    byCtcBand: groupByKey(
      records,
      (r) => {
        if (r.Annual_CTC_Lakh < 5) return '< 5L';
        if (r.Annual_CTC_Lakh < 8) return '5-8L';
        if (r.Annual_CTC_Lakh < 12) return '8-12L';
        if (r.Annual_CTC_Lakh < 18) return '12-18L';
        return '18L+';
      },
      'order',
      ctcOrder
    ),
    byPromoGapBand: groupByKey(
      records,
      (r) => {
        if (r.Years_Since_Promotion < 1) return '< 1 yr';
        if (r.Years_Since_Promotion < 2) return '1-2 yrs';
        if (r.Years_Since_Promotion < 3) return '2-3 yrs';
        return '3+ yrs';
      },
      'order',
      promoOrder
    ),
    exitReasonsAll: computeExitReasons(exits),
    exitReasonsHighPerf: computeExitReasons(highPerfExits),
    monthlyExits,
  };
}

export function buildStoryNarrative(
  analytics: AttritionAnalytics,
  baseline: AttritionAnalytics,
  filters: FilterState
): StoryNarrative {
  if (analytics.totalHeadcount === 0) {
    return {
      headline: 'No employee records match the current filter criteria.',
      context: 'Adjust or reset the active cohort filters to restore visibility into attrition patterns.',
      insight: 'No exits or active headcount are present in the selected slice.',
      actions: [],
    };
  }

  const activeFilters: string[] = [];
  if (filters.department !== 'All') activeFilters.push(filters.department);
  if (filters.jobLevel !== 'All') activeFilters.push(filters.jobLevel);
  if (filters.location !== 'All') activeFilters.push(filters.location);
  if (filters.workMode !== 'All') activeFilters.push(`${filters.workMode} work mode`);
  if (filters.overtime !== 'All') activeFilters.push(`Overtime = ${filters.overtime}`);
  if (filters.exitType !== 'All') activeFilters.push(`${filters.exitType} filter`);

  const scopeLabel = activeFilters.length > 0 ? activeFilters.join(' · ') : 'all 7 departments and 5 locations';

  const topDept = analytics.byDepartment[0];
  const secondDept = analytics.byDepartment[1];
  const topLevel = [...analytics.byJobLevel].sort((a, b) => b.rate - a.rate)[0];
  const topLoc = analytics.byLocation[0];

  const otYes = analytics.byOvertime.find((b) => b.label === 'Overtime: Yes');
  const otNo = analytics.byOvertime.find((b) => b.label === 'Overtime: No');
  const otGap = otYes && otNo ? round2(otYes.rate - otNo.rate) : 0;

  const topReason = analytics.exitReasonsAll[0];
  const secondReason = analytics.exitReasonsAll[1];

  const lowSat = analytics.bySatisfaction.filter((s) => s.label === '1' || s.label === '2');
  const lowSatTotal = lowSat.reduce((a, b) => a + b.total, 0);
  const lowSatExits = lowSat.reduce((a, b) => a + b.exits, 0);
  const lowSatRate = lowSatTotal > 0 ? round2((lowSatExits / lowSatTotal) * 100) : 0;

  const lowMgr = analytics.byManagerRating.filter((s) => s.label === '1' || s.label === '2');
  const lowMgrTotal = lowMgr.reduce((a, b) => a + b.total, 0);
  const lowMgrExits = lowMgr.reduce((a, b) => a + b.exits, 0);
  const lowMgrRate = lowMgrTotal > 0 ? round2((lowMgrExits / lowMgrTotal) * 100) : 0;

  const highMgr = analytics.byManagerRating.filter((s) => s.label === '4' || s.label === '5');
  const highMgrTotal = highMgr.reduce((a, b) => a + b.total, 0);
  const highMgrExits = highMgr.reduce((a, b) => a + b.exits, 0);
  const highMgrRate = highMgrTotal > 0 ? round2((highMgrExits / highMgrTotal) * 100) : 0;

  const earlyTenure = analytics.byTenureBand.find((t) => t.label === '< 1 yr');

  const headline =
    analytics.totalExits > 0
      ? `${analytics.attritionRate.toFixed(1)}% attrition (${analytics.totalExits} exits across ${analytics.totalHeadcount.toLocaleString()} staff), with ${analytics.voluntaryShareOfExits.toFixed(1)}% voluntary${
          topDept ? ` and ${topDept.label} highest at ${topDept.rate.toFixed(1)}%` : ''
        }.`
      : `0.0% attrition in the selected view (${analytics.totalHeadcount.toLocaleString()} active employees, zero exits).`;

  const baselineComparison =
    activeFilters.length > 0
      ? ` This compares with the full organization baseline of ${baseline.attritionRate.toFixed(1)}% (${baseline.totalExits} of ${baseline.totalHeadcount.toLocaleString()}).`
      : '';

  const context = `Across ${scopeLabel} (Apr 2025 – Mar 2026), ${analytics.totalExits.toLocaleString()} of ${analytics.totalHeadcount.toLocaleString()} employees exited (${analytics.attritionRate.toFixed(1)}% attrition). Voluntary departures account for ${analytics.voluntaryExits.toLocaleString()} exits (${analytics.voluntaryShareOfExits.toFixed(1)}% of all exits), while involuntary exits account for ${analytics.involuntaryExits.toLocaleString()}. Leavers averaged ${analytics.avgTenureLeavers.toFixed(2)} years of tenure versus ${analytics.avgTenureStayers.toFixed(2)} years for active employees.${baselineComparison}`;

  const hotspotsText = [
    topDept ? `${topDept.label} (${topDept.rate.toFixed(1)}%, ${topDept.exits}/${topDept.total})` : '',
    secondDept ? `${secondDept.label} (${secondDept.rate.toFixed(1)}%, ${secondDept.exits}/${secondDept.total})` : '',
    topLevel ? `${topLevel.label} (${topLevel.rate.toFixed(1)}%)` : '',
    topLoc ? `${topLoc.label} (${topLoc.rate.toFixed(1)}%)` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const otText =
    otYes && otNo
      ? `Overtime is strongly associated with higher turnover (${otYes.rate.toFixed(1)}% with overtime vs. ${otNo.rate.toFixed(1)}% without, +${otGap.toFixed(1)} pts). `
      : '';

  const satMgrText =
    lowSatTotal > 0 && lowMgrTotal > 0
      ? `Low job satisfaction (ratings 1–2: ${lowSatRate.toFixed(1)}% attrition) and low manager ratings (1–2: ${lowMgrRate.toFixed(1)}% vs. ${highMgrRate.toFixed(1)}% for ratings 4–5) also show clear associations with exits. `
      : '';

  const ctcEarlyText = `Leavers averaged ₹${analytics.avgCtcLeavers.toFixed(2)}L CTC vs. ₹${analytics.avgCtcStayers.toFixed(2)}L for stayers${
    earlyTenure ? `, and first-year employees (<1 yr) exited at ${earlyTenure.rate.toFixed(1)}%` : ''
  }. `;

  const highPerfText = `Critically, strong performers (Performance Rating 4 or 5) experienced ${analytics.highPerfRate.toFixed(1)}% attrition (${analytics.highPerfExits} exits out of ${analytics.highPerfTotal}), led by ${
    analytics.exitReasonsHighPerf[0]
      ? `${analytics.exitReasonsHighPerf[0].reason} (${analytics.exitReasonsHighPerf[0].count} exits)`
      : 'voluntary departures'
  }${
    topReason
      ? `; across all exits, ${topReason.reason} (${topReason.count})${secondReason ? ` and ${secondReason.reason} (${secondReason.count})` : ''} are the top recorded reasons.`
      : '.'
  }`;

  const insight = `Attrition concentrates in ${hotspotsText || 'frontline cohorts'}. ${otText}${satMgrText}${ctcEarlyText}${highPerfText}`;

  const targetDeptLabel = topDept ? `${topDept.label}${secondDept ? ` & ${secondDept.label}` : ''}` : 'high-attrition departments';
  const targetLocLabel = topLoc ? topLoc.label : 'priority hubs';
  const currentRateTarget = Math.max(0, round2(analytics.attritionRate - 4));
  const otTarget = otYes ? Math.max(0, round2(otYes.rate - 8)) : 25;

  const actions: RecommendedAction[] = [
    {
      priority: 'Action 01',
      title: 'Rebalance Overtime & Roster Coverage in High-Volume Teams',
      targetCohort: `${targetDeptLabel} (${topLevel ? topLevel.label : 'Entry & Executive cohorts'})`,
      actionDetail: `Audit overtime triggers and shift handovers where overtime is associated with ${
        otYes ? `${otYes.rate.toFixed(1)}%` : 'elevated'
      } attrition, cap recurring overtime weeks, and introduce flexible workload buffers in ${targetLocLabel}.`,
      successMetric: `Reduce overtime-cohort attrition from ${otYes ? otYes.rate.toFixed(1) : analytics.attritionRate.toFixed(1)}% toward ${otTarget.toFixed(1)}% and cut Work-life balance exits by 25% over 2 quarters.`,
    },
    {
      priority: 'Action 02',
      title: 'Structured Manager Coaching & 90-Day Early-Tenure Check-ins',
      targetCohort: `First-year joiners (<1 yr tenure: ${earlyTenure ? `${earlyTenure.rate.toFixed(1)}%` : 'high'} rate) & teams with manager ratings 1–2`,
      actionDetail: `Roll out mandatory 30/60/90-day onboarding check-ins and peer/HRBP coaching for managers across cohorts where low manager ratings (1–2) align with ${lowMgrRate.toFixed(1)}% attrition (focusing on process support, never punitive individual scoring).`,
      successMetric: `Lower <1 yr attrition below 25% and reduce Manager relationship exits (${analytics.exitReasonsAll.find((e) => e.reason === 'Manager relationship')?.count ?? 0} exits currently) by 30% in 6 months.`,
    },
    {
      priority: 'Action 03',
      title: 'Market Pay Benchmarking & Transparent Career Pathing for Strong Performers',
      targetCohort: `Strong performers (Rating 4–5: ${analytics.highPerfExits} exits) & <8L CTC bands`,
      actionDetail: `Conduct targeted market-pay benchmarking for entry/executive roles where leavers average ₹${analytics.avgCtcLeavers.toFixed(2)}L vs. ₹${analytics.avgCtcStayers.toFixed(2)}L for stayers, and formalize 12–18 month progression milestones to retain high performers.`,
      successMetric: `Bring Rating 4–5 attrition from ${analytics.highPerfRate.toFixed(1)}% below 20% and lift overall selection attrition from ${analytics.attritionRate.toFixed(1)}% toward ${currentRateTarget.toFixed(1)}% within 2 review cycles.`,
    },
  ];

  return { headline, context, insight, actions };
}

export function buildBusinessAnswers(analytics: AttritionAnalytics): BusinessQuestionAnswer[] {
  if (analytics.totalHeadcount === 0) {
    return [
      {
        id: 'q1',
        question: '1. What is the overall attrition rate, and how much of it is voluntary?',
        summary: 'No matching records.',
        detail: 'Reset filters to view attrition metrics.',
      },
    ];
  }

  const topDept = analytics.byDepartment[0];
  const secondDept = analytics.byDepartment[1];
  const topLevel = [...analytics.byJobLevel].sort((a, b) => b.rate - a.rate)[0];
  const topLoc = analytics.byLocation[0];

  const otYes = analytics.byOvertime.find((b) => b.label === 'Overtime: Yes');
  const otNo = analytics.byOvertime.find((b) => b.label === 'Overtime: No');

  const satLow = analytics.bySatisfaction.filter((s) => Number(s.label) <= 2);
  const satLowRate = (() => {
    const t = satLow.reduce((a, b) => a + b.total, 0);
    const e = satLow.reduce((a, b) => a + b.exits, 0);
    return t > 0 ? round2((e / t) * 100) : 0;
  })();
  const satMid = analytics.bySatisfaction.filter((s) => Number(s.label) === 3 || Number(s.label) === 4);
  const satMidRate = (() => {
    const t = satMid.reduce((a, b) => a + b.total, 0);
    const e = satMid.reduce((a, b) => a + b.exits, 0);
    return t > 0 ? round2((e / t) * 100) : 0;
  })();

  const mgrLow = analytics.byManagerRating.filter((s) => Number(s.label) <= 2);
  const mgrLowRate = (() => {
    const t = mgrLow.reduce((a, b) => a + b.total, 0);
    const e = mgrLow.reduce((a, b) => a + b.exits, 0);
    return t > 0 ? round2((e / t) * 100) : 0;
  })();
  const mgrHigh = analytics.byManagerRating.filter((s) => Number(s.label) >= 4);
  const mgrHighRate = (() => {
    const t = mgrHigh.reduce((a, b) => a + b.total, 0);
    const e = mgrHigh.reduce((a, b) => a + b.exits, 0);
    return t > 0 ? round2((e / t) * 100) : 0;
  })();

  const earlyTen = analytics.byTenureBand.find((b) => b.label === '< 1 yr');
  const promo3Plus = analytics.byPromoGapBand.find((b) => b.label === '3+ yrs');

  const hpTop1 = analytics.exitReasonsHighPerf[0];
  const hpTop2 = analytics.exitReasonsHighPerf[1];
  const hpTop3 = analytics.exitReasonsHighPerf[2];

  return [
    {
      id: 'q1',
      question: '1. What is the overall attrition rate, and how much of it is voluntary?',
      summary: `${analytics.attritionRate.toFixed(2)}% overall (${analytics.totalExits} / ${analytics.totalHeadcount}) · ${analytics.voluntaryShareOfExits.toFixed(2)}% voluntary`,
      detail: `Of ${analytics.totalHeadcount.toLocaleString()} employees in the current selection, ${analytics.totalExits.toLocaleString()} exited (${analytics.attritionRate.toFixed(2)}%). ${analytics.voluntaryExits.toLocaleString()} exits (${analytics.voluntaryShareOfExits.toFixed(2)}% of exits) were Voluntary and ${analytics.involuntaryExits.toLocaleString()} (${(100 - analytics.voluntaryShareOfExits).toFixed(2)}%) were Involuntary.`,
    },
    {
      id: 'q2',
      question: '2. Which departments, job levels and locations have the highest attrition rates?',
      summary: `${topDept ? `${topDept.label} (${topDept.rate.toFixed(1)}%)` : '—'} · ${topLevel ? `${topLevel.label} (${topLevel.rate.toFixed(1)}%)` : '—'} · ${topLoc ? `${topLoc.label} (${topLoc.rate.toFixed(1)}%)` : '—'}`,
      detail: `Departments: ${topDept ? `${topDept.label} (${topDept.rate.toFixed(2)}%, ${topDept.exits}/${topDept.total})` : 'N/A'}${
        secondDept ? ` and ${secondDept.label} (${secondDept.rate.toFixed(2)}%, ${secondDept.exits}/${secondDept.total})` : ''
      }. Job Level: ${topLevel ? `${topLevel.label} (${topLevel.rate.toFixed(2)}%, ${topLevel.exits}/${topLevel.total})` : 'N/A'}. Location: ${
        topLoc ? `${topLoc.label} (${topLoc.rate.toFixed(2)}%, ${topLoc.exits}/${topLoc.total})` : 'N/A'
      }.`,
    },
    {
      id: 'q3',
      question: '3. How are overtime, satisfaction, manager rating, pay, tenure and promotion gap related to attrition?',
      summary: `Overtime (${otYes ? otYes.rate.toFixed(1) : '—'}% vs ${otNo ? otNo.rate.toFixed(1) : '—'}%), low satisfaction (${satLowRate.toFixed(1)}%), and lower CTC (₹${analytics.avgCtcLeavers.toFixed(2)}L vs ₹${analytics.avgCtcStayers.toFixed(2)}L) show strongest associations.`,
      detail: `Associations observed (not causal proof): Overtime = Yes shows ${otYes ? otYes.rate.toFixed(2) : '—'}% vs. ${otNo ? otNo.rate.toFixed(2) : '—'}% for Overtime = No. Satisfaction 1–2 shows ${satLowRate.toFixed(2)}% vs. ${satMidRate.toFixed(2)}% for 3–4. Manager Rating 1–2 shows ${mgrLowRate.toFixed(2)}% vs. ${mgrHighRate.toFixed(2)}% for 4–5. Leavers earn ₹${analytics.avgCtcLeavers.toFixed(2)}L avg CTC vs. ₹${analytics.avgCtcStayers.toFixed(2)}L for stayers. Tenure <1 yr shows ${earlyTen ? earlyTen.rate.toFixed(2) : '—'}% attrition (avg leaver tenure ${analytics.avgTenureLeavers.toFixed(2)} yrs). Promotion gap averages ${analytics.avgPromoGapLeavers.toFixed(2)} yrs for leavers vs. ${analytics.avgPromoGapStayers.toFixed(2)} yrs for stayers (${promo3Plus ? `3+ yrs gap: ${promo3Plus.rate.toFixed(2)}%` : 'see factor chart'}).`,
    },
    {
      id: 'q4',
      question: '4. Are strong performers (rating 4 or 5) leaving, and why?',
      summary: `Yes — ${analytics.highPerfExits} of ${analytics.highPerfTotal} strong performers exited (${analytics.highPerfRate.toFixed(2)}%), led by ${hpTop1 ? hpTop1.reason : 'N/A'}.`,
      detail: `Employees rated 4 or 5 recorded a ${analytics.highPerfRate.toFixed(2)}% attrition rate (${analytics.highPerfExits} exits out of ${analytics.highPerfTotal}). Top exit reasons among strong performers: ${[
        hpTop1 ? `${hpTop1.reason} (${hpTop1.count}, ${hpTop1.shareOfExits.toFixed(1)}%)` : '',
        hpTop2 ? `${hpTop2.reason} (${hpTop2.count}, ${hpTop2.shareOfExits.toFixed(1)}%)` : '',
        hpTop3 ? `${hpTop3.reason} (${hpTop3.count}, ${hpTop3.shareOfExits.toFixed(1)}%)` : '',
      ]
        .filter(Boolean)
        .join(', ')}.`,
    },
    {
      id: 'q5',
      question: '5. What three actions should HR take first, and how will success be measured?',
      summary: '1) Overtime rebalancing, 2) Manager coaching & 90-day onboarding, 3) Pay benchmarking & career paths.',
      detail:
        'Measure success quarterly via: (1) Overtime-cohort attrition rate & Work-life balance exit share, (2) First-year (<1 yr) attrition rate & Manager-relationship exit count, and (3) Rating 4–5 attrition rate & overall voluntary attrition delta.',
    },
  ];
}
