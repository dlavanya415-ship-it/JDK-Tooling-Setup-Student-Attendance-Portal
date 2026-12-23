export function ArchitectureView() {
  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 text-balance">
          Setup, security check &amp; trade-offs
        </h1>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          Structured engineering reference matching <span className="font-mono text-xs text-slate-800">README.md</span> inside the project archive.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">01. IntelliJ IDEA &amp; JDK 21 setup</h2>
          <ol className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700 list-decimal pl-5">
            <li>Install Temurin JDK 21 LTS and Apache Maven 3.9+, then verify with <span className="font-mono text-xs text-slate-900">java -version</span> and <span className="font-mono text-xs text-slate-900">mvn -version</span>.</li>
            <li>Open the extracted directory containing <span className="font-mono text-xs text-slate-900">pom.xml</span> as a Maven project in IntelliJ IDEA.</li>
            <li>Under <em>Project Structure → Project</em>, select SDK <strong>21</strong> and Language Level <strong>21</strong>.</li>
            <li>Under <em>Maven → Importing</em> and <em>Java Compiler</em>, confirm JDK 21 and target bytecode <span className="font-mono text-xs text-slate-900">21</span>.</li>
            <li>Enable <em>EditorConfig</em> support so indentation and LF endings match CI.</li>
            <li>Launch using the committed <span className="font-mono text-xs text-slate-900">AttendancePortalApp</span> run configuration or run <span className="font-mono text-xs text-slate-900">./run.sh</span>.</li>
          </ol>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">02. Git tracking hygiene</h2>
          <div className="mt-4 space-y-4 text-sm text-slate-700">
            <div>
              <div className="font-medium text-slate-900">Tracked in Git</div>
              <p className="mt-1 leading-relaxed text-slate-600">
                <span className="font-mono text-xs text-slate-800">pom.xml</span>, <span className="font-mono text-xs text-slate-800">src/</span>, <span className="font-mono text-xs text-slate-800">config/attendance.properties</span>, <span className="font-mono text-xs text-slate-800">run.sh</span>, <span className="font-mono text-xs text-slate-800">.editorconfig</span>, <span className="font-mono text-xs text-slate-800">.gitignore</span>, <span className="font-mono text-xs text-slate-800">.github/workflows/ci.yml</span>, <span className="font-mono text-xs text-slate-800">README.md</span>, and shared <span className="font-mono text-xs text-slate-800">.idea/runConfigurations/</span>.
              </p>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <div className="font-medium text-slate-900">Excluded via .gitignore</div>
              <p className="mt-1 leading-relaxed text-slate-600">
                <span className="font-mono text-xs text-slate-800">target/</span>, <span className="font-mono text-xs text-slate-800">out/</span>, local IDEA files (<span className="font-mono text-xs text-slate-800">workspace.xml</span>, <span className="font-mono text-xs text-slate-800">*.iml</span>, <span className="font-mono text-xs text-slate-800">shelf/</span>), JVM crash logs (<span className="font-mono text-xs text-slate-800">hs_err_pid*.log</span>), <span className="font-mono text-xs text-slate-800">.env*</span>, <span className="font-mono text-xs text-slate-800">config/local.properties</span>, keystores, and OS metadata.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">03. Timing budgets &amp; measurement transparency</h2>
          <p className="mt-1 text-xs text-slate-600">
            Because <span className="font-mono">java</span> and <span className="font-mono">mvn</span> are not installed inside this preview container, JVM timings are not fabricated. Execute <span className="font-mono">./run.sh</span> locally or check your GitHub Actions push run to record real host measurements.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-6 py-2.5 font-medium">Pipeline stage (45,000 records)</th>
                <th className="px-4 py-2.5 font-medium">Property key</th>
                <th className="px-4 py-2.5 text-right font-medium">Budget</th>
                <th className="px-6 py-2.5 text-right font-medium">Host JVM result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              <tr>
                <td className="px-6 py-3 font-medium">Seed dataset</td>
                <td className="px-4 py-3 font-mono text-slate-600">attendance.budget.seedMs</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">500 ms</td>
                <td className="px-6 py-3 text-right text-slate-500">Run ./run.sh</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium">Filter records</td>
                <td className="px-4 py-3 font-mono text-slate-600">attendance.budget.filterMs</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">150 ms</td>
                <td className="px-6 py-3 text-right text-slate-500">Run ./run.sh</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium">Summarize counts &amp; rates</td>
                <td className="px-4 py-3 font-mono text-slate-600">attendance.budget.summaryMs</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">150 ms</td>
                <td className="px-6 py-3 text-right text-slate-500">Run ./run.sh</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">04. Security check</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-6 py-2.5 font-medium">Control</th>
                <th className="px-6 py-2.5 font-medium">Enforcement in Java 21 project</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900 whitespace-nowrap">Input hygiene</td>
                <td className="px-6 py-3 leading-relaxed">
                  Hard raw-length safety cap (<span className="font-mono">max(4 * maxQueryLength, 128)</span>), ISO control-character stripping, whitespace collapsing, strict <span className="font-mono">maxQueryLength</span> check, and department allow-list validation.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900 whitespace-nowrap">Safe config loading</td>
                <td className="px-6 py-3 leading-relaxed">
                  UTF-8 reading only, rejects symbolic links via <span className="font-mono">LinkOption.NOFOLLOW_LINKS</span>, enforces regular-file check and 64 KiB cap, and validates every numeric bound and regex pattern.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900 whitespace-nowrap">No hardcoded secrets</td>
                <td className="px-6 py-3 leading-relaxed">
                  Zero credentials, tokens, or API keys in source, tests, configs, or workflows. <span className="font-mono">.gitignore</span> excludes <span className="font-mono">.env*</span>, local properties, and Java keystores.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900 whitespace-nowrap">Exception hygiene</td>
                <td className="px-6 py-3 leading-relaxed">
                  Top-level handlers print sanitized single-line messages to <span className="font-mono">stderr</span> with explicit exit codes (0, 2, 1). Stack traces and internal exception names never leak.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900 whitespace-nowrap">Dependency pinning</td>
                <td className="px-6 py-3 leading-relaxed">
                  Zero runtime third-party libraries. JUnit Jupiter <span className="font-mono">5.11.4</span> and all six Maven plugins are explicitly version-pinned in <span className="font-mono">pom.xml</span>.
                </td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900 whitespace-nowrap">CI least privilege</td>
                <td className="px-6 py-3 leading-relaxed">
                  GitHub Actions sets <span className="font-mono">permissions: contents: read</span>, a 10-minute timeout, and concurrency cancellation on superseded pushes.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">05. Design trade-offs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-6 py-2.5 font-medium">Decision</th>
                <th className="px-4 py-2.5 font-medium">Benefit</th>
                <th className="px-6 py-2.5 font-medium">Trade-off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900">Zero runtime dependencies</td>
                <td className="px-4 py-3">Tiny JAR, zero transitive CVE surface, fast CI builds.</td>
                <td className="px-6 py-3">Manual CLI flag parsing and properties validation instead of Picocli or Jackson.</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900">In-memory deterministic seeding</td>
                <td className="px-4 py-3">Repeatable offline runs and reliable test assertions without a database.</td>
                <td className="px-6 py-3">Dataset regenerates on each invocation; no multi-user persistence layer.</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900">ASCII case-insensitive matcher</td>
                <td className="px-4 py-3">Zero temporary string allocations across 45,000 rows per query.</td>
                <td className="px-6 py-3">Non-ASCII Unicode case folding (e.g., Turkish dotted İ) is not applied.</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900">Dual properties layering</td>
                <td className="px-4 py-3">Safe classpath fallback plus environment overrides without rebuilding.</td>
                <td className="px-6 py-3">Operators must track which layer supplies each overridden key.</td>
              </tr>
              <tr>
                <td className="px-6 py-3 font-medium text-slate-900">In-test nanoTime budgets</td>
                <td className="px-4 py-3">Catches gross performance regressions on every push in CI.</td>
                <td className="px-6 py-3">Shared CI runners can exhibit occasional jitter compared to JMH microbenchmarks.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
