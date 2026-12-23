package edu.portal.attendance;

/**
 * Discrete attendance outcome recorded for a single student class session.
 */
public enum AttendanceStatus {
    PRESENT("Present"),
    LATE("Late"),
    EXCUSED("Excused"),
    ABSENT("Absent");

    private final String label;

    AttendanceStatus(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }

    /**
     * Present and late arrivals both count toward physical attendance rate.
     */
    public boolean countsAsAttended() {
        return this == PRESENT || this == LATE;
    }
}
