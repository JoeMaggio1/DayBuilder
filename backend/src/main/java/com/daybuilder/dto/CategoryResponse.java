package com.daybuilder.dto;

public record CategoryResponse(
    Long id,
    String name,
    String color,
    long taskCount,
    long completedCount
) {
}
