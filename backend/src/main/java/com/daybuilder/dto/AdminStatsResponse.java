package com.daybuilder.dto;

public record AdminStatsResponse(
    long totalUsers,
    long activeUsers,
    long inactiveUsers,
    long activeAdmins,
    long totalTasks,
    long completedTasks,
    long pendingTasks,
    double completionRate
) {}
