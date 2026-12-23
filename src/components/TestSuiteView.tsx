import { useState } from 'react';
import { Play } from 'lucide-react';
import { PROJECT_FILES } from '../data/projectFiles';
import { runMirroredTestSuite, type TestCaseResult } from '../engine/attendanceEngine';
import { CodeViewer } from './CodeViewer';

export function TestSuiteView() {
  const [results, setResults] = useState<TestCaseResult[]>(() => runMirroredTestSuite());
  const [activeDoc, setActiveDoc] = useState<'ci' | 'run'>('ci');

  const ciFile = PROJECT_FILES.find((f) => f.path === '.github/workflows/ci.yml')!;
  const runFile = PROJECT_FILES.find((f) => f.path === 'run.sh')!;

  const passCount = results.filter((r) => r.passed).length;
  const totalMs = results.reduce((sum, r) => sum + r.durationMs, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
            JUnit 5 test matrix &amp; push CI
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Interactive browser mirror of the assertions in AttendanceProcessorTest.java, plus the GitHub Actions workflow and run.sh script.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setResults(runMirroredTestSuite())}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
        >
          <Play className="h-3.5 w-3.5" />
          <span>Re-run checks</span>
        </button>
      </div>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-col gap-1 border-b border-slate-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-semibold text-slate-900">
            Mirrored edge-case assertions (TypeScript execution)
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
            <span className={passCount === results.length ? 'font-medium text-emerald-700' : 'font-medium text-red-700'}>
              {passCount} / {results.length} passed
            </span>
            <span aria-hidden="true">·</span>
            <span>{totalMs.toFixed(1)} ms total</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-5 py-2.5 font-medium">Result</th>
                <th className="px-4 py-2.5 font-medium">Scenario</th>
                <th className="px-4 py-2.5 font-medium">JUnit 5 method</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 text-right font-medium">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((item) => (
                <tr key={item.junitMethod} className="hover:bg-slate-50">
                  <td className="px-5 py-3 align-top">
                    <span className={item.passed ? 'font-mono font-semibold text-emerald-700' : 'font-mono font-semibold text-red-700'}>
                      {item.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500">{item.detail}</div>
                  </td>
                  <td className="px-4 py-3 align-top font-mono text-[11.5px] text-slate-700 whitespace-nowrap">
                    {item.junitMethod}
                  </td>
                  <td className="px-4 py-3 align-top text-slate-600 whitespace-nowrap">
                    {item.category}
                  </td>
                  <td className="px-4 py-3 text-right align-top font-mono text-slate-600 tabular-nums whitespace-nowrap">
                    {item.durationMs.toFixed(2)} ms
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-600">
          Note: The actual JUnit 5 suite (<span className="font-mono">AttendanceProcessorTest.java</span>) includes two additional JVM-only filesystem tests for missing external config fallback and CLI end-to-end stream capture, executed automatically via <span className="font-mono">./run.sh</span> or GitHub Actions.
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Automation &amp; CI pipeline</h2>
          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveDoc('ci')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeDoc === 'ci'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              GitHub Actions (.yml)
            </button>
            <button
              type="button"
              onClick={() => setActiveDoc('run')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                activeDoc === 'run'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              One-command script (run.sh)
            </button>
          </div>
        </div>

        {activeDoc === 'ci' ? (
          <CodeViewer
            filename={ciFile.path}
            language={ciFile.language}
            content={ciFile.content}
            subtitle="Runs on every push with Temurin JDK 21, Maven cache, least-privilege permissions, and JAR smoke test."
            maxHeightClass="max-h-[480px]"
          />
        ) : (
          <CodeViewer
            filename={runFile.path}
            language={runFile.language}
            content={runFile.content}
            subtitle="Verifies JDK 21 + Maven, executes JUnit 5 tests, packages the JAR, and runs the portal."
            maxHeightClass="max-h-[480px]"
          />
        )}
      </section>
    </div>
  );
}
