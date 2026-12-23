package edu.portal.attendance;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

/**
 * Aggregated attendance statistics overall and broken down by department.
 */
public record AttendanceSummary(
        int totalRecords,
        int presentCount,
        int lateCount,
        int excusedCount,
        int absentCount,
        double attendanceRatePercent,
        double averageMinutesLate,
        Map<String, DepartmentBreakdown> byDepartment
) {
    public AttendanceSummary {
        Objects.requireNonNull(byDepartment, "byDepartment must not be null");
        byDepartment = Collections.unmodifiableMap(new LinkedHashMap<>(byDepartment));
    }

    public static AttendanceSummary empty() {
        return new AttendanceSummary(0, 0, 0, 0, 0, 0.0, 0.0, Map.of());
    }

    public record DepartmentBreakdown(
            String department,
            int totalRecords,
            int presentCount,
            int lateCount,
            int excusedCount,
            int absentCount,
            double attendanceRatePercent
    ) {
        public DepartmentBreakdown {
            if (department == null || department.isBlank()) {
                throw new IllegalArgumentException("department must not be blank");
            }
        }
    }
}
