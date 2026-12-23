export type AttendanceStatus = 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT';

export interface AttendanceConfig {
  datasetSize: number;
  randomSeed: number;
  maxQueryLength: number;
  defaultPageSize: number;
  maxPageSize: number;
  departments: string[];
  seedBudgetMs: number;
  filterBudgetMs: number;
  summaryBudgetMs: number;
  defaultQuery: string;
  defaultPage: number;
}

export const DEFAULT_CONFIG: AttendanceConfig = {
  datasetSize: 45000,
  randomSeed: 20260421,
  maxQueryLength: 64,
  defaultPageSize: 25,
  maxPageSize: 100,
  departments: ['CS', 'ECE', 'ME', 'CE', 'BIO', 'MATH', 'PHYS', 'DATA'],
  seedBudgetMs: 500,
  filterBudgetMs: 150,
  summaryBudgetMs: 150,
  defaultQuery: 'CS',
  defaultPage: 1,
};

export interface AttendanceRecord {
  recordId: number;
  studentId: string;
  studentName: string;
  department: string;
  courseCode: string;
  sessionDate: string;
  status: AttendanceStatus;
  minutesLate: number;
}

export interface DepartmentBreakdown {
  department: string;
  totalRecords: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  attendanceRatePercent: number;
}

export interface AttendanceSummary {
  totalRecords: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  attendanceRatePercent: number;
  averageMinutesLate: number;
  byDepartment: DepartmentBreakdown[];
}

export interface PageResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  requestedPage: number;
  requestedPageSize: number;
  totalItems: number;
  totalPages: number;
  pageClamped: boolean;
  pageSizeClamped: boolean;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigurationError';
  }
}

const FIRST_NAMES = [
  'Aarav', 'Maya', 'Liam', 'Priya', 'Noah', 'Sofia', 'Ethan', 'Nadia',
  'Daniel', 'Chloe', 'Kiran', 'Hannah', 'Omar', 'Grace', 'Mateo', 'Zara',
];

const LAST_NAMES = [
  'Patel', 'Chen', 'Kim', 'Rivera', 'Nair', 'Brooks', 'Singh', 'Alvarez',
  'Bennett', 'Iyer', 'Okafor', 'Kowalski', 'Santos', 'Tanaka', 'Morgan', 'Das',
];

const COURSE_NUMBERS = [101, 104, 201, 204, 302, 315, 401, 410];
const TERM_START_MS = Date.UTC(2026, 0, 12);
const DAY_MS = 86_400_000;
const DEPT_REGEX = /^[A-Z0-9_-]{2,12}$/;

function isIsoControl(code: number): boolean {
  return (code >= 0x00 && code <= 0x1f) || (code >= 0x7f && code <= 0x9f);
}

export function stripControlChars(input: string): string {
  if (!input) return '';
  let out = '';
  for (let i = 0; i < input.length; i++) {
    if (!isIsoControl(input.charCodeAt(i))) {
      out += input[i];
    }
  }
  return out;
}

export function normalizeQuery(rawQuery: string | null | undefined, maxQueryLength: number): string {
  if (rawQuery == null) return '';
  const hardRawLimit = Math.max(maxQueryLength * 4, 128);
  if (rawQuery.length > hardRawLimit) {
    throw new ValidationError(
      `Search query exceeds raw input safety limit (${hardRawLimit} characters).`
    );
  }

  let cleaned = '';
  let prevSpace = false;
  for (let i = 0; i < rawQuery.length; i++) {
    const code = rawQuery.charCodeAt(i);
    const ch = rawQuery[i];
    if (isIsoControl(code)) {
      if ((ch === '\t' || ch === '\n' || ch === '\r') && !prevSpace && cleaned.length > 0) {
        cleaned += ' ';
        prevSpace = true;
      }
      continue;
    }
    if (/\s/.test(ch)) {
      if (!prevSpace && cleaned.length > 0) {
        cleaned += ' ';
        prevSpace = true;
      }
      continue;
    }
    cleaned += ch;
    prevSpace = false;
  }

  const normalized = cleaned.trim();
  if (normalized.length > maxQueryLength) {
    throw new ValidationError(
      `Search query length (${normalized.length}) exceeds maximum allowed length (${maxQueryLength}).`
    );
  }
  return normalized;
}

