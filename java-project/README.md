# Student Attendance Portal (Java 21 & Maven)

A production-ready Level 21 JDK tooling setup for seeding, validating, filtering, summarizing, and paginating **45,000** student attendance records with strict upfront input validation, zero runtime third-party dependencies, JUnit 5 edge-case tests, GitHub Actions push CI, and a one-command build/test/run workflow.

## Quick Start

```bash
chmod +x run.sh
./run.sh
```

Forward custom CLI flags directly through `run.sh`:

```bash
./run.sh --query "Maya" --department CS --status LATE --page 1 --page-size 20
./run.sh --query "CS\t" --page 9999 --page-size 500
./run.sh --help
```

## Project Layout

```text
student-attendance-portal/
├── .github/workflows/ci.yml                        # Push CI (JDK 21 + Maven cache)
├── .idea/runConfigurations/AttendancePortalApp.xml # Shared IntelliJ run config
├── .editorconfig                                   # Cross-editor formatting rules
├── .gitignore                                      # Maven, IDEA, log, and secret exclusions
├── config/attendance.properties                    # External runtime overrides
├── pom.xml                                         # Pinned Java 21 Maven build
├── run.sh                                          # One-command test, package, and run
└── src/
    ├── main/
    │   ├── java/edu/portal/attendance/
    │   │   ├── AttendanceConfig.java
    │   │   ├── AttendancePortalApp.java
    │   │   ├── AttendanceProcessor.java
    │   │   ├── AttendanceRecord.java
    │   │   ├── AttendanceStatus.java
    │   │   ├── AttendanceSummary.java
    │   │   ├── ConfigurationException.java
    │   │   ├── InputValidator.java
    │   │   ├── PageResult.java
    │   │   └── ValidationException.java
    │   └── resources/application.properties        # Classpath baseline defaults
    └── test/java/edu/portal/attendance/
        └── AttendanceProcessorTest.java            # JUnit 5 edge-case & budget tests
```

## IntelliJ IDEA & JDK 21 Setup

1. **Install JDK 21 LTS** (e.g., Eclipse Temurin 21 via SDKMAN `sdk install java 21.0.5-tem`, Homebrew, or Adoptium installer) and Apache Maven **3.9+**.
2. Verify both on your terminal:
   ```bash
   java -version   # openjdk version "21.x.x"
   mvn -version    # Apache Maven 3.9.x, Java version: 21.x.x
   ```
3. **Open in IntelliJ IDEA**: choose *File -> Open* and select the project root directory (containing `pom.xml`). Import as a **Maven** project.
4. **Configure Project SDK**: *File -> Project Structure -> Project*:
   - **SDK**: select JDK 21 (`temurin-21` or equivalent).
   - **Language level**: `21 - Record patterns, pattern matching for switch`.
5. **Align Maven Runner & Compiler**: *Settings -> Build, Execution, Deployment -> Build Tools -> Maven -> Importing* -> set **JDK for importer** to JDK 21; under *Compiler -> Java Compiler*, confirm **Target bytecode version** is `21`.
6. **Enable EditorConfig**: *Settings -> Editor -> Code Style* -> ensure *Enable EditorConfig support* is checked so indentation and LF endings match CI.
7. **Run from IntelliJ**: select the shared `AttendancePortalApp` run configuration (committed under `.idea/runConfigurations/`) and click **Run**, or right-click `AttendanceProcessorTest` -> *Run 'AttendanceProcessorTest'*.

## Configuration Precedence

1. **Classpath Baseline** (`src/main/resources/application.properties`): embedded inside the JAR so the app always has safe, valid defaults.
2. **External Override** (`config/attendance.properties`): overlaid at runtime without rebuilding the JAR when present (or explicitly specified via `--config <path>`).

| Property | Default | Valid Range | Purpose |
| --- | --- | --- | --- |
| `attendance.dataset.size` | `45000` | `1..1,000,000` | Number of deterministic records generated |
| `attendance.random.seed` | `20260421` | Any `long` | Seed for repeatable datasets |
| `attendance.query.maxLength` | `64` | `1..256` | Maximum sanitized search query length |
| `attendance.page.defaultSize` | `25` | `1..maxSize` | Default page size when omitted or `<= 0` |
| `attendance.page.maxSize` | `100` | `1..1,000` | Hard upper clamp on page size |
| `attendance.departments` | `CS,ECE,ME,CE,BIO,MATH,PHYS,DATA` | `^[A-Z0-9_-]{2,12}$` | Allowed department codes |
| `attendance.budget.seedMs` | `500` | `1..60,000` | Max budget for 45,000-record seeding |
| `attendance.budget.filterMs` | `150` | `1..60,000` | Max budget for filtering 45,000 records |
| `attendance.budget.summaryMs` | `150` | `1..60,000` | Max budget for O(n) summarization |
| `attendance.default.query` | `CS` | Valid query | Default CLI search query |
| `attendance.default.page` | `1` | `1..100,000` | Default CLI 1-based page index |

## Git Tracking Hygiene

