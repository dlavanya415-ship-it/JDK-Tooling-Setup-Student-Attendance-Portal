package edu.portal.attendance;

import java.time.LocalDate;
import java.util.Objects;

/**
 * Immutable attendance record modeled as a Java 21 record.
 */
public record AttendanceRecord(
        int recordId,
        String studentId,
        String studentName,
        String department,
        String courseCode,
        LocalDate sessionDate,
        AttendanceStatus status,
        int minutesLate
) {
    public AttendanceRecord {
        if (recordId <= 0) {
            throw new IllegalArgumentException("recordId must be positive");
        }
        studentId = requireText(studentId, "studentId");
        studentName = requireText(studentName, "studentName");
        department = requireText(department, "department");
        courseCode = requireText(courseCode, "courseCode");
        Objects.requireNonNull(sessionDate, "sessionDate must not be null");
        Objects.requireNonNull(status, "status must not be null");
        if (minutesLate < 0 || minutesLate > 240) {
            throw new IllegalArgumentException("minutesLate must be between 0 and 240");
        }
        if (status != AttendanceStatus.LATE && minutesLate != 0) {
            throw new IllegalArgumentException("minutesLate must be 0 when status is not LATE");
        }
    }

    private static String requireText(String value, String fieldName) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(fieldName + " must not be null or blank");
        }
        return value;
    }
}