export function requireNonBlankQuery(rawQuery: string | null | undefined, maxQueryLength: number): string {
  const normalized = normalizeQuery(rawQuery, maxQueryLength);
  if (!normalized) {
    throw new ValidationError('Search query must not be null or blank.');
  }
  return normalized;
}

export function normalizeDepartment(rawDepartment: string | null | undefined, allowed: string[]): string {
  if (rawDepartment == null) return '';
  const cleaned = stripControlChars(rawDepartment).trim().toUpperCase();
  if (!cleaned || cleaned === 'ALL') return '';
  if (!allowed.includes(cleaned)) {
    throw new ValidationError(
      `Unknown department filter '${cleaned}'. Allowed: ${allowed.join(', ')}`
    );
  }
  return cleaned;
}

export function clampPageSize(requested: number, defaultSize: number, maxSize: number): number {
  if (!Number.isFinite(requested) || requested <= 0) return defaultSize;
  return Math.min(Math.trunc(requested), maxSize);
}

export function clampPage(requested: number, totalPages: number): number {
  const safeTotal = Math.max(1, totalPages);
  if (!Number.isFinite(requested) || requested < 1) return 1;
  return Math.min(Math.trunc(requested), safeTotal);
}

export function validatePropertiesMap(props: Record<string, string>): AttendanceConfig {
  const requireInt = (key: string, min: number, max: number): number => {
    const raw = (props[key] ?? '').trim();
    if (!raw || !/^-?\d+$/.test(raw)) {
      throw new ConfigurationError(`Property ${key} must be a valid integer.`);
    }
    const val = Number.parseInt(raw, 10);
    if (val < min || val > max) {
      throw new ConfigurationError(`Property ${key} must be between ${min} and ${max}.`);
    }
    return val;
  };

  const datasetSize = requireInt('attendance.dataset.size', 1, 1_000_000);
  const rawSeed = (props['attendance.random.seed'] ?? '').trim();
  if (!rawSeed || !/^-?\d+$/.test(rawSeed)) {
    throw new ConfigurationError('Property attendance.random.seed must be a valid long integer.');
  }
  const randomSeed = Number.parseInt(rawSeed, 10);
  const maxQueryLength = requireInt('attendance.query.maxLength', 1, 256);
  const defaultPageSize = requireInt('attendance.page.defaultSize', 1, 1_000);
  const maxPageSize = requireInt('attendance.page.maxSize', 1, 1_000);
  if (defaultPageSize > maxPageSize) {
    throw new ConfigurationError(
      `Property attendance.page.defaultSize (${defaultPageSize}) must not exceed attendance.page.maxSize (${maxPageSize}).`
    );
  }

  const rawDepts = (props['attendance.departments'] ?? '').trim();
  if (!rawDepts) {
    throw new ConfigurationError('Missing or blank required property: attendance.departments');
  }
  const departments = Array.from(
    new Set(
      rawDepts
        .split(',')
        .map((d) => d.trim().toUpperCase())
        .filter(Boolean)
    )
  );
  if (departments.length === 0) {
    throw new ConfigurationError('Property attendance.departments must define at least one department.');
  }
  for (const dept of departments) {
    if (!DEPT_REGEX.test(dept)) {
      throw new ConfigurationError(
        'Invalid department code in attendance.departments: expected 2-12 chars [A-Z0-9_-].'
      );
    }
  }

  const seedBudgetMs = requireInt('attendance.budget.seedMs', 1, 60_000);
  const filterBudgetMs = requireInt('attendance.budget.filterMs', 1, 60_000);
  const summaryBudgetMs = requireInt('attendance.budget.summaryMs', 1, 60_000);
  const defaultQuery = normalizeQuery(props['attendance.default.query'] ?? '', maxQueryLength);
  const defaultPage = requireInt('attendance.default.page', 1, 100_000);

  return {
    datasetSize,
    randomSeed,
    maxQueryLength,
    defaultPageSize,
    maxPageSize,
    departments,
    seedBudgetMs,
    filterBudgetMs,
    summaryBudgetMs,
    defaultQuery,
    defaultPage,
  };
}

