import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import {
  DEFAULT_CONFIG,
  ValidationError,
  filterRecords,
  paginateRecords,
  seedRecords,
  summarizeRecords,
  type AttendanceStatus,
} from '../engine/attendanceEngine';

const STATUS_OPTIONS: Array<{ value: AttendanceStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PRESENT', label: 'Present' },
  { value: 'LATE', label: 'Late' },
  { value: 'EXCUSED', label: 'Excused' },
  { value: 'ABSENT', label: 'Absent' },
];

function statusTextClass(status: AttendanceStatus): string {
  switch (status) {
    case 'PRESENT':
      return 'text-emerald-700';
    case 'LATE':
      return 'text-amber-700';
    case 'EXCUSED':
      return 'text-slate-600';
    case 'ABSENT':
      return 'text-red-700';
  }
}

export function SimulatorView() {
  const [seedNonce, setSeedNonce] = useState(0);
  const [emptyMode, setEmptyMode] = useState(false);
  const [rawQuery, setRawQuery] = useState(DEFAULT_CONFIG.defaultQuery);
  const [departmentInput, setDepartmentInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | 'ALL'>('ALL');
  const [pageInput, setPageInput] = useState('1');
  const [pageSizeInput, setPageSizeInput] = useState(String(DEFAULT_CONFIG.defaultPageSize));

  const seeded = useMemo(() => {
    void seedNonce;
    const t0 = performance.now();
    const records = emptyMode ? [] : seedRecords(DEFAULT_CONFIG);
    const seedMs = performance.now() - t0;
    return { records, seedMs };
  }, [emptyMode, seedNonce]);

  const result = useMemo(() => {
    const requestedPage = Number.parseInt(pageInput, 10);
    const requestedPageSize = Number.parseInt(pageSizeInput, 10);

    try {
      const f0 = performance.now();
      const filtered = filterRecords(
        seeded.records,
        DEFAULT_CONFIG,
        rawQuery,
        departmentInput,
        statusFilter
      );
      const filterMs = performance.now() - f0;

      const s0 = performance.now();
      const summary = summarizeRecords(filtered.matched);
      const summaryMs = performance.now() - s0;

      const page = paginateRecords(
        filtered.matched,
        DEFAULT_CONFIG,
        Number.isNaN(requestedPage) ? 1 : requestedPage,
        Number.isNaN(requestedPageSize) ? 0 : requestedPageSize
      );

      return {
        error: null as string | null,
        sanitizedQuery: filtered.sanitizedQuery,
        normalizedDepartment: filtered.normalizedDepartment,
        filterMs,
        summaryMs,
        summary,
        page,
      };
    } catch (err) {
      const message =
        err instanceof ValidationError
          ? `Validation error: ${err.message}`
          : 'Application error: Unable to complete request.';
      return {
        error: message,
        sanitizedQuery: '',
        normalizedDepartment: '',
        filterMs: 0,
        summaryMs: 0,
        summary: null,
        page: null,
      };
    }
  }, [seeded.records, rawQuery, departmentInput, statusFilter, pageInput, pageSizeInput]);

  const resetAll = () => {
    setEmptyMode(false);
    setRawQuery(DEFAULT_CONFIG.defaultQuery);
    setDepartmentInput('');
    setStatusFilter('ALL');
    setPageInput('1');
    setPageSizeInput(String(DEFAULT_CONFIG.defaultPageSize));
  };

  const formatRawDisplay = (text: string) =>
    text
      .replace(/\u0000/g, '\\u0000')
      .replace(/\u001b/g, '\\u001B')
      .replace(/\u007f/g, '\\u007F')
      .replace(/\t/g, '\\t')
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n');

  const queryHadControlChars = /[\u0000-\u001f\u007f-\u009f]/.test(rawQuery);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            Live attendance portal simulator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Runs the exact validation, sanitization, filtering, summary, and clamping logic on 45,000 records in your browser.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setSeedNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Re-seed 45k</span>
          </button>
          <button
            type="button"
            onClick={resetAll}
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            Reset defaults
          </button>
        </div>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
          <label className="block lg:col-span-4">
            <span className="mb-1.5 block text-xs font-medium text-slate-700">
              Search query <span className="font-normal text-slate-400">(max {DEFAULT_CONFIG.maxQueryLength} chars)</span>
            </span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={rawQuery}
                onChange={(e) => {
                  setRawQuery(e.target.value);
                  setPageInput('1');
                }}
                placeholder="Student ID, name, course, or status"
                className="w-full rounded-md border border-slate-300 bg-white py-2 pl-8 pr-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
              />
            </div>
          </label>

          <label className="block lg:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-slate-700">Department</span>
            <input
              type="text"
              list="dept-options"
              value={departmentInput}
              onChange={(e) => {
                setDepartmentInput(e.target.value);
                setPageInput('1');
              }}
              placeholder="All"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
            />
            <datalist id="dept-options">
              {DEFAULT_CONFIG.departments.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </label>

          <label className="block lg:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-slate-700">Status</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as AttendanceStatus | 'ALL');
                setPageInput('1');
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block lg:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-slate-700">Page</span>
            <input
              type="number"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
            />
          </label>

          <label className="block lg:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-slate-700">
              Page size <span className="font-normal text-slate-400">(1–{DEFAULT_CONFIG.maxPageSize})</span>
            </span>
            <input
              type="number"
              value={pageSizeInput}
              onChange={(e) => setPageSizeInput(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <span className="mr-1 text-xs text-slate-500">Try edge case:</span>
          <button
            type="button"
            onClick={() => {
              setEmptyMode(false);
              setRawQuery('\u0000CS\t\t101\u001B');
              setDepartmentInput('');
              setPageInput('1');
            }}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
          >
            Control characters
          </button>
          <button
            type="button"
            onClick={() => {
              setEmptyMode(false);
              setRawQuery('a'.repeat(DEFAULT_CONFIG.maxQueryLength + 1));
            }}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
          >
            Oversized query (65)
          </button>
          <button
            type="button"
            onClick={() => {
              setEmptyMode(false);
              setRawQuery('');
              setDepartmentInput('ASTRO');
            }}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
          >
            Unknown department
          </button>
          <button
            type="button"
            onClick={() => {
              setEmptyMode(false);
              setRawQuery('CS');
              setDepartmentInput('');
              setPageInput('99999');
              setPageSizeInput('500');
            }}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
          >
            Clamp page &amp; size
          </button>
          <button
            type="button"
            onClick={() => setEmptyMode((prev) => !prev)}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              emptyMode
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {emptyMode ? 'Restore 45,000 rows' : 'Empty dataset'}
          </button>
        </div>

        {queryHadControlChars && !result.error && (
          <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Control characters stripped cleanly: <span className="font-mono">{formatRawDisplay(rawQuery)}</span>
            {' '}→ <span className="font-mono font-medium">&ldquo;{result.sanitizedQuery}&rdquo;</span>
          </div>
        )}

        {result.error && (
          <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800">
            {result.error}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white px-5 py-4">
          <div className="text-xs text-slate-500">Dataset size</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {seeded.records.length.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Seed {seeded.seedMs.toFixed(1)} ms · Java budget {DEFAULT_CONFIG.seedBudgetMs} ms
          </div>
        </div>
        <div className="bg-white px-5 py-4">
          <div className="text-xs text-slate-500">Matched records</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {result.summary ? result.summary.totalRecords.toLocaleString() : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {result.error
              ? 'Query rejected before filter'
              : `Filter ${result.filterMs.toFixed(1)} ms · Java budget ${DEFAULT_CONFIG.filterBudgetMs} ms`}
          </div>
        </div>
        <div className="bg-white px-5 py-4">
          <div className="text-xs text-slate-500">Attendance rate</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {result.summary ? `${result.summary.attendanceRatePercent.toFixed(2)}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {result.error
              ? 'Summary skipped'
              : `Summary ${result.summaryMs.toFixed(1)} ms · Java budget ${DEFAULT_CONFIG.summaryBudgetMs} ms`}
          </div>
        </div>
        <div className="bg-white px-5 py-4">
          <div className="text-xs text-slate-500">Avg minutes late</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {result.summary ? `${result.summary.averageMinutesLate.toFixed(2)}m` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            Browser JS timings (not JVM)
          </div>
        </div>
      </div>

      {!result.error && result.summary && result.page && (
        <>
          {result.summary.byDepartment.length > 0 && (
            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
                <h2 className="text-sm font-semibold text-slate-900">Department summary</h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {result.summary.byDepartment.length} departments
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="px-5 py-2.5 font-medium">Department</th>
                      <th className="px-4 py-2.5 text-right font-medium">Total</th>
                      <th className="px-4 py-2.5 text-right font-medium">Present</th>
                      <th className="px-4 py-2.5 text-right font-medium">Late</th>
                      <th className="px-4 py-2.5 text-right font-medium">Excused</th>
                      <th className="px-4 py-2.5 text-right font-medium">Absent</th>
                      <th className="px-5 py-2.5 text-right font-medium">Attendance rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-slate-800">
                    {result.summary.byDepartment.map((dept) => (
                      <tr key={dept.department} className="hover:bg-slate-50">
                        <td className="px-5 py-2.5 font-medium text-slate-900">{dept.department}</td>
                        <td className="px-4 py-2.5 text-right">{dept.totalRecords.toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-right text-emerald-700">{dept.presentCount.toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-right text-amber-700">{dept.lateCount.toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-right text-slate-600">{dept.excusedCount.toLocaleString()}</td>
                        <td className="px-4 py-2.5 text-right text-red-700">{dept.absentCount.toLocaleString()}</td>
                        <td className="px-5 py-2.5 text-right font-medium text-slate-900">
                          {dept.attendanceRatePercent.toFixed(2)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                <h2 className="mr-1 text-sm font-semibold text-slate-900">Paginated records</h2>
                <span>
                  Page {result.page.page} of {result.page.totalPages}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {result.page.totalItems.toLocaleString()} matched
                </span>
                {result.page.pageClamped && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-amber-700">
                      Page clamped from {result.page.requestedPage}
                    </span>
                  </>
                )}
                {result.page.pageSizeClamped && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-amber-700">
                      Size clamped from {result.page.requestedPageSize} to {result.page.pageSize}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={result.page.page <= 1}
                  onClick={() => setPageInput(String(Math.max(1, result.page!.page - 1)))}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={result.page.page >= result.page.totalPages}
                  onClick={() => setPageInput(String(Math.min(result.page!.totalPages, result.page!.page + 1)))}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="px-5 py-2.5 text-right font-medium">ID</th>
                    <th className="px-4 py-2.5 font-medium">Student ID</th>
                    <th className="px-4 py-2.5 font-medium">Student name</th>
                    <th className="px-4 py-2.5 font-medium">Dept</th>
                    <th className="px-4 py-2.5 font-medium">Course</th>
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 text-right font-medium">Late (min)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {result.page.items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                        No attendance records match the active filter. Try resetting defaults or restoring the 45,000-row dataset.
                      </td>
                    </tr>
                  ) : (
                    result.page.items.map((row) => (
                      <tr key={row.recordId} className="h-[38px] hover:bg-slate-50">
                        <td className="px-5 py-2 text-right font-mono tabular-nums text-slate-500">
                          {row.recordId}
                        </td>
                        <td className="px-4 py-2 font-mono tabular-nums text-slate-900">{row.studentId}</td>
                        <td className="px-4 py-2 text-slate-900">{row.studentName}</td>
                        <td className="px-4 py-2 font-mono text-slate-700">{row.department}</td>
                        <td className="px-4 py-2 font-mono tabular-nums text-slate-700">{row.courseCode}</td>
                        <td className="px-4 py-2 font-mono tabular-nums text-slate-600">{row.sessionDate}</td>
                        <td className={`px-4 py-2 font-medium ${statusTextClass(row.status)}`}>
                          {row.status === 'PRESENT'
                            ? 'Present'
                            : row.status === 'LATE'
                              ? 'Late'
                              : row.status === 'EXCUSED'
                                ? 'Excused'
                                : 'Absent'}
                        </td>
                        <td className="px-5 py-2 text-right font-mono tabular-nums text-slate-600">
                          {row.minutesLate > 0 ? row.minutesLate : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
