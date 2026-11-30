package com.daybuilder.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record SuggestedTask(
    String title,
    String description,
    LocalDate scheduledDate,
    LocalTime scheduledTime
) {}
