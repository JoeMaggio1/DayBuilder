package com.daybuilder.service;

import com.daybuilder.dto.CategoryResponse;
import com.daybuilder.model.Category;
import com.daybuilder.model.User;
import com.daybuilder.repository.CategoryRepository;
import com.daybuilder.repository.TaskRepository;
import com.daybuilder.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class CategoryService {

    // Colors handed out in order when a category is created without one.
    static final List<String> DEFAULT_COLORS = List.of(
            "#7657d4", "#e0598b", "#2f9e8f", "#e8913a",
            "#3d7be0", "#9b59b6", "#5fa83a", "#d64545"
    );

    private static final Pattern HEX_COLOR =
            Pattern.compile("^#[0-9a-fA-F]{6}$");

    private final CategoryRepository categories;
    private final UserRepository users;
    private final TaskRepository tasks;

    public CategoryService(
            CategoryRepository categories,
            UserRepository users,
            TaskRepository tasks) {
        this.categories = categories;
        this.users = users;
        this.tasks = tasks;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAll(Long userId) {
        Map<Long, long[]> counts = countsFor(userId);

        return categories.findAllByOwner_IdOrderByIdAsc(userId)
                .stream()
                .map(category -> toResponse(category, counts))
                .toList();
    }

    @Transactional
    public CategoryResponse create(Long userId, String name, String color) {
        User owner = users.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED));

        Category category = new Category(
                validateName(name), owner
        );

        if (color == null || color.isBlank()) {
            int existing = categories
                    .findAllByOwner_IdOrderByIdAsc(userId).size();
            category.setColor(
                    DEFAULT_COLORS.get(existing % DEFAULT_COLORS.size()));
        } else {
            category.setColor(validateColor(color));
        }

        return toResponse(categories.save(category), Map.of());
    }

    @Transactional
    public Optional<CategoryResponse> update(
            Long userId, Long categoryId, String name, String color) {

        String validName = validateName(name);
        String validColor = (color == null || color.isBlank())
                ? null
                : validateColor(color);

        return categories.findByIdAndOwner_Id(categoryId, userId)
                .map(category -> {
                    category.setName(validName);
                    if (validColor != null) {
                        category.setColor(validColor);
                    }
                    Category saved = categories.save(category);
                    return toResponse(saved, countsFor(userId));
                });
    }

    @Transactional
    public boolean delete(Long userId, Long categoryId) {
        Optional<Category> found =
                categories.findByIdAndOwner_Id(categoryId, userId);

        if (found.isEmpty()) {
            return false;
        }

        // Keep tasks, but remove their category assignment.
        tasks.clearCategoryAssignments(categoryId);

        categories.delete(found.get());
        return true;
    }

    private String validateName(String name) {
        if (name == null || name.isBlank()
                || name.trim().length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Category name must contain 1-100 characters"
            );
        }
        return name.trim();
    }

    private String validateColor(String color) {
        String trimmed = color.trim();
        if (!HEX_COLOR.matcher(trimmed).matches()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Color must be a hex value like #7657d4"
            );
        }
        return trimmed.toLowerCase();
    }

    // categoryId -> {taskCount, completedCount}
    private Map<Long, long[]> countsFor(Long userId) {
        Map<Long, long[]> counts = new HashMap<>();

        for (Object[] row : tasks.countTasksByCategory(userId)) {
            Long categoryId = ((Number) row[0]).longValue();
            long total = row[1] == null ? 0 : ((Number) row[1]).longValue();
            long done = row[2] == null ? 0 : ((Number) row[2]).longValue();
            counts.put(categoryId, new long[] { total, done });
        }

        return counts;
    }

    private CategoryResponse toResponse(
            Category category, Map<Long, long[]> counts) {

        long[] count = counts.getOrDefault(
                category.getId(), new long[] { 0, 0 });

        String color = category.getColor() != null
                ? category.getColor()
                : DEFAULT_COLORS.get(
                        (int) (category.getId() % DEFAULT_COLORS.size()));

        return new CategoryResponse(
                category.getId(),
                category.getName(),
                color,
                count[0],
                count[1]
        );
    }
}