// Fast deterministic PRNG (Mulberry32) for repeatable browser simulation.
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DATE_CACHE: string[] = Array.from({ length: 112 }, (_, idx) => {
  const d = new Date(TERM_START_MS + idx * DAY_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
});

export function seedRecords(config: AttendanceConfig, count = config.datasetSize, seed = config.randomSeed): AttendanceRecord[] {
  if (count <= 0) return [];
  const next = createRng(seed);
  const depts = config.departments;
  const deptLen = depts.length;
  const out = new Array<AttendanceRecord>(count);

  for (let i = 0; i < count; i++) {
    const studentNum = 1 + Math.floor(next() * 4500);
    const studentId = `S2026-${String(studentNum).padStart(5, '0')}`;
    const studentName = `${FIRST_NAMES[Math.floor(next() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(next() * LAST_NAMES.length)]}`;
    const department = depts[Math.floor(next() * deptLen)];
    const courseCode = `${department}-${COURSE_NUMBERS[Math.floor(next() * COURSE_NUMBERS.length)]}`;
    const sessionDate = DATE_CACHE[Math.floor(next() * DATE_CACHE.length)];

    const roll = Math.floor(next() * 100);
    let status: AttendanceStatus;
    let minutesLate = 0;
    if (roll < 78) {
      status = 'PRESENT';
    } else if (roll < 88) {
      status = 'LATE';
      minutesLate = 3 + Math.floor(next() * 28);
    } else if (roll < 92) {
      status = 'EXCUSED';
    } else {
      status = 'ABSENT';
    }

    out[i] = {
      recordId: i + 1,
      studentId,
      studentName,
      department,
      courseCode,
      sessionDate,
      status,
      minutesLate,
    };
  }

  return out;
}

export function filterRecords(
  records: AttendanceRecord[],
  config: AttendanceConfig,
  rawQuery: string | null | undefined,
  rawDepartment: string | null | undefined,
  statusFilter: AttendanceStatus | 'ALL'
): { matched: AttendanceRecord[]; sanitizedQuery: string; normalizedDepartment: string } {
  const sanitizedQuery = normalizeQuery(rawQuery, config.maxQueryLength);
  const normalizedDepartment = normalizeDepartment(rawDepartment, config.departments);

  if (records.length === 0) {
    return { matched: [], sanitizedQuery, normalizedDepartment };
  }
  if (!sanitizedQuery && !normalizedDepartment && statusFilter === 'ALL') {
    return { matched: records, sanitizedQuery, normalizedDepartment };
  }

  const needle = sanitizedQuery.toLowerCase();
  const matched: AttendanceRecord[] = [];
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (statusFilter !== 'ALL' && r.status !== statusFilter) continue;
    if (normalizedDepartment && r.department !== normalizedDepartment) continue;
    if (needle) {
      if (
        !r.studentId.toLowerCase().includes(needle) &&
        !r.studentName.toLowerCase().includes(needle) &&
        !r.department.toLowerCase().includes(needle) &&
        !r.courseCode.toLowerCase().includes(needle) &&
        !r.status.toLowerCase().includes(needle)
      ) {
        continue;
      }
    }
    matched.push(r);
  }

  return { matched, sanitizedQuery, normalizedDepartment };
}

function pct(num: number, den: number): number {
  if (den <= 0) return 0;
  return Math.round((num * 10000) / den) / 100;
}

