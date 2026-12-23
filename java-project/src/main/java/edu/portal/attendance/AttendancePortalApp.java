package edu.portal.attendance;

import java.io.PrintStream;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * CLI entry point for the Student Attendance Portal.
 * Loads validated configuration, seeds 45,000 records, filters, summarizes,
 * paginates, reports System.nanoTime() timings against budgets, and handles
 * errors cleanly without leaking stack traces.
 */
public final class AttendancePortalApp {
    private static final double NANOS_PER_MS = 1_000_000.0;

    private AttendancePortalApp() {
    }

    public static void main(String[] args) {
        int exitCode = run(args, System.out, System.err);
        if (exitCode != 0) {
            System.exit(exitCode);
        }
    }

    /**
     * Testable application runner returning a POSIX exit code:
     * 0 = success, 2 = configuration or input validation error, 1 = unexpected failure.
     */
    public static int run(String[] args, PrintStream out, PrintStream err) {
        try {
            CliOptions options = parseArgs(args);
            if (options.showHelp()) {
                printUsage(out);
                return 0;
            }

            AttendanceConfig config = options.explicitConfig()
                    ? AttendanceConfig.loadRequiredExternal(options.configPath())
                    : AttendanceConfig.load(options.configPath());

            String rawQuery = options.query() != null ? options.query() : config.defaultQuery();
            String query = InputValidator.normalizeQuery(rawQuery, config.maxQueryLength());
            String department = InputValidator.normalizeDepartment(options.department(), config.departments());
            int requestedPage = options.page() != null ? options.page() : config.defaultPage();
            int requestedPageSize = options.pageSize() != null ? options.pageSize() : config.defaultPageSize();

            AttendanceProcessor processor = new AttendanceProcessor(config);

            long seedStart = System.nanoTime();
            List<AttendanceRecord> dataset = processor.seedRecords();
            double seedMs = (System.nanoTime() - seedStart) / NANOS_PER_MS;

            long filterStart = System.nanoTime();
            List<AttendanceRecord> filtered = processor.filter(dataset, query, department, options.status());
            double filterMs = (System.nanoTime() - filterStart) / NANOS_PER_MS;

            long summaryStart = System.nanoTime();
            AttendanceSummary summary = processor.summarize(filtered);
            double summaryMs = (System.nanoTime() - summaryStart) / NANOS_PER_MS;

            PageResult<AttendanceRecord> page = processor.paginate(filtered, requestedPage, requestedPageSize);

            printReport(out, config, query, department, options.status(), seedMs, filterMs, summaryMs, summary, page);
            return 0;
        } catch (ConfigurationException ex) {
            err.println("Configuration error: " + sanitizeErrorMessage(ex.getMessage()));
            return 2;
        } catch (ValidationException ex) {
            err.println("Validation error: " + sanitizeErrorMessage(ex.getMessage()));
            return 2;
        } catch (RuntimeException ex) {
            err.println("Application error: Unable to complete request due to an unexpected internal failure.");
            return 1;
        }
    }

    private static void printReport(
            PrintStream out,
            AttendanceConfig config,
            String query,
            String department,
            AttendanceStatus status,
            double seedMs,
            double filterMs,
            double summaryMs,
            AttendanceSummary summary,
            PageResult<AttendanceRecord> page
    ) {
        out.println("Student Attendance Portal (Java 21)");
        out.println("-----------------------------------");
        out.printf(Locale.ROOT, "Dataset size   : %,d records (seed=%d)%n", config.datasetSize(), config.randomSeed());
        out.printf(Locale.ROOT, "Active query   : %s%n", query.isEmpty() ? "(all)" : query);
        out.printf(Locale.ROOT, "Department     : %s%n", department.isEmpty() ? "(all)" : department);
        out.printf(Locale.ROOT, "Status filter  : %s%n", status == null ? "(all)" : status.label());
        out.println();

        out.println("Measured Timings (System.nanoTime)");
        out.printf(Locale.ROOT, "  Seed    : %7.2f ms (budget %d ms) [%s]%n",
                seedMs, config.seedBudgetMs(), seedMs <= config.seedBudgetMs() ? "PASS" : "OVER BUDGET");
        out.printf(Locale.ROOT, "  Filter  : %7.2f ms (budget %d ms) [%s]%n",
                filterMs, config.filterBudgetMs(), filterMs <= config.filterBudgetMs() ? "PASS" : "OVER BUDGET");
        out.printf(Locale.ROOT, "  Summary : %7.2f ms (budget %d ms) [%s]%n",
                summaryMs, config.summaryBudgetMs(), summaryMs <= config.summaryBudgetMs() ? "PASS" : "OVER BUDGET");
        out.println();

        out.println("Summary");
        out.printf(Locale.ROOT, "  Matched records  : %,d%n", summary.totalRecords());
        out.printf(Locale.ROOT, "  Attendance rate  : %.2f%% (Present %,d | Late %,d | Excused %,d | Absent %,d)%n",
                summary.attendanceRatePercent(),
                summary.presentCount(),
                summary.lateCount(),
                summary.excusedCount(),
                summary.absentCount());
        out.printf(Locale.ROOT, "  Avg minutes late : %.2f%n", summary.averageMinutesLate());
        out.println();

        if (!summary.byDepartment().isEmpty()) {
            out.println("By Department");
            out.printf(Locale.ROOT, "  %-8s %8s %8s %8s %8s %8s %9s%n",
                    "Dept", "Total", "Present", "Late", "Excused", "Absent", "Rate");
            for (Map.Entry<String, AttendanceSummary.DepartmentBreakdown> entry : summary.byDepartment().entrySet()) {
                AttendanceSummary.DepartmentBreakdown b = entry.getValue();
                out.printf(Locale.ROOT, "  %-8s %,8d %,8d %,8d %,8d %,8d %8.2f%%%n",
                        b.department(), b.totalRecords(), b.presentCount(),
                        b.lateCount(), b.excusedCount(), b.absentCount(), b.attendanceRatePercent());
            }
            out.println();
        }

        out.printf(Locale.ROOT, "Page %d of %d (showing %d of %,d, pageSize=%d%s%s)%n",
                page.page(),
                page.totalPages(),
                page.items().size(),
                page.totalItems(),
                page.pageSize(),
                page.pageClamped() ? ", page clamped from " + page.requestedPage() : "",
                page.pageSizeClamped() ? ", size clamped from " + page.requestedPageSize() : "");

        if (page.items().isEmpty()) {
            out.println("  No matching attendance records found.");
        } else {
            out.printf(Locale.ROOT, "  %-8s %-12s %-18s %-6s %-9s %-10s %-8s%n",
                    "ID", "Student", "Name", "Dept", "Course", "Date", "Status");
            int previewLimit = Math.min(page.items().size(), 10);
            for (int i = 0; i < previewLimit; i++) {
                AttendanceRecord r = page.items().get(i);
                out.printf(Locale.ROOT, "  %-8d %-12s %-18s %-6s %-9s %-10s %-8s%n",
                        r.recordId(), r.studentId(), r.studentName(),
                        r.department(), r.courseCode(), r.sessionDate(), r.status().label());
            }
            if (page.items().size() > previewLimit) {
                out.printf(Locale.ROOT, "  ... %d more record(s) on this page.%n", page.items().size() - previewLimit);
            }
        }
    }

