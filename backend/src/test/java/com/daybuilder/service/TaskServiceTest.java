
package com.daybuilder.service;

import java.util.UUID;

import com.daybuilder.repository.UserRepository;

import com.daybuilder.model.Role;

import com.daybuilder.model.User;

import com.daybuilder.backend.BackendApplication;
import com.daybuilder.model.Task;
import com.daybuilder.repository.TaskRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = BackendApplication.class)
@ActiveProfiles("test")
@Transactional
class TaskServiceTest {

    @Autowired
    private UserRepository userRepository;

    private Long createTestUser() {
        return userRepository.saveAndFlush(
            new User(
                UUID.randomUUID() + "@example.com",
                "test-password-hash",
                Role.USER
            )
        ).getId();
    }


    @Autowired
    private TaskService taskService;

    @Autowired
    private TaskRepository taskRepository;

    private Long userId;

    @BeforeEach
    void setUpUser() {
        userId = createTestUser();
    }

    @Test
    void getAllTasks_returnsTasksSortedById() {
        taskService.createTask(
            new Task(null, "First", "", false), userId
        );

        taskService.createTask(
            new Task(null, "Second", "", false), userId
        );

        List<Task> tasks = taskService.getAllTasks(userId);

        assertEquals(2, tasks.size());
        assertTrue(tasks.get(0).getId() < tasks.get(1).getId());
    }

    @Test
    void getTaskById_returnsMatchingTask() {
        Task created = taskService.createTask(
            new Task(null, "Homework", "Finish math", false), userId
        );

        Optional<Task> result =
            taskService.getTaskById(created.getId(), userId);

        assertTrue(result.isPresent());
        assertEquals("Homework", result.get().getTitle());
    }

    @Test
    void getTaskById_returnsEmptyForMissingTask() {
        assertTrue(
            taskService.getTaskById(Long.MAX_VALUE, userId).isEmpty()
        );
    }

    @Test
    void createTask_savesTaskInRepository() {
        Task created = taskService.createTask(
            new Task(null, "Study", "Exam review", false), userId
        );

        assertNotNull(created.getId());
        assertTrue(taskRepository.existsById(created.getId()));
    }

    @Test
    void createTask_ignoresSuppliedId() {
        Task created = taskService.createTask(
            new Task(999999L, "New Task", "", false), userId
        );

        assertNotEquals(999999L, created.getId());
        assertTrue(taskRepository.existsById(created.getId()));
    }

    @Test
    void updateTask_changesExistingTask() {
        Task created = taskService.createTask(
            new Task(null, "Old title", "Old description", false), userId
        );

        Task changes = new Task(
            null, "New title", "New description", true
        );

        Optional<Task> updated =
            taskService.updateTask(created.getId(), changes, userId);

        assertTrue(updated.isPresent());
        assertEquals("New title", updated.get().getTitle());
        assertTrue(updated.get().isCompleted());

        Task saved = taskRepository.findById(created.getId())
            .orElseThrow();

        assertEquals("New description", saved.getDescription());
    }

    @Test
    void updateTask_returnsEmptyForMissingTask() {
        Optional<Task> updated = taskService.updateTask(
            Long.MAX_VALUE,
            new Task(null, "Missing", "", false), userId
        );

        assertTrue(updated.isEmpty());
    }

    @Test
    void deleteTask_removesExistingTask() {
        Task created = taskService.createTask(
            new Task(null, "Delete me", "", false), userId
        );

        assertTrue(taskService.deleteTask(created.getId(), userId));
        assertFalse(
            taskRepository.existsById(created.getId())
        );
    }

    @Test
    void deleteTask_returnsFalseForMissingTask() {
        assertFalse(taskService.deleteTask(Long.MAX_VALUE, userId));
    }

    @Test
    void deleteTask_returnsFalseForNullId() {
        assertFalse(taskService.deleteTask(null, userId));
    }

    @Test
    void usersCannotAccessEachOthersTasks() {
        Long otherUserId = createTestUser();

        Task task = taskService.createTask(
            new Task(null, "Private task", "", false),
            userId
        );

        assertTrue(taskService.getAllTasks(otherUserId).isEmpty());

        assertTrue(
            taskService.getTaskById(
                task.getId(), otherUserId
            ).isEmpty()
        );

        assertTrue(
            taskService.updateTask(
                task.getId(),
                new Task(null, "Unauthorized", "", true),
                otherUserId
            ).isEmpty()
        );

        assertFalse(
            taskService.deleteTask(task.getId(), otherUserId)
        );

        assertTrue(
            taskService.getTaskById(task.getId(), userId)
                .isPresent()
        );
    }
}
