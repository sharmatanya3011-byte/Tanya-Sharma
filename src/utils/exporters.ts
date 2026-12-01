import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  AttritionAnalytics,
  BusinessQuestionAnswer,
  EmployeeRecord,
  FilterState,
  StoryNarrative,
} from '../types/hr';

function buildFilterLabel(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(`Dept: ${filters.department}`);
  if (filters.jobLevel !== 'All') parts.push(`Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') parts.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') parts.push(`Work Mode: ${filters.workMode}`);
  if (filters.overtime !== 'All') parts.push(`Overtime: ${filters.overtime}`);
  if (filters.exitType !== 'All') parts.push(`Exit Type: ${filters.exitType}`);
  if (filters.search.trim()) parts.push(`Search: "${filters.search.trim()}"`);
  return parts.length > 0 ? parts.join(' | ') : 'All Employees (Unfiltered)';
}

export function exportFilteredCsv(records: EmployeeRecord[]): void {
  const worksheet = XLSX.utils.json_to_sheet(records);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'AttritionLens_Filtered_Data.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFilteredExcel(
  records: EmployeeRecord[],
  analytics: AttritionAnalytics,
  story: StoryNarrative,
  filters: FilterState
): void {
  const summaryRows = [
    { Metric: 'Filter Scope', Value: buildFilterLabel(filters) },
    { Metric: 'Headcount (Selection)', Value: analytics.totalHeadcount },
    { Metric: 'Total Exits', Value: analytics.totalExits },
    { Metric: 'Attrition Rate (%)', Value: analytics.attritionRate },
    { Metric: 'Voluntary Exits', Value: analytics.voluntaryExits },
    { Metric: 'Voluntary Share of Exits (%)', Value: analytics.voluntaryShareOfExits },
    { Metric: 'Avg Tenure of Leavers (Years)', Value: analytics.avgTenureLeavers },
    { Metric: 'Avg Tenure of Stayers (Years)', Value: analytics.avgTenureStayers },
    { Metric: 'Strong Performers (4-5) Attrition Rate (%)', Value: analytics.highPerfRate },
    { Metric: 'Headline Finding', Value: story.headline },
    { Metric: 'Context', Value: story.context },
    { Metric: 'Insight', Value: story.insight },
    ...story.actions.map((a) => ({
      Metric: `${a.priority}: ${a.title}`,
      Value: `${a.actionDetail} | Measure: ${a.successMetric}`,
    })),
  ];

  const wb = XLSX.utils.book_new();
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  const wsData = XLSX.utils.json_to_sheet(records);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive Story Summary');
  XLSX.utils.book_append_sheet(wb, wsData, 'Filtered Cohort Data');
  XLSX.writeFile(wb, 'AttritionLens_Report.xlsx');
}

export function exportStoryPdf(
  analytics: AttritionAnalytics,
  story: StoryNarrative,
  answers: BusinessQuestionAnswer[],
  filters: FilterState,
  datasetName: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = 16;

  const checkPageBreak = (needed = 14) => {
    if (y + needed > 280) {
      doc.addPage();
      y = 16;
    }
  };

  const addWrappedText = (text: string, fontSize: number, style: 'normal' | 'bold' = 'normal', color = [30, 41, 59]) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      checkPageBreak(6);
      doc.text(line, margin, y);
      y += fontSize * 0.44;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('AttritionLens: HR Attrition Story Brief', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Dataset: ${datasetName}  |  Scope: ${buildFilterLabel(filters)}`, margin, y);
  y += 4;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // KPI strip in PDF
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Headcount: ${analytics.totalHeadcount}   |   Exits: ${analytics.totalExits}   |   Attrition Rate: ${analytics.attritionRate.toFixed(2)}%   |   Voluntary Share: ${analytics.voluntaryShareOfExits.toFixed(1)}%   |   Avg Leaver Tenure: ${analytics.avgTenureLeavers.toFixed(2)} yrs`,
    margin,
    y
  );
  y += 7;

  // Headline
  addWrappedText('HEADLINE FINDING', 8, 'bold', [100, 116, 139]);
  y += 1;
  addWrappedText(story.headline, 11, 'bold', [15, 23, 42]);
  y += 4;

  // Context
  addWrappedText('01. CONTEXT', 8, 'bold', [100, 116, 139]);
  y += 1;
  addWrappedText(story.context, 9.5, 'normal', [51, 65, 85]);
  y += 4;

  // Insight
  addWrappedText('02. INSIGHT (ASSOCIATIONS OBSERVED)', 8, 'bold', [100, 116, 139]);
  y += 1;
  addWrappedText(story.insight, 9.5, 'normal', [51, 65, 85]);
  y += 5;

  // Recommended Actions
  addWrappedText('03. RECOMMENDED ACTIONS & SUCCESS METRICS', 8, 'bold', [100, 116, 139]);
  y += 2;
  for (const act of story.actions) {
    checkPageBreak(18);
    addWrappedText(`${act.priority}: ${act.title} (${act.targetCohort})`, 9.5, 'bold', [15, 23, 42]);
    addWrappedText(act.actionDetail, 9, 'normal', [51, 65, 85]);
    addWrappedText(`Success Measure: ${act.successMetric}`, 8.5, 'normal', [13, 148, 136]);
    y += 3;
  }

  y += 2;
  checkPageBreak(16);
  addWrappedText('KEY BUSINESS QUESTIONS ANSWERED', 8, 'bold', [100, 116, 139]);
  y += 2;
  for (const ans of answers) {
    checkPageBreak(15);
    addWrappedText(ans.question, 9, 'bold', [15, 23, 42]);
    addWrappedText(ans.detail, 8.5, 'normal', [51, 65, 85]);
    y += 2.5;
  }

  doc.save('AttritionLens_Story_Brief.pdf');
}