- **Committed**: `pom.xml`, `src/`, `config/attendance.properties`, `run.sh`, `.editorconfig`, `.gitignore`, `.github/workflows/ci.yml`, `README.md`, and shared `.idea/runConfigurations/AttendancePortalApp.xml`.
- **Ignored**: `target/`, `out/`, `.idea/workspace.xml`, `.idea/tasks.xml`, `.idea/shelf/`, `*.iml`, `*.iws`, `*.ipr`, JVM crash logs (`hs_err_pid*.log`, `replay_pid*.log`), `.env*`, local keystores (`*.jks`, `*.p12`, `*.keystore`), `config/local.properties`, and OS metadata (`.DS_Store`, `Thumbs.db`).
- **CI Trigger**: `.github/workflows/ci.yml` executes on every `push` (`branches: ["**"]`) and `pull_request` using Temurin JDK 21 with built-in Maven cache (`cache: maven`), running `mvn --batch-mode --no-transfer-progress clean verify` followed by a packaged JAR smoke test.

## Measured Timings (`System.nanoTime()`)

> **Environment note:** JDK 21 (`java`) and Apache Maven (`mvn`) were not installed in the generator sandbox container, so JVM timing rows below are intentionally left unpopulated rather than fabricated. Run `./run.sh` on your JDK 21 workstation (or check the GitHub Actions CI log) to record actual host timings.

| Stage (45,000 records) | Configured Budget | Measured on Host (ms) | Status |
| --- | ---: | ---: | --- |
| Seed (`seedRecords`) | 500 ms | _run `./run.sh`_ | Pending host run |
| Filter (`filter`, query=`CS`) | 150 ms | _run `./run.sh`_ | Pending host run |
| Summary (`summarize`) | 150 ms | _run `./run.sh`_ | Pending host run |

Timing budgets are enforced automatically in `AttendanceProcessorTest#fortyFiveThousandRecordTimingBudgets()` after a small 500-record warm-up pass to reduce cold-JIT variance on CI runners.

## Design Notes

- **Java 21 Idioms**: Immutable `record` types (`AttendanceRecord`, `AttendanceConfig`, `AttendanceSummary`, `PageResult`) with compact invariant constructors, `switch` expressions in `summarize` and CLI parsing, and `List.copyOf` / `Collections.unmodifiableMap` defensive copies.
- **Zero-Allocation Hot Paths**: Manual zero-padding in `formatStudentId()` avoids `String.format` overhead across 45,000 rows. Zero-allocation ASCII case-insensitive substring matching (`containsIgnoreCase`) avoids creating 45,000+ temporary lowercase strings per filter call.
- **Strict Compiler Discipline**: `maven-enforcer-plugin` verifies JDK `[21,22)` and Maven `>=3.9.0`. `maven-compiler-plugin` runs with `--release 21 -Xlint:all -Xlint:-processing -Werror` so warnings fail the build.
- **Clean Error Boundaries**: `AttendancePortalApp.run(args, out, err)` returns explicit POSIX exit codes (`0` success, `2` config/validation error, `1` unexpected error) and prints sanitized single-line diagnostics to `stderr` without exposing stack traces.

## Security Check

| Control | Implementation |
| --- | --- |
| **Input hygiene** | `InputValidator.normalizeQuery` enforces a hard raw-input safety cap (`max(4 * maxQueryLength, 128)`), strips all ISO control characters (`Character.isISOControl`), collapses whitespace, and rejects queries over `maxQueryLength`. Department codes must match configured allow-list tokens. |
| **Safe config loading** | `AttendanceConfig` reads UTF-8 only, checks `LinkOption.NOFOLLOW_LINKS` to reject symbolic links, verifies regular file status, enforces a `64 KiB` file size cap before parsing, and validates every numeric range and regex pattern. |
| **No hardcoded secrets** | Zero API keys, passwords, tokens, or JDBC credentials exist anywhere in source, tests, configs, or workflows. `.gitignore` blocks `.env*`, `config/local.properties`, and keystores. |
| **Exception hygiene** | Top-level `catch` blocks sanitize error messages via `stripControlChars`, never invoke `printStackTrace()`, and hide internal exception class names and file paths from end users. |
| **Dependency pinning** | Zero runtime third-party dependencies (JDK 21 stdlib only). Test dependency (`org.junit.jupiter:junit-jupiter:5.11.4`) and all six Maven plugins are explicitly version-pinned in `pom.xml`. |
| **CI least privilege** | GitHub Actions declares `permissions: { contents: read }`, `timeout-minutes: 10`, and `concurrency` cancellation to limit blast radius and runaway jobs. |

## Trade-offs Report

| Decision | Benefit | Trade-off |
| --- | --- | --- |
| **Zero runtime dependencies** | Tiny artifact, zero transitive CVE surface, instant builds | Custom CLI arg parser and manual `Properties` validation instead of Picocli/Jackson |
| **In-memory deterministic seeding** | Repeatable offline execution and CI timing assertions without a database | Dataset resets on every invocation; not intended for multi-user persistence |
| **ASCII case-insensitive matcher** | Fast zero-allocation filtering over 45,000 rows | Non-ASCII Unicode case folding (e.g., Turkish `İ`) is not performed |
| **Dual properties files (`application.properties` + `config/attendance.properties`)** | Safe embedded fallback plus ops overrides without rebuilding | Operators must keep track of which layer defines an overridden key |
| **In-test `System.nanoTime()` budget assertions** | Catches gross performance regressions on every push | Shared CI runners can experience occasional scheduling jitter compared to JMH |
