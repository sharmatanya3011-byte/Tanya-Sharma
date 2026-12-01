import { useMemo, useState } from 'react';
import { ArrowUpDown, RotateCcw, Search } from 'lucide-react';
import { EmployeeRecord } from '../types/hr';

interface CohortTableProps {
  records: EmployeeRecord[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

type SortKey =
  | 'Employee_ID'
  | 'Department'
  | 'Job_Level'
  | 'Location'
  | 'Tenure_Years'
  | 'Annual_CTC_Lakh'
  | 'Job_Satisfaction'
  | 'Manager_Rating'
  | 'Performance_Rating'
  | 'Attrition';

const PAGE_SIZE = 12;

export function CohortTable({
  records,
  searchQuery,
  onSearchChange,
  onResetFilters,
  hasActiveFilters,
}: CohortTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('Employee_ID');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const sorted = useMemo(() => {
    const copy = [...records];
    copy.sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortAsc ? va - vb : vb - va;
      }
      return sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
    return copy;
  }, [records, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
    setPage(1);
  };

  return (
    <section id="cohort-data" aria-label="Employee cohort table" className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">Filtered Cohort Records</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {records.length.toLocaleString()} employee records matching current selection
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID, dept, location, reason..."
            aria-label="Search cohort records"
            className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
          />
        </div>
      </div>

      {records.length === 0 ? (
        <div className="py-12 text-center space-y-3 border border-dashed border-slate-200 rounded-xl">
          <p className="text-sm font-medium text-slate-800">No employee records match your active filters.</p>
          <p className="text-xs text-slate-500">Clear one or more filter selections to inspect cohort records.</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  {(
                    [
                      { key: 'Employee_ID', label: 'ID', align: 'left' },
                      { key: 'Department', label: 'Department', align: 'left' },
                      { key: 'Job_Level', label: 'Job Level', align: 'left' },
                      { key: 'Location', label: 'Location', align: 'left' },
                      { key: 'Tenure_Years', label: 'Tenure (yr)', align: 'right' },
                      { key: 'Annual_CTC_Lakh', label: 'CTC (₹L)', align: 'right' },
                      { key: 'Job_Satisfaction', label: 'Sat.', align: 'right' },
                      { key: 'Manager_Rating', label: 'Mgr.', align: 'right' },
                      { key: 'Performance_Rating', label: 'Perf.', align: 'right' },
                      { key: 'Attrition', label: 'Attrition', align: 'left' },
                    ] as const
                  ).map((col) => (
                    <th
                      key={col.key}
                      className={`py-2.5 px-3 font-medium whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={`inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ${
                          col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.label}</span>
                        <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />
                      </button>
                    </th>
                  ))}
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap text-left">Overtime</th>
                  <th className="py-2.5 px-3 font-medium whitespace-nowrap text-left">Exit Type / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((r) => (
                  <tr key={r.Employee_ID} className="h-10 hover:bg-slate-50/80 transition-colors">
                    <td className="px-3 font-mono text-slate-900 whitespace-nowrap">{r.Employee_ID}</td>
                    <td className="px-3 text-slate-800 whitespace-nowrap">{r.Department}</td>
                    <td className="px-3 text-slate-600 whitespace-nowrap">{r.Job_Level}</td>
                    <td className="px-3 text-slate-600 whitespace-nowrap">{r.Location}</td>
                    <td className="px-3 font-mono tabular-nums text-right text-slate-800">{r.Tenure_Years.toFixed(1)}</td>
                    <td className="px-3 font-mono tabular-nums text-right text-slate-800">
                      {r.Annual_CTC_Lakh.toFixed(2)}
                    </td>
                    <td className="px-3 font-mono tabular-nums text-right text-slate-700">{r.Job_Satisfaction}</td>
                    <td className="px-3 font-mono tabular-nums text-right text-slate-700">{r.Manager_Rating}</td>
                    <td className="px-3 font-mono tabular-nums text-right text-slate-700">{r.Performance_Rating}</td>
                    <td className="px-3 whitespace-nowrap">
                      <span className={r.Attrition === 'Yes' ? 'font-semibold text-red-700' : 'text-slate-500'}>
                        {r.Attrition}
                      </span>
                    </td>
                    <td className="px-3 text-slate-600 whitespace-nowrap">{r.Overtime}</td>
                    <td className="px-3 text-slate-600 whitespace-nowrap">
                      {r.Attrition === 'Yes' ? `${r.Exit_Type} · ${r.Exit_Reason}` : 'Active'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Page {safePage} of {totalPages} ({sorted.length.toLocaleString()} records)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