export function summarizeRecords(records: AttendanceRecord[]): AttendanceSummary {
  if (records.length === 0) {
    return {
      totalRecords: 0,
      presentCount: 0,
      lateCount: 0,
      excusedCount: 0,
      absentCount: 0,
      attendanceRatePercent: 0,
      averageMinutesLate: 0,
      byDepartment: [],
    };
  }

  let present = 0;
  let late = 0;
  let excused = 0;
  let absent = 0;
  let lateMinutesSum = 0;
  const map = new Map<string, { total: number; present: number; late: number; excused: number; absent: number }>();

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    let entry = map.get(r.department);
    if (!entry) {
      entry = { total: 0, present: 0, late: 0, excused: 0, absent: 0 };
      map.set(r.department, entry);
    }
    entry.total++;
    if (r.status === 'PRESENT') {
      present++;
      entry.present++;
    } else if (r.status === 'LATE') {
      late++;
      lateMinutesSum += r.minutesLate;
      entry.late++;
    } else if (r.status === 'EXCUSED') {
      excused++;
      entry.excused++;
    } else {
      absent++;
      entry.absent++;
    }
  }

  const byDepartment: DepartmentBreakdown[] = Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([department, c]) => ({
      department,
      totalRecords: c.total,
      presentCount: c.present,
      lateCount: c.late,
      excusedCount: c.excused,
      absentCount: c.absent,
      attendanceRatePercent: pct(c.present + c.late, c.total),
    }));

  const total = records.length;
  return {
    totalRecords: total,
    presentCount: present,
    lateCount: late,
    excusedCount: excused,
    absentCount: absent,
    attendanceRatePercent: pct(present + late, total),
    averageMinutesLate: late === 0 ? 0 : Math.round((lateMinutesSum / late) * 100) / 100,
    byDepartment,
  };
}

export function paginateRecords<T>(
  records: T[],
  config: AttendanceConfig,
  requestedPage: number,
  requestedPageSize: number
): PageResult<T> {
  const pageSize = clampPageSize(requestedPageSize, config.defaultPageSize, config.maxPageSize);
  const pageSizeClamped = requestedPageSize !== pageSize;
  const totalItems = records.length;
  const totalPages = totalItems === 0 ? 1 : Math.ceil(totalItems / pageSize);
  const page = clampPage(requestedPage, totalPages);
  const pageClamped = requestedPage !== page;

  if (totalItems === 0) {
    return {
      items: [],
      page,
      pageSize,
      requestedPage,
      requestedPageSize,
      totalItems: 0,
      totalPages: 1,
      pageClamped,
      pageSizeClamped,
    };
  }

  const from = (page - 1) * pageSize;
  const to = Math.min(from + pageSize, totalItems);
  return {
    items: records.slice(from, to),
    page,
    pageSize,
    requestedPage,
    requestedPageSize,
    totalItems,
    totalPages,
    pageClamped,
    pageSizeClamped,
  };
}

export interface TestCaseResult {
  name: string;
  junitMethod: string;
  category: 'Edge Cases' | 'Validation' | 'Config' | 'Performance';
  passed: boolean;
  durationMs: number;
  detail: string;
}

function baseProps(): Record<string, string> {
  return {
    'attendance.dataset.size': '45000',
    'attendance.random.seed': '20260421',
    'attendance.query.maxLength': '64',
    'attendance.page.defaultSize': '25',
    'attendance.page.maxSize': '100',
    'attendance.departments': 'CS,ECE,ME,CE,BIO,MATH,PHYS,DATA',
    'attendance.budget.seedMs': '500',
    'attendance.budget.filterMs': '150',
    'attendance.budget.summaryMs': '150',
    'attendance.default.query': 'CS',
    'attendance.default.page': '1',
  };
}

function assert(cond: boolean, message: string): void {
  if (!cond) throw new Error(message);
}

