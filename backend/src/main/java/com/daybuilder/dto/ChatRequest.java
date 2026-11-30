package com.daybuilder.dto;

import java.time.LocalDate;

public record ChatRequest(
    String message,
    LocalDate currentDate
) {}
