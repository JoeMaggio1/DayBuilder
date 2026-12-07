package com.daybuilder.dto;

public record AdminUserResponse(
    Long id,
    String email,
    String role,
    boolean active
) {}