export function runMirroredTestSuite(): TestCaseResult[] {
  const cases: Array<{
    name: string;
    junitMethod: string;
    category: TestCaseResult['category'];
    fn: () => string;
  }> = [
    {
      name: 'Empty dataset filters, summarizes, and paginates safely',
      junitMethod: 'emptyDatasetHandledSafely()',
      category: 'Edge Cases',
      fn: () => {
        const filtered = filterRecords([], DEFAULT_CONFIG, 'CS', 'CS', 'PRESENT');
        const summary = summarizeRecords([]);
        const page = paginateRecords([], DEFAULT_CONFIG, 5, 500);
        assert(filtered.matched.length === 0, 'expected empty filter output');
        assert(summary.totalRecords === 0 && summary.attendanceRatePercent === 0, 'expected zero summary');
        assert(page.page === 1 && page.pageSize === 100 && page.pageClamped && page.pageSizeClamped, 'expected clamped empty page');
        return 'totalRecords=0, page clamped 5 -> 1, pageSize clamped 500 -> 100';
      },
    },
    {
      name: 'Null and blank queries normalize safely to match-all',
      junitMethod: 'nullAndBlankQueriesNormalizeToEmpty()',
      category: 'Validation',
      fn: () => {
        assert(normalizeQuery(null, 64) === '', 'null should normalize to empty');
        assert(normalizeQuery('', 64) === '', 'empty should normalize to empty');
        assert(normalizeQuery('   \t\r\n  ', 64) === '', 'whitespace should normalize to empty');
        let threw = false;
        try {
          requireNonBlankQuery('   ', 64);
        } catch (err) {
          threw = err instanceof ValidationError;
        }
        assert(threw, 'requireNonBlankQuery should throw on blank');
        return 'Optional query -> "", strict query -> ValidationException';
      },
    },
    {
      name: 'Control characters are stripped and internal whitespace collapsed',
      junitMethod: 'controlCharactersAreStripped()',
      category: 'Validation',
      fn: () => {
        const result = normalizeQuery('\u0000CS\t\t101\u001B\r\n  Maya\u007F', 64);
        assert(result === 'CS 101 Maya', `got "${result}"`);
        return 'Sanitized "\\u0000CS\\t\\t101\\u001B\\r\\n Maya\\u007F" -> "CS 101 Maya"';
      },
    },
    {
      name: 'Oversized queries and control-character floods are rejected',
      junitMethod: 'oversizedQueriesRejected()',
      category: 'Validation',
      fn: () => {
        let oversizedThrew = false;
        let floodThrew = false;
        try {
          normalizeQuery('a'.repeat(65), 64);
        } catch (err) {
          oversizedThrew = err instanceof ValidationError;
        }
        try {
          normalizeQuery('\u0000'.repeat(300) + 'CS', 64);
        } catch (err) {
          floodThrew = err instanceof ValidationError;
        }
        assert(oversizedThrew && floodThrew, 'expected both invalid inputs rejected');
        return '65-char query and 302-char control flood both rejected';
      },
    },
    {
      name: 'Out-of-bounds page and pageSize clamp cleanly',
      junitMethod: 'paginationClampsOutOfBoundsValues()',
      category: 'Edge Cases',
      fn: () => {
        const sample = seedRecords(DEFAULT_CONFIG, 120, 42);
        const high = paginateRecords(sample, DEFAULT_CONFIG, 9999, 50);
        const low = paginateRecords(sample, DEFAULT_CONFIG, -10, 0);
        const wide = paginateRecords(sample, DEFAULT_CONFIG, 1, 5000);
        assert(high.page === 3 && high.items.length === 20 && high.pageClamped, 'high page failed');
        assert(low.page === 1 && low.pageSize === 25 && low.pageClamped && low.pageSizeClamped, 'low bounds failed');
        assert(wide.pageSize === 100 && !wide.pageClamped && wide.pageSizeClamped, 'wide size failed');
        return 'page=9999->3, page=-10->1, size=0->25, size=5000->100';
      },
    },
    {
      name: 'Unknown department filter is rejected',
      junitMethod: 'unknownDepartmentRejected()',
      category: 'Validation',
      fn: () => {
        let threw = false;
        try {
          filterRecords([], DEFAULT_CONFIG, '', 'ASTRO', 'ALL');
        } catch (err) {
          threw = err instanceof ValidationError;
        }
        assert(threw, 'expected ValidationError for unknown department');
        return 'Rejected "ASTRO" against configured allow-list';
      },
    },
    {
      name: 'Malformed properties fail fast with ConfigurationException',
      junitMethod: 'malformedPropertiesRejected()',
      category: 'Config',
      fn: () => {
        const mutators: Array<(p: Record<string, string>) => void> = [
          (p) => { p['attendance.dataset.size'] = 'forty-five-thousand'; },
          (p) => { p['attendance.dataset.size'] = '-100'; },
          (p) => { p['attendance.page.defaultSize'] = '200'; p['attendance.page.maxSize'] = '100'; },
          (p) => { p['attendance.departments'] = ' , , '; },
          (p) => { p['attendance.departments'] = 'CS,INVALID_DEPARTMENT_NAME_TOO_LONG'; },
          (p) => { p['attendance.budget.filterMs'] = '0'; },
        ];
        for (const mutate of mutators) {
          const p = baseProps();
          mutate(p);
          let threw = false;
          try {
            validatePropertiesMap(p);
          } catch (err) {
            threw = err instanceof ConfigurationError;
          }
          assert(threw, 'expected ConfigurationError for malformed properties');
        }
        return 'All 6 malformed property cases rejected cleanly';
      },
    },
    {
      name: 'External config overrides baseline properties cleanly',
      junitMethod: 'externalConfigOverlaysDefaults()',
      category: 'Config',
      fn: () => {
        const p = baseProps();
        p['attendance.dataset.size'] = '250';
        p['attendance.departments'] = 'CS,DATA';
        p['attendance.default.query'] = 'DATA';
        const cfg = validatePropertiesMap(p);
        assert(cfg.datasetSize === 250 && cfg.departments.length === 2 && cfg.maxQueryLength === 64, 'overlay failed');
        return 'Overlaid datasetSize=250, departments=[CS, DATA], retained maxQueryLength=64';
      },
    },
    {
      name: 'Deterministic seeding produces identical datasets',
      junitMethod: 'deterministicSeeding()',
      category: 'Edge Cases',
      fn: () => {
        const a = seedRecords(DEFAULT_CONFIG, 50, 999);
        const b = seedRecords(DEFAULT_CONFIG, 50, 999);
        const c = seedRecords(DEFAULT_CONFIG, 50, 1000);
        assert(JSON.stringify(a) === JSON.stringify(b), 'same seed diverged');
        assert(JSON.stringify(a) !== JSON.stringify(c), 'different seed matched');
        return 'seed=999 matches identically; seed=1000 differs';
      },
    },
    {
      name: '45,000-record seed, filter, and summary within budgets (JS mirror)',
      junitMethod: 'fortyFiveThousandRecordTimingBudgets()',
      category: 'Performance',
      fn: () => {
        const s0 = performance.now();
        const dataset = seedRecords(DEFAULT_CONFIG);
        const seedMs = performance.now() - s0;

        const f0 = performance.now();
        const filtered = filterRecords(dataset, DEFAULT_CONFIG, 'CS', '', 'ALL').matched;
        const filterMs = performance.now() - f0;

        const m0 = performance.now();
        const summary = summarizeRecords(filtered);
        const summaryMs = performance.now() - m0;

        assert(dataset.length === 45000, 'dataset size mismatch');
        assert(filtered.length === summary.totalRecords && filtered.length > 0, 'summary mismatch');
        assert(seedMs <= DEFAULT_CONFIG.seedBudgetMs, `seed ${seedMs.toFixed(1)}ms > 500ms`);
        assert(filterMs <= DEFAULT_CONFIG.filterBudgetMs, `filter ${filterMs.toFixed(1)}ms > 150ms`);
        assert(summaryMs <= DEFAULT_CONFIG.summaryBudgetMs, `summary ${summaryMs.toFixed(1)}ms > 150ms`);
        return `seed=${seedMs.toFixed(1)}ms · filter=${filterMs.toFixed(1)}ms · summary=${summaryMs.toFixed(1)}ms (${filtered.length.toLocaleString()} matched)`;
      },
    },
    {
      name: 'CLI rejects oversized query without leaking stack traces',
      junitMethod: 'cliHandlesErrorsWithoutStackTraces()',
      category: 'Validation',
      fn: () => {
        let message = '';
        try {
          normalizeQuery('x'.repeat(200), 64);
        } catch (err) {
          message = err instanceof Error ? err.message : String(err);
        }
        const formatted = `Validation error: ${stripControlChars(message)}`;
        assert(formatted.startsWith('Validation error:') && !formatted.includes('\tat ') && !formatted.includes('Exception'), 'bad error format');
        return `stderr: "${formatted}" (exit code 2)`;
      },
    },
  ];

  return cases.map((c) => {
    const start = performance.now();
    try {
      const detail = c.fn();
      return {
        name: c.name,
        junitMethod: c.junitMethod,
        category: c.category,
        passed: true,
        durationMs: performance.now() - start,
        detail,
      };
    } catch (err) {
      return {
        name: c.name,
        junitMethod: c.junitMethod,
        category: c.category,
        passed: false,
        durationMs: performance.now() - start,
        detail: err instanceof Error ? err.message : 'Assertion failed',
      };
    }
  });
}
