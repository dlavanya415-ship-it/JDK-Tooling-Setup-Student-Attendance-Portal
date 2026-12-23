package edu.portal.attendance;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.TreeMap;

/**
 * Core processor for deterministic seeding, validated filtering, O(n) summarization,
 * and clamped pagination of Student Attendance records.
 */
public final class AttendanceProcessor {
    private static final String[] FIRST_NAMES = {
            "Aarav", "Maya", "Liam", "Priya", "Noah", "Sofia", "Ethan", "Nadia",
            "Daniel", "Chloe", "Kiran", "Hannah", "Omar", "Grace", "Mateo", "Zara"
    };

    private static final String[] LAST_NAMES = {
            "Patel", "Chen", "Kim", "Rivera", "Nair", "Brooks", "Singh", "Alvarez",
            "Bennett", "Iyer", "Okafor", "Kowalski", "Santos", "Tanaka", "Morgan", "Das"
    };

    private static final int[] COURSE_NUMBERS = {101, 104, 201, 204, 302, 315, 401, 410};
    private static final LocalDate TERM_START = LocalDate.of(2026, 1, 12);

    private final AttendanceConfig config;

    public AttendanceProcessor(AttendanceConfig config) {
        this.config = Objects.requireNonNull(config, "config must not be null");
    }

    /**
     * Generates a deterministic, unmodifiable dataset of size config.datasetSize().
     */
    public List<AttendanceRecord> seedRecords() {
        return seedRecords(config.datasetSize(), config.randomSeed());
    }

    /**
     * Generates a deterministic, unmodifiable dataset of the requested size and seed.
     */
    public List<AttendanceRecord> seedRecords(int count, long seed) {
        if (count < 0) {
            throw new IllegalArgumentException("count must be >= 0");
        }
        if (count == 0) {
            return List.of();
        }

        List<String> departments = config.departments();
        int deptCount = departments.size();
        Random rng = new Random(seed);
        List<AttendanceRecord> records = new ArrayList<>(count);

        for (int i = 0; i < count; i++) {
            int recordId = i + 1;
            int studentNumber = 1 + rng.nextInt(4_500);
            String studentId = formatStudentId(studentNumber);
            String studentName = FIRST_NAMES[rng.nextInt(FIRST_NAMES.length)]
                    + " "
                    + LAST_NAMES[rng.nextInt(LAST_NAMES.length)];
            String department = departments.get(rng.nextInt(deptCount));
            String courseCode = department + "-" + COURSE_NUMBERS[rng.nextInt(COURSE_NUMBERS.length)];
            LocalDate sessionDate = TERM_START.plusDays(rng.nextInt(112));

            int roll = rng.nextInt(100);
            AttendanceStatus status;
            int minutesLate = 0;
            if (roll < 78) {
                status = AttendanceStatus.PRESENT;
            } else if (roll < 88) {
                status = AttendanceStatus.LATE;
                minutesLate = 3 + rng.nextInt(28);
            } else if (roll < 92) {
                status = AttendanceStatus.EXCUSED;
            } else {
                status = AttendanceStatus.ABSENT;
            }

            records.add(new AttendanceRecord(
                    recordId,
                    studentId,
                    studentName,
                    department,
                    courseCode,
                    sessionDate,
                    status,
                    minutesLate
            ));
        }

        return List.copyOf(records);
    }

    /**
     * Filters records using upfront input validation and zero-allocation case-insensitive matching.
     */
    public List<AttendanceRecord> filter(
            List<AttendanceRecord> records,
            String rawQuery,
            String rawDepartment,
            AttendanceStatus statusFilter
    ) {
        Objects.requireNonNull(records, "records must not be null");
        String query = InputValidator.normalizeQuery(rawQuery, config.maxQueryLength());
        String department = InputValidator.normalizeDepartment(rawDepartment, config.departments());

        if (records.isEmpty()) {
            return List.of();
        }
        if (query.isEmpty() && department.isEmpty() && statusFilter == null) {
            return records;
        }

        String lowerQuery = query.isEmpty() ? "" : toAsciiLower(query);
        List<AttendanceRecord> matched = new ArrayList<>();
        for (AttendanceRecord record : records) {
            if (statusFilter != null && record.status() != statusFilter) {
                continue;
            }
            if (!department.isEmpty() && !record.department().equals(department)) {
                continue;
            }
            if (!lowerQuery.isEmpty() && !matchesQuery(record, lowerQuery)) {
                continue;
            }
            matched.add(record);
        }
        return matched;
    }

