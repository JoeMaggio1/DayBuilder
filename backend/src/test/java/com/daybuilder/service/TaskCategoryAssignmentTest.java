package com.daybuilder.service;

import com.daybuilder.backend.BackendApplication;
import com.daybuilder.dto.CategoryResponse;
import com.daybuilder.model.Role;
import com.daybuilder.model.Task;
import com.daybuilder.model.User;
import com.daybuilder.repository.UserRepository;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

// Tasks can be assigned to a category the user owns, and categories
// report colors and per-category task counts.
@SpringBootTest(classes = BackendApplication.class)
@ActiveProfiles("test")
@Transactional
class TaskCategoryAssignmentTest {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TaskService taskService;

    @Autowired
    private CategoryService categoryService;

    private Long userId;

    private Long createUser() {
        return userRepository.saveAndFlush(
            new User(
                UUID.randomUUID() + "@example.com",
                "test-password-hash",
                Role.USER
            )
        ).getId();
    }

    private Task taskInCategory(String title, Long categoryId) {
        Task task = new Task(null, title, "", false);
        task.setCategoryId(categoryId);
        return task;
    }

    @BeforeEach
    void setUp() {
        userId = createUser();
    }

    @Test
    void createTask_assignsOwnedCategory() {
        CategoryResponse school =
            categoryService.create(userId, "School", null);

        Task created = taskService.createTask(
            taskInCategory("Essay", school.id()), userId
        );

        assertEquals(school.id(), created.getCategoryId());
        assertEquals("School", created.getCategoryName());
        assertEquals(school.color(), created.getCategoryColor());
    }

    @Test
    void createTask_rejectsAnotherUsersCategory() {
        Long otherUserId = createUser();
        CategoryResponse theirs =
            categoryService.create(otherUserId, "Private", null);

        assertThrows(
            ResponseStatusException.class,
            () -> taskService.createTask(
                taskInCategory("Sneaky", theirs.id()), userId
            )
        );
    }

    @Test
    void updateTask_canChangeAndClearCategory() {
        CategoryResponse work =
            categoryService.create(userId, "Work", null);
        CategoryResponse home =
            categoryService.create(userId, "Home", null);

        Task created = taskService.createTask(
            taskInCategory("Laundry", work.id()), userId
        );

        Task moved = taskService.updateTask(
            created.getId(), taskInCategory("Laundry", home.id()), userId
        ).orElseThrow();
        assertEquals(home.id(), moved.getCategoryId());

        Task cleared = taskService.updateTask(
            created.getId(), taskInCategory("Laundry", null), userId
        ).orElseThrow();
        assertNull(cleared.getCategoryId());
        assertNull(cleared.getCategoryName());
    }

    @Test
    void categories_reportTaskCountsAndColors() {
        CategoryResponse gym =
            categoryService.create(userId, "Gym", "#2F9E8F");

        taskService.createTask(taskInCategory("Legs", gym.id()), userId);
        Task done = taskInCategory("Cardio", gym.id());
        done.setCompleted(true);
        taskService.createTask(done, userId);
        taskService.createTask(new Task(null, "Loose", "", false), userId);

        List<CategoryResponse> all = categoryService.getAll(userId);

        assertEquals(1, all.size());
        assertEquals("#2f9e8f", all.get(0).color());
        assertEquals(2, all.get(0).taskCount());
        assertEquals(1, all.get(0).completedCount());
    }

    @Test
    void createCategory_rejectsBadColor() {
        assertThrows(
            ResponseStatusException.class,
            () -> categoryService.create(userId, "Bad", "purple")
        );
    }

    @Test
    void updateCategory_keepsColorWhenNoneSent() {
        CategoryResponse created =
            categoryService.create(userId, "Errands", "#e8913a");

        CategoryResponse renamed = categoryService
            .update(userId, created.id(), "Chores", null)
            .orElseThrow();

        assertEquals("Chores", renamed.name());
        assertEquals("#e8913a", renamed.color());
    }
}
