package edu.portal.attendance;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AttendanceProcessorTest {
    private static final double NANOS_PER_MS = 1_000_000.0;

    private AttendanceConfig defaultConfig() {
        return AttendanceConfig.load(Path.of("config", "attendance.properties"));
    }

    private Properties validBaseProperties() {
        Properties props = new Properties();
        props.setProperty("attendance.dataset.size", "45000");
        props.setProperty("attendance.random.seed", "20260421");
        props.setProperty("attendance.query.maxLength", "64");
        props.setProperty("attendance.page.defaultSize", "25");
        props.setProperty("attendance.page.maxSize", "100");
        props.setProperty("attendance.departments", "CS,ECE,ME,CE,BIO,MATH,PHYS,DATA");
        props.setProperty("attendance.budget.seedMs", "500");
        props.setProperty("attendance.budget.filterMs", "150");
        props.setProperty("attendance.budget.summaryMs", "150");
        props.setProperty("attendance.default.query", "CS");
        props.setProperty("attendance.default.page", "1");
        return props;
    }

    @Test
    @DisplayName("Empty dataset filters, summarizes, and paginates safely without errors")
    void emptyDatasetHandledSafely() {
        AttendanceProcessor processor = new AttendanceProcessor(defaultConfig());
        List<AttendanceRecord> empty = List.of();

        assertTrue(processor.filter(empty, "CS", "CS", AttendanceStatus.PRESENT).isEmpty());

        AttendanceSummary summary = processor.summarize(empty);
        assertEquals(0, summary.totalRecords());
        assertEquals(0.0, summary.attendanceRatePercent());
        assertEquals(0.0, summary.averageMinutesLate());
        assertTrue(summary.byDepartment().isEmpty());

        PageResult<AttendanceRecord> page = processor.paginate(empty, 5, 500);
        assertTrue(page.items().isEmpty());
        assertEquals(1, page.page());
        assertEquals(1, page.totalPages());
        assertEquals(100, page.pageSize());
        assertTrue(page.pageClamped());
        assertTrue(page.pageSizeClamped());
    }

    @Test
    @DisplayName("Null, blank, and whitespace queries normalize safely to match-all")
    void nullAndBlankQueriesNormalizeToEmpty() {
        AttendanceConfig config = defaultConfig();
        assertEquals("", InputValidator.normalizeQuery(null, config.maxQueryLength()));
        assertEquals("", InputValidator.normalizeQuery("", config.maxQueryLength()));
        assertEquals("", InputValidator.normalizeQuery("   \t\r\n  ", config.maxQueryLength()));

        assertThrows(ValidationException.class,
                () -> InputValidator.requireNonBlankQuery(null, config.maxQueryLength()));
        assertThrows(ValidationException.class,
                () -> InputValidator.requireNonBlankQuery("   ", config.maxQueryLength()));
    }

    @Test
    @DisplayName("Control characters are stripped cleanly and internal whitespace collapsed")
    void controlCharactersAreStripped() {
        String raw = "\u0000CS\t\t101\u001B\r\n  Maya\u007F";
        assertEquals("CS 101 Maya", InputValidator.normalizeQuery(raw, 64));
    }

    @Test
    @DisplayName("Oversized queries and raw control-character floods are rejected")
    void oversizedQueriesRejected() {
        AttendanceConfig config = defaultConfig();
        String tooLong = "a".repeat(config.maxQueryLength() + 1);
        assertThrows(ValidationException.class,
                () -> InputValidator.normalizeQuery(tooLong, config.maxQueryLength()));

        String flood = "\u0000".repeat(300) + "CS";
        assertThrows(ValidationException.class,
                () -> InputValidator.normalizeQuery(flood, config.maxQueryLength()));

        AttendanceProcessor processor = new AttendanceProcessor(config);
        assertThrows(ValidationException.class,
                () -> processor.filter(List.of(), tooLong, null, null));
    }

    @Test
    @DisplayName("Out-of-bounds page and pageSize clamp cleanly with accurate flags")
    void paginationClampsOutOfBoundsValues() {
        AttendanceConfig config = defaultConfig();
        AttendanceProcessor processor = new AttendanceProcessor(config);
        List<AttendanceRecord> sample = processor.seedRecords(120, 42L);

        PageResult<AttendanceRecord> highPage = processor.paginate(sample, 9999, 50);
        assertEquals(3, highPage.page());
        assertEquals(3, highPage.totalPages());
        assertEquals(20, highPage.items().size());
        assertTrue(highPage.pageClamped());
        assertFalse(highPage.pageSizeClamped());

        PageResult<AttendanceRecord> lowBounds = processor.paginate(sample, -10, 0);
        assertEquals(1, lowBounds.page());
        assertEquals(config.defaultPageSize(), lowBounds.pageSize());
        assertTrue(lowBounds.pageClamped());
        assertTrue(lowBounds.pageSizeClamped());

        PageResult<AttendanceRecord> oversizedPage = processor.paginate(sample, 1, 5000);
        assertEquals(config.maxPageSize(), oversizedPage.pageSize());
        assertFalse(oversizedPage.pageClamped());
        assertTrue(oversizedPage.pageSizeClamped());
    }

    @Test
    @DisplayName("Unknown department filter is rejected with ValidationException")
    void unknownDepartmentRejected() {
        AttendanceProcessor processor = new AttendanceProcessor(defaultConfig());
        assertThrows(ValidationException.class,
                () -> processor.filter(List.of(), "", "ASTRO", null));
    }

    @Test
    @DisplayName("Malformed properties fail fast with safe ConfigurationException")
    void malformedPropertiesRejected() {
        Properties badInt = validBaseProperties();
        badInt.setProperty("attendance.dataset.size", "forty-five-thousand");
        assertThrows(ConfigurationException.class, () -> AttendanceConfig.fromProperties(badInt));

        Properties negativeSize = validBaseProperties();
        negativeSize.setProperty("attendance.dataset.size", "-100");
        assertThrows(ConfigurationException.class, () -> AttendanceConfig.fromProperties(negativeSize));

        Properties invertedPageSizes = validBaseProperties();
        invertedPageSizes.setProperty("attendance.page.defaultSize", "200");
        invertedPageSizes.setProperty("attendance.page.maxSize", "100");
        assertThrows(ConfigurationException.class, () -> AttendanceConfig.fromProperties(invertedPageSizes));

        Properties emptyDepts = validBaseProperties();
        emptyDepts.setProperty("attendance.departments", " , , ");
        assertThrows(ConfigurationException.class, () -> AttendanceConfig.fromProperties(emptyDepts));

        Properties badDeptToken = validBaseProperties();
        badDeptToken.setProperty("attendance.departments", "CS,INVALID_DEPARTMENT_NAME_TOO_LONG");
        assertThrows(ConfigurationException.class, () -> AttendanceConfig.fromProperties(badDeptToken));

        Properties zeroBudget = validBaseProperties();
        zeroBudget.setProperty("attendance.budget.filterMs", "0");
        assertThrows(ConfigurationException.class, () -> AttendanceConfig.fromProperties(zeroBudget));
    }

    @Test
    @DisplayName("External config overlays classpath defaults cleanly")
    void externalConfigOverlaysDefaults(@TempDir Path tempDir) throws IOException {
        Path override = tempDir.resolve("attendance.properties");
        Files.writeString(override, """
                attendance.dataset.size=250
                attendance.departments=CS,DATA
                attendance.default.query=DATA
                """, StandardCharsets.UTF_8);

        AttendanceConfig config = AttendanceConfig.load(override);
        assertEquals(250, config.datasetSize());
        assertEquals(List.of("CS", "DATA"), config.departments());
        assertEquals("DATA", config.defaultQuery());
        assertEquals(64, config.maxQueryLength());
    }

    @Test
    @DisplayName("Missing optional external config falls back to classpath defaults while required fails")
    void missingExternalConfigBehavior(@TempDir Path tempDir) {
        Path missing = tempDir.resolve("does-not-exist.properties");
        AttendanceConfig fallback = AttendanceConfig.load(missing);
        assertEquals(45_000, fallback.datasetSize());

        assertThrows(ConfigurationException.class, () -> AttendanceConfig.loadRequiredExternal(missing));
    }

    @Test
    @DisplayName("Seeding is deterministic for identical seeds and varies for different seeds")
    void deterministicSeeding() {
        AttendanceProcessor processor = new AttendanceProcessor(defaultConfig());
        List<AttendanceRecord> first = processor.seedRecords(50, 999L);
        List<AttendanceRecord> second = processor.seedRecords(50, 999L);
        List<AttendanceRecord> third = processor.seedRecords(50, 1000L);

        assertEquals(first, second);
        assertNotEquals(first, third);
    }

    @Test
    @DisplayName("45,000-record seed, filter, and summary stay within configured System.nanoTime() budgets")
    void fortyFiveThousandRecordTimingBudgets() {
        AttendanceConfig config = defaultConfig();
        assertEquals(45_000, config.datasetSize());
        AttendanceProcessor processor = new AttendanceProcessor(config);

        // One small warm-up run to stabilize class loading and JIT profiling.
        List<AttendanceRecord> warmup = processor.seedRecords(500, 1L);
        processor.summarize(processor.filter(warmup, "CS", "", null));

        long seedStart = System.nanoTime();
        List<AttendanceRecord> records = processor.seedRecords();
        double seedMs = (System.nanoTime() - seedStart) / NANOS_PER_MS;

        long filterStart = System.nanoTime();
        List<AttendanceRecord> filtered = processor.filter(records, "CS", "", null);
        double filterMs = (System.nanoTime() - filterStart) / NANOS_PER_MS;

        long summaryStart = System.nanoTime();
        AttendanceSummary summary = processor.summarize(filtered);
        double summaryMs = (System.nanoTime() - summaryStart) / NANOS_PER_MS;

        assertEquals(45_000, records.size());
        assertFalse(filtered.isEmpty());
        assertEquals(filtered.size(), summary.totalRecords());
        assertTrue(summary.attendanceRatePercent() >= 0.0 && summary.attendanceRatePercent() <= 100.0);

        assertTrue(seedMs <= config.seedBudgetMs(),
                () -> String.format("Seed took %.2f ms (budget %d ms)", seedMs, config.seedBudgetMs()));
        assertTrue(filterMs <= config.filterBudgetMs(),
                () -> String.format("Filter took %.2f ms (budget %d ms)", filterMs, config.filterBudgetMs()));
        assertTrue(summaryMs <= config.summaryBudgetMs(),
                () -> String.format("Summary took %.2f ms (budget %d ms)", summaryMs, config.summaryBudgetMs()));
    }

    @Test
    @DisplayName("CLI returns clean errors without leaking stack traces on invalid inputs")
    void cliHandlesErrorsWithoutStackTraces() {
        ByteArrayOutputStream outBytes = new ByteArrayOutputStream();
        ByteArrayOutputStream errBytes = new ByteArrayOutputStream();

        int exitCode = AttendancePortalApp.run(
                new String[]{"--query", "x".repeat(200)},
                new PrintStream(outBytes, true, StandardCharsets.UTF_8),
                new PrintStream(errBytes, true, StandardCharsets.UTF_8)
        );

        String errText = errBytes.toString(StandardCharsets.UTF_8);
        assertEquals(2, exitCode);
        assertTrue(errText.startsWith("Validation error:"));
        assertFalse(errText.contains("Exception"));
        assertFalse(errText.contains("\tat "));
    }

    @Test
    @DisplayName("CLI succeeds end-to-end with valid flags and emits timing report")
    void cliEndToEndSuccess() {
        ByteArrayOutputStream outBytes = new ByteArrayOutputStream();
        ByteArrayOutputStream errBytes = new ByteArrayOutputStream();

        int exitCode = AttendancePortalApp.run(
                new String[]{"--query", "CS\t", "--page", "99999", "--page-size", "500"},
                new PrintStream(outBytes, true, StandardCharsets.UTF_8),
                new PrintStream(errBytes, true, StandardCharsets.UTF_8)
        );

        String outText = outBytes.toString(StandardCharsets.UTF_8);
        assertEquals(0, exitCode);
        assertTrue(errBytes.toString(StandardCharsets.UTF_8).isEmpty());
        assertTrue(outText.contains("Measured Timings (System.nanoTime)"));
        assertTrue(outText.contains("page clamped from 99999"));
        assertTrue(outText.contains("size clamped from 500"));
    }
}
