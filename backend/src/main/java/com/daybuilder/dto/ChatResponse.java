package com.daybuilder.dto;

import java.util.List;

public record ChatResponse(
    String message,
    List<SuggestedTask> tasks
) {}
