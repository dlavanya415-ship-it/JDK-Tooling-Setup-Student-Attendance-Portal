package edu.portal.attendance;

import java.io.Serial;

/**
 * Signals an invalid, unreadable, or malformed configuration property.
 * Messages are intentionally safe for end-user CLI display.
 */
public class ConfigurationException extends RuntimeException {
    @Serial
    private static final long serialVersionUID = 1L;

    public ConfigurationException(String message) {
        super(message);
    }

    public ConfigurationException(String message, Throwable cause) {
        super(message, cause);
    }
}
