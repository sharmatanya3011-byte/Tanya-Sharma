import { useMemo, useState } from 'react';
import { BUILTIN_HR_CSV } from './data/hrDatasetCsv';
import { EmployeeRecord, FilterState } from './types/hr';
import { parseCsvText, parseUploadedFile } from './utils/datasetParser';
import {
  applyFilters,
  buildBusinessAnswers,
  buildStoryNarrative,
  computeAnalytics,
} from './utils/analyticsEngine';
import { exportFilteredCsv, exportFilteredExcel, exportStoryPdf } from './utils/exporters';
import { TopBar } from './components/TopBar';
import { FilterToolbar } from './components/FilterToolbar';
import { KpiStrip } from './components/KpiStrip';
import { ChartsGrid } from './components/ChartsGrid';
import { StoryDesk } from './components/StoryDesk';
import { CohortTable } from './components/CohortTable';
import { UploadModal } from './components/UploadModal';

const INITIAL_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  workMode: 'All',
  overtime: 'All',
  exitType: 'All',
  search: '',
};

const INITIAL_PARSE = parseCsvText(BUILTIN_HR_CSV, 'Built-in HR Dataset (HR_Attrition_Dataset.csv)');

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>(INITIAL_PARSE.records);
  const [datasetName, setDatasetName] = useState<string>(INITIAL_PARSE.sourceLabel);
  const [isBuiltin, setIsBuiltin] = useState<boolean>(true);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [uploadOpen, setUploadOpen] = useState<boolean>(false);

  const departments = useMemo(
    () => Array.from(new Set(records.map((r) => r.Department))).sort(),
    [records]
  );
  const jobLevels = useMemo(
    () => Array.from(new Set(records.map((r) => r.Job_Level))).sort(),
    [records]
  );
  const locations = useMemo(
    () => Array.from(new Set(records.map((r) => r.Location))).sort(),
    [records]
  );
  const workModes = useMemo(
    () => Array.from(new Set(records.map((r) => r.Work_Mode))).sort(),
    [records]
  );

  const hasActiveFilters = useMemo(
    () =>
      filters.department !== 'All' ||
      filters.jobLevel !== 'All' ||
      filters.location !== 'All' ||
      filters.workMode !== 'All' ||
      filters.overtime !== 'All' ||
      filters.exitType !== 'All' ||
      filters.search.trim() !== '',
    [filters]
  );

  const baselineAnalytics = useMemo(() => computeAnalytics(records), [records]);
  const filteredRecords = useMemo(() => applyFilters(records, filters), [records, filters]);
  const analytics = useMemo(() => computeAnalytics(filteredRecords), [filteredRecords]);
  const story = useMemo(
    () => buildStoryNarrative(analytics, baselineAnalytics, filters),
    [analytics, baselineAnalytics, filters]
  );
  const answers = useMemo(() => buildBusinessAnswers(analytics), [analytics]);

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleToggleChartFilter = (key: 'department' | 'jobLevel' | 'location', value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key] === value ? 'All' : value,
    }));
  };

  const handleFileUpload = async (file: File) => {
    const parsed = await parseUploadedFile(file);
    if (parsed.error) {
      return { ok: false, message: parsed.error };
    }
    setRecords(parsed.records);
    setDatasetName(parsed.sourceLabel);
    setIsBuiltin(false);
    setFilters(INITIAL_FILTERS);
    return { ok: true };
  };

  const handleRestoreBuiltin = () => {
    setRecords(INITIAL_PARSE.records);
    setDatasetName(INITIAL_PARSE.sourceLabel);
    setIsBuiltin(true);
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar onOpenUpload={() => setUploadOpen(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Overview Header */}
        <section id="overview" className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            AttritionLens: HR Attrition Story Desk
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
            Executive workforce retention desk translating employee exit records into Context, Insight, and Action.
          </p>
        </section>

        {/* Interactive Cohort Filters & Exports */}
        <FilterToolbar
          filters={filters}
          onChange={setFilters}
          onReset={handleResetFilters}
          departments={departments}
          jobLevels={jobLevels}
          locations={locations}
          workModes={workModes}
          hasActiveFilters={hasActiveFilters}
          datasetName={datasetName}
          totalRecords={records.length}
          filteredRecords={filteredRecords.length}
          onExportPdf={() => exportStoryPdf(analytics, story, answers, filters, datasetName)}
          onExportCsv={() => exportFilteredCsv(filteredRecords)}
          onExportExcel={() => exportFilteredExcel(filteredRecords, analytics, story, filters)}
        />

        {/* Four Primary KPI Cards */}
        <KpiStrip analytics={analytics} baseline={baselineAnalytics} isFiltered={hasActiveFilters} />

        {/* Four Distinct Chart Types */}
        <ChartsGrid analytics={analytics} filters={filters} onToggleFilter={handleToggleChartFilter} />

        {/* Context-Insight-Action Story Desk & 5 Business Questions */}
        <StoryDesk story={story} answers={answers} />

        {/* Searchable, Sortable Filtered Cohort Table */}
        <CohortTable
          records={filteredRecords}
          searchQuery={filters.search}
          onSearchChange={(q) => setFilters((prev) => ({ ...prev, search: q }))}
          onResetFilters={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>AttritionLens: HR Attrition Story Desk</span>
          <span>Synthetic classroom dataset · Formula: (Attrition = Yes ÷ Selection) × 100 · Client-side analytics</span>
        </div>
      </footer>

      <UploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onFileSelected={handleFileUpload}
        onRestoreBuiltin={handleRestoreBuiltin}
        currentSourceName={datasetName}
        isBuiltin={isBuiltin}
      />
    </div>
  );
}