    private static CliOptions parseArgs(String[] args) {
        Path configPath = AttendanceConfig.DEFAULT_EXTERNAL_PATH;
        boolean explicitConfig = false;
        String query = null;
        String department = null;
        AttendanceStatus status = null;
        Integer page = null;
        Integer pageSize = null;
        boolean showHelp = false;

        if (args == null) {
            return new CliOptions(configPath, false, null, null, null, null, null, false);
        }

        for (int i = 0; i < args.length; i++) {
            String arg = args[i];
            switch (arg) {
                case "--help", "-h" -> showHelp = true;
                case "--config" -> {
                    configPath = Path.of(nextArgValue(args, ++i, "--config"));
                    explicitConfig = true;
                }
                case "--query" -> query = nextArgValue(args, ++i, "--query");
                case "--department" -> department = nextArgValue(args, ++i, "--department");
                case "--status" -> {
                    String rawStatus = InputValidator.stripControlChars(nextArgValue(args, ++i, "--status"))
                            .trim()
                            .toUpperCase(Locale.ROOT);
                    if (!rawStatus.isEmpty() && !"ALL".equals(rawStatus)) {
                        try {
                            status = AttendanceStatus.valueOf(rawStatus);
                        } catch (IllegalArgumentException ex) {
                            throw new ValidationException(
                                    "Invalid --status value. Expected: PRESENT, LATE, EXCUSED, ABSENT, or ALL."
                            );
                        }
                    }
                }
                case "--page" -> page = InputValidator.parseCliInt(nextArgValue(args, ++i, "--page"), "--page");
                case "--page-size" ->
                        pageSize = InputValidator.parseCliInt(nextArgValue(args, ++i, "--page-size"), "--page-size");
                default -> throw new ValidationException(
                        "Unknown option: " + InputValidator.stripControlChars(arg) + ". Use --help for usage."
                );
            }
        }

        return new CliOptions(configPath, explicitConfig, query, department, status, page, pageSize, showHelp);
    }

    private static String nextArgValue(String[] args, int index, String flagName) {
        if (index >= args.length) {
            throw new ValidationException("Flag " + flagName + " requires a value.");
        }
        return args[index];
    }

    private static String sanitizeErrorMessage(String message) {
        if (message == null || message.isBlank()) {
            return "Invalid input or configuration.";
        }
        return InputValidator.stripControlChars(message).trim();
    }

    private static void printUsage(PrintStream out) {
        out.println("Usage: AttendancePortalApp [options]");
        out.println("  --config <path>      Optional path to external attendance.properties");
        out.println("  --query <text>       Search student ID, name, department, course, or status");
        out.println("  --department <code>  Restrict results to a configured department code");
        out.println("  --status <state>     Filter by PRESENT, LATE, EXCUSED, ABSENT, or ALL");
        out.println("  --page <number>      1-based page index (clamped to valid range)");
        out.println("  --page-size <count>  Page size (clamped to [1, maxSize])");
        out.println("  --help, -h           Show this usage text");
    }

    private record CliOptions(
            Path configPath,
            boolean explicitConfig,
            String query,
            String department,
            AttendanceStatus status,
            Integer page,
            Integer pageSize,
            boolean showHelp
    ) {
    }
}
