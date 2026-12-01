import { Download, RotateCcw } from 'lucide-react';
import { FilterState } from '../types/hr';

interface FilterToolbarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  departments: string[];
  jobLevels: string[];
  locations: string[];
  workModes: string[];
  hasActiveFilters: boolean;
  datasetName: string;
  totalRecords: number;
  filteredRecords: number;
  onExportPdf: () => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
}

export function FilterToolbar({
  filters,
  onChange,
  onReset,
  departments,
  jobLevels,
  locations,
  workModes,
  hasActiveFilters,
  datasetName,
  totalRecords,
  filteredRecords,
  onExportPdf,
  onExportCsv,
  onExportExcel,
}: FilterToolbarProps) {
  const update = (key: keyof FilterState, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <section
      aria-label="Cohort filters and exports"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
          <span className="font-medium text-slate-700">{datasetName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Showing {filteredRecords.toLocaleString()} of {totalRecords.toLocaleString()} employees
          </span>
          <span aria-hidden="true">·</span>
          <span>Apr 2025 – Mar 2026</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Story PDF</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div>
          <label htmlFor="filter-department" className="block text-xs font-medium text-slate-600 mb-1.5">
            Department
          </label>
          <select
            id="filter-department"
            value={filters.department}
            onChange={(e) => update('department', e.target.value)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-level" className="block text-xs font-medium text-slate-600 mb-1.5">
            Job Level
          </label>
          <select
            id="filter-level"
            value={filters.jobLevel}
            onChange={(e) => update('jobLevel', e.target.value)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
          >
            <option value="All">All Levels</option>
            {jobLevels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-location" className="block text-xs font-medium text-slate-600 mb-1.5">
            Location
          </label>
          <select
            id="filter-location"
            value={filters.location}
            onChange={(e) => update('location', e.target.value)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
          >
            <option value="All">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-workmode" className="block text-xs font-medium text-slate-600 mb-1.5">
            Work Mode
          </label>
          <select
            id="filter-workmode"
            value={filters.workMode}
            onChange={(e) => update('workMode', e.target.value)}
            className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
          >
            <option value="All">All Work Modes</option>
            {workModes.map((wm) => (
              <option key={wm} value={wm}>
                {wm}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600 mb-1.5">Overtime</span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg h-10">
            {(['All', 'Yes', 'No'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => update('overtime', opt)}
                className={`text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filters.overtime === opt
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor="filter-exittype" className="block text-xs font-medium text-slate-600 mb-1.5">
              Exit Status
            </label>
            <select
              id="filter-exittype"
              value={filters.exitType}
              onChange={(e) => update('exitType', e.target.value)}
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
            >
              <option value="All">All Staff</option>
              <option value="Voluntary">Voluntary Exits</option>
              <option value="Involuntary">Involuntary Exits</option>
              <option value="Active">Active Only</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              title="Reset all filters"
              className="inline-flex items-center justify-center h-10 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
