package edu.portal.attendance;

import java.io.Serial;

/**
 * Signals invalid user input such as oversized queries, unknown departments,
 * or unsupported command-line flags.
 */
public class ValidationException extends RuntimeException {
    @Serial
    private static final long serialVersionUID = 1L;

    public ValidationException(String message) {
        super(message);
    }
}