    /**
     * Summarizes attendance counts, rates, and average lateness in a single O(n) pass.
     */
    public AttendanceSummary summarize(List<AttendanceRecord> records) {
        Objects.requireNonNull(records, "records must not be null");
        if (records.isEmpty()) {
            return AttendanceSummary.empty();
        }

        int present = 0;
        int late = 0;
        int excused = 0;
        int absent = 0;
        long totalLateMinutes = 0L;
        Map<String, MutableCounts> perDept = new TreeMap<>();

        for (AttendanceRecord record : records) {
            MutableCounts deptCounts = perDept.computeIfAbsent(record.department(), ignored -> new MutableCounts());
            deptCounts.total++;
            switch (record.status()) {
                case PRESENT -> {
                    present++;
                    deptCounts.present++;
                }
                case LATE -> {
                    late++;
                    totalLateMinutes += record.minutesLate();
                    deptCounts.late++;
                }
                case EXCUSED -> {
                    excused++;
                    deptCounts.excused++;
                }
                case ABSENT -> {
                    absent++;
                    deptCounts.absent++;
                }
            }
        }

        int total = records.size();
        double rate = percentage(present + late, total);
        double avgLate = late == 0 ? 0.0 : (double) totalLateMinutes / late;

        Map<String, AttendanceSummary.DepartmentBreakdown> breakdowns = new TreeMap<>();
        for (Map.Entry<String, MutableCounts> entry : perDept.entrySet()) {
            MutableCounts c = entry.getValue();
            breakdowns.put(
                    entry.getKey(),
                    new AttendanceSummary.DepartmentBreakdown(
                            entry.getKey(),
                            c.total,
                            c.present,
                            c.late,
                            c.excused,
                            c.absent,
                            percentage(c.present + c.late, c.total)
                    )
            );
        }

        return new AttendanceSummary(total, present, late, excused, absent, rate, avgLate, breakdowns);
    }

    /**
     * Returns a safely clamped, immutable page view over the supplied list.
     */
    public <T> PageResult<T> paginate(List<T> records, int requestedPage, int requestedPageSize) {
        Objects.requireNonNull(records, "records must not be null");
        int pageSize = InputValidator.clampPageSize(
                requestedPageSize,
                config.defaultPageSize(),
                config.maxPageSize()
        );
        boolean pageSizeClamped = requestedPageSize != pageSize;

        int totalItems = records.size();
        int totalPages = totalItems == 0 ? 1 : (int) Math.ceil((double) totalItems / pageSize);
        int page = InputValidator.clampPage(requestedPage, totalPages);
        boolean pageClamped = requestedPage != page;

        if (totalItems == 0) {
            return new PageResult<>(
                    List.of(),
                    page,
                    pageSize,
                    requestedPage,
                    requestedPageSize,
                    0,
                    1,
                    pageClamped,
                    pageSizeClamped
            );
        }

        int fromIndex = (page - 1) * pageSize;
        int toIndex = Math.min(fromIndex + pageSize, totalItems);
        return new PageResult<>(
                records.subList(fromIndex, toIndex),
                page,
                pageSize,
                requestedPage,
                requestedPageSize,
                totalItems,
                totalPages,
                pageClamped,
                pageSizeClamped
        );
    }

    private static boolean matchesQuery(AttendanceRecord record, String lowerQuery) {
        return containsIgnoreCase(record.studentId(), lowerQuery)
                || containsIgnoreCase(record.studentName(), lowerQuery)
                || containsIgnoreCase(record.department(), lowerQuery)
                || containsIgnoreCase(record.courseCode(), lowerQuery)
                || containsIgnoreCase(record.status().name(), lowerQuery);
    }

    private static String toAsciiLower(String value) {
        StringBuilder sb = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            sb.append(c >= 'A' && c <= 'Z' ? (char) (c + 32) : c);
        }
        return sb.toString();
    }

    private static boolean containsIgnoreCase(String haystack, String lowerNeedle) {
        int needleLen = lowerNeedle.length();
        int maxStart = haystack.length() - needleLen;
        for (int i = 0; i <= maxStart; i++) {
            boolean match = true;
            for (int j = 0; j < needleLen; j++) {
                char hc = haystack.charAt(i + j);
                if (hc >= 'A' && hc <= 'Z') {
                    hc = (char) (hc + 32);
                }
                if (hc != lowerNeedle.charAt(j)) {
                    match = false;
                    break;
                }
            }
            if (match) {
                return true;
            }
        }
        return false;
    }

    private static String formatStudentId(int number) {
        // Manual zero-padding avoids String.format overhead across 45,000+ rows.
        char[] digits = new char[] {'S', '2', '0', '2', '6', '-', '0', '0', '0', '0', '0'};
        int value = number;
        for (int idx = 10; idx >= 6; idx--) {
            digits[idx] = (char) ('0' + (value % 10));
            value /= 10;
        }
        return new String(digits);
    }

    private static double percentage(int numerator, int denominator) {
        if (denominator <= 0) {
            return 0.0;
        }
        return Math.round(((double) numerator * 10_000.0) / denominator) / 100.0;
    }

    private static final class MutableCounts {
        int total;
        int present;
        int late;
        int excused;
        int absent;
    }
}
