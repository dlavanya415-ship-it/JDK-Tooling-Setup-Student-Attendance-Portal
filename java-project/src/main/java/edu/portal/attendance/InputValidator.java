package edu.portal.attendance;

import java.util.List;
import java.util.Locale;
import java.util.Objects;

/**
 * Upfront input hygiene utilities for search queries, department filters,
 * and pagination bounds.
 */
public final class InputValidator {
    private static final int HARD_RAW_MULTIPLIER = 4;
    private static final int MIN_HARD_RAW_LIMIT = 128;

    private InputValidator() {
    }

    /**
     * Strips ISO control characters, collapses whitespace, and enforces maxQueryLength.
     * Null or blank queries normalize safely to the empty string (match-all).
     */
    public static String normalizeQuery(String rawQuery, int maxQueryLength) {
        if (maxQueryLength < 1) {
            throw new IllegalArgumentException("maxQueryLength must be >= 1");
        }
        if (rawQuery == null) {
            return "";
        }

        int hardRawLimit = Math.max(maxQueryLength * HARD_RAW_MULTIPLIER, MIN_HARD_RAW_LIMIT);
        if (rawQuery.length() > hardRawLimit) {
            throw new ValidationException(
                    "Search query exceeds raw input safety limit (" + hardRawLimit + " characters)."
            );
        }

        StringBuilder cleaned = new StringBuilder(Math.min(rawQuery.length(), maxQueryLength));
        boolean previousWasSpace = false;
        for (int i = 0; i < rawQuery.length(); i++) {
            char ch = rawQuery.charAt(i);
            if (Character.isISOControl(ch)) {
                if (ch == '\t' || ch == '\n' || ch == '\r') {
                    if (!previousWasSpace && cleaned.length() > 0) {
                        cleaned.append(' ');
                        previousWasSpace = true;
                    }
                }
                continue;
            }
            if (Character.isWhitespace(ch)) {
                if (!previousWasSpace && cleaned.length() > 0) {
                    cleaned.append(' ');
                    previousWasSpace = true;
                }
                continue;
            }
            cleaned.append(ch);
            previousWasSpace = false;
        }

        String normalized = cleaned.toString().trim();
        if (normalized.length() > maxQueryLength) {
            throw new ValidationException(
                    "Search query length (" + normalized.length()
                            + ") exceeds maximum allowed length (" + maxQueryLength + ")."
            );
        }
        return normalized;
    }

    /**
     * Validates a query that must be non-blank after stripping control characters.
     */
    public static String requireNonBlankQuery(String rawQuery, int maxQueryLength) {
        String normalized = normalizeQuery(rawQuery, maxQueryLength);
        if (normalized.isEmpty()) {
            throw new ValidationException("Search query must not be null or blank.");
        }
        return normalized;
    }

    /**
     * Validates an optional department filter against configured departments.
     * Null, blank, or "ALL" resolves to empty string (no department restriction).
     */
    public static String normalizeDepartment(String rawDepartment, List<String> allowedDepartments) {
        Objects.requireNonNull(allowedDepartments, "allowedDepartments must not be null");
        if (rawDepartment == null) {
            return "";
        }
        String stripped = stripControlChars(rawDepartment).trim().toUpperCase(Locale.ROOT);
        if (stripped.isEmpty() || "ALL".equals(stripped)) {
            return "";
        }
        if (!allowedDepartments.contains(stripped)) {
            throw new ValidationException(
                    "Unknown department filter '" + stripped + "'. Allowed: " + String.join(", ", allowedDepartments)
            );
        }
        return stripped;
    }

    /**
     * Clamps requested page size into [1, maxPageSize], substituting defaultPageSize when <= 0.
     */
    public static int clampPageSize(int requestedPageSize, int defaultPageSize, int maxPageSize) {
        if (defaultPageSize < 1 || maxPageSize < defaultPageSize) {
            throw new IllegalArgumentException("Invalid page size bounds");
        }
        if (requestedPageSize <= 0) {
            return defaultPageSize;
        }
        return Math.min(requestedPageSize, maxPageSize);
    }

    /**
     * Clamps requested 1-based page number into [1, max(1, totalPages)].
     */
    public static int clampPage(int requestedPage, int totalPages) {
        int safeTotalPages = Math.max(1, totalPages);
        if (requestedPage < 1) {
            return 1;
        }
        return Math.min(requestedPage, safeTotalPages);
    }

    /**
     * Removes all ISO control characters without allocating extra arrays.
     */
    public static String stripControlChars(String input) {
        if (input == null || input.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder(input.length());
        for (int i = 0; i < input.length(); i++) {
            char ch = input.charAt(i);
            if (!Character.isISOControl(ch)) {
                sb.append(ch);
            }
        }
        return sb.toString();
    }

    /**
     * Parses a strict base-10 integer CLI flag value with a descriptive validation error.
     */
    public static int parseCliInt(String rawValue, String flagName) {
        if (rawValue == null || rawValue.isBlank()) {
            throw new ValidationException("Flag " + flagName + " requires an integer value.");
        }
        try {
            return Integer.parseInt(rawValue.trim());
        } catch (NumberFormatException ex) {
            throw new ValidationException("Flag " + flagName + " must be a valid integer.");
        }
    }
}
