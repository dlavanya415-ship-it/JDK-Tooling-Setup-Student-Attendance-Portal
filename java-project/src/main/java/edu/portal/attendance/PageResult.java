package edu.portal.attendance;

import java.util.List;
import java.util.Objects;

/**
 * Immutable paginated view over a query result with explicit clamping metadata.
 */
public record PageResult<T>(
        List<T> items,
        int page,
        int pageSize,
        int requestedPage,
        int requestedPageSize,
        int totalItems,
        int totalPages,
        boolean pageClamped,
        boolean pageSizeClamped
) {
    public PageResult {
        Objects.requireNonNull(items, "items must not be null");
        items = List.copyOf(items);
        if (page < 1) {
            throw new IllegalArgumentException("page must be >= 1");
        }
        if (pageSize < 1) {
            throw new IllegalArgumentException("pageSize must be >= 1");
        }
        if (totalItems < 0) {
            throw new IllegalArgumentException("totalItems must be >= 0");
        }
        if (totalPages < 1) {
            throw new IllegalArgumentException("totalPages must be >= 1");
        }
    }
}
