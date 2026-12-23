package edu.portal.attendance;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Properties;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Validated runtime configuration loaded from classpath application.properties
 * and optionally overlaid with external config/attendance.properties.
 */
public record AttendanceConfig(
        int datasetSize,
        long randomSeed,
        int maxQueryLength,
        int defaultPageSize,
        int maxPageSize,
        List<String> departments,
        long seedBudgetMs,
        long filterBudgetMs,
        long summaryBudgetMs,
        String defaultQuery,
        int defaultPage
) {
    public static final String CLASSPATH_RESOURCE = "application.properties";
    public static final Path DEFAULT_EXTERNAL_PATH = Path.of("config", "attendance.properties");

    private static final long MAX_CONFIG_FILE_BYTES = 64L * 1024L;
    private static final int MAX_DATASET_SIZE = 1_000_000;
    private static final int MAX_QUERY_LENGTH_LIMIT = 256;
    private static final int MAX_PAGE_SIZE_LIMIT = 1_000;
    private static final long MAX_BUDGET_MS = 60_000L;
    private static final Pattern DEPARTMENT_PATTERN = Pattern.compile("^[A-Z0-9_-]{2,12}$");

    public AttendanceConfig {
        Objects.requireNonNull(departments, "departments must not be null");
        departments = List.copyOf(departments);
    }

    /**
     * Loads baseline defaults from classpath and overlays config/attendance.properties when present.
     */
    public static AttendanceConfig load() {
        return load(DEFAULT_EXTERNAL_PATH);
    }

    /**
     * Loads baseline defaults from classpath and overlays the given external properties file when present.
     */
    public static AttendanceConfig load(Path externalPath) {
        Objects.requireNonNull(externalPath, "externalPath must not be null");
        Properties merged = loadClasspathDefaults();
        if (Files.exists(externalPath, LinkOption.NOFOLLOW_LINKS)) {
            overlayExternalFile(merged, externalPath);
        } else if (Files.isSymbolicLink(externalPath)) {
            throw new ConfigurationException("External config path must not be a symbolic link: " + externalPath.getFileName());
        }
        return fromProperties(merged);
    }

    /**
     * Loads strictly from an explicit external properties file layered on top of classpath defaults.
     * Fails fast if the specified file does not exist.
     */
    public static AttendanceConfig loadRequiredExternal(Path externalPath) {
        Objects.requireNonNull(externalPath, "externalPath must not be null");
        if (!Files.exists(externalPath, LinkOption.NOFOLLOW_LINKS)) {
            throw new ConfigurationException("Configuration file not found: " + externalPath.getFileName());
        }
        return load(externalPath);
    }

    static Properties loadClasspathDefaults() {
        Properties props = new Properties();
        ClassLoader loader = AttendanceConfig.class.getClassLoader();
        try (InputStream stream = loader.getResourceAsStream(CLASSPATH_RESOURCE)) {
            if (stream == null) {
                throw new ConfigurationException("Missing classpath resource: " + CLASSPATH_RESOURCE);
            }
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
                props.load(reader);
            }
        } catch (IOException | IllegalArgumentException ex) {
            throw new ConfigurationException("Failed to read classpath configuration: " + CLASSPATH_RESOURCE, ex);
        }
        return props;
    }

    private static void overlayExternalFile(Properties target, Path externalPath) {
        if (!Files.isRegularFile(externalPath, LinkOption.NOFOLLOW_LINKS)) {
            throw new ConfigurationException("External config must be a regular file: " + externalPath.getFileName());
        }
        try {
            long size = Files.size(externalPath);
            if (size > MAX_CONFIG_FILE_BYTES) {
                throw new ConfigurationException("External config exceeds 64 KiB safety limit.");
            }
            try (BufferedReader reader = Files.newBufferedReader(externalPath, StandardCharsets.UTF_8)) {
                Properties overrides = new Properties();
                overrides.load(reader);
                for (String name : overrides.stringPropertyNames()) {
                    target.setProperty(name, overrides.getProperty(name));
                }
            }
        } catch (IOException | IllegalArgumentException ex) {
            throw new ConfigurationException("Failed to parse configuration file: " + externalPath.getFileName(), ex);
        }
    }

    /**
     * Parses and validates every required configuration property.
     */
    public static AttendanceConfig fromProperties(Properties props) {
        Objects.requireNonNull(props, "props must not be null");

        int datasetSize = parseIntInRange(props, "attendance.dataset.size", 1, MAX_DATASET_SIZE);
        long randomSeed = parseLong(props, "attendance.random.seed");
        int maxQueryLength = parseIntInRange(props, "attendance.query.maxLength", 1, MAX_QUERY_LENGTH_LIMIT);
        int defaultPageSize = parseIntInRange(props, "attendance.page.defaultSize", 1, MAX_PAGE_SIZE_LIMIT);
        int maxPageSize = parseIntInRange(props, "attendance.page.maxSize", 1, MAX_PAGE_SIZE_LIMIT);

        if (defaultPageSize > maxPageSize) {
            throw new ConfigurationException(
                    "Property attendance.page.defaultSize (" + defaultPageSize
                            + ") must not exceed attendance.page.maxSize (" + maxPageSize + ")."
            );
        }

        List<String> departments = parseDepartments(props, "attendance.departments");
        long seedBudgetMs = parseLongInRange(props, "attendance.budget.seedMs", 1L, MAX_BUDGET_MS);
        long filterBudgetMs = parseLongInRange(props, "attendance.budget.filterMs", 1L, MAX_BUDGET_MS);
        long summaryBudgetMs = parseLongInRange(props, "attendance.budget.summaryMs", 1L, MAX_BUDGET_MS);

        String rawDefaultQuery = props.getProperty("attendance.default.query", "");
        String defaultQuery;
        try {
            defaultQuery = InputValidator.normalizeQuery(rawDefaultQuery, maxQueryLength);
        } catch (ValidationException ex) {
            throw new ConfigurationException("Property attendance.default.query is invalid: " + ex.getMessage());
        }

        int defaultPage = parseIntInRange(props, "attendance.default.page", 1, 100_000);

        return new AttendanceConfig(
                datasetSize,
                randomSeed,
                maxQueryLength,
                defaultPageSize,
                maxPageSize,
                departments,
                seedBudgetMs,
                filterBudgetMs,
                summaryBudgetMs,
                defaultQuery,
                defaultPage
        );
    }

    private static String requireProperty(Properties props, String key) {
        String value = props.getProperty(key);
        if (value == null || value.isBlank()) {
            throw new ConfigurationException("Missing or blank required property: " + key);
        }
        return value.trim();
    }

    private static int parseIntInRange(Properties props, String key, int min, int max) {
        String raw = requireProperty(props, key);
        final int value;
        try {
            value = Integer.parseInt(raw);
        } catch (NumberFormatException ex) {
            throw new ConfigurationException("Property " + key + " must be a valid integer.");
        }
        if (value < min || value > max) {
            throw new ConfigurationException(
                    "Property " + key + " must be between " + min + " and " + max + "."
            );
        }
        return value;
    }

    private static long parseLong(Properties props, String key) {
        String raw = requireProperty(props, key);
        try {
            return Long.parseLong(raw);
        } catch (NumberFormatException ex) {
            throw new ConfigurationException("Property " + key + " must be a valid long integer.");
        }
    }

    private static long parseLongInRange(Properties props, String key, long min, long max) {
        long value = parseLong(props, key);
        if (value < min || value > max) {
            throw new ConfigurationException(
                    "Property " + key + " must be between " + min + " and " + max + "."
            );
        }
        return value;
    }

    private static List<String> parseDepartments(Properties props, String key) {
        String raw = requireProperty(props, key);
        String[] tokens = raw.split(",");
        Set<String> unique = new LinkedHashSet<>();
        for (String token : tokens) {
            String cleaned = token.trim().toUpperCase(Locale.ROOT);
            if (cleaned.isEmpty()) {
                continue;
            }
            if (!DEPARTMENT_PATTERN.matcher(cleaned).matches()) {
                throw new ConfigurationException(
                        "Invalid department code in " + key + ": expected 2-12 chars [A-Z0-9_-]."
                );
            }
            unique.add(cleaned);
        }
        if (unique.isEmpty()) {
            throw new ConfigurationException("Property " + key + " must define at least one department.");
        }
        return new ArrayList<>(unique);
    }
}
