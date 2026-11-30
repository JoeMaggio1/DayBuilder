
package com.daybuilder.repository;

import java.util.UUID;
import java.time.LocalDate;
import java.time.LocalTime;

import com.daybuilder.repository.UserRepository;

import com.daybuilder.model.Role;

import com.daybuilder.model.User;

import com.daybuilder.backend.BackendApplication;
import com.daybuilder.model.Task;
import com.daybuilder.service.TaskService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = BackendApplication.class)
@ActiveProfiles("test")
class TaskPersistenceTest {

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
    private TaskRepository repository;

    @Autowired
    private TaskService taskService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void savedTaskRemainsAfterTransactionCommits() {
        TransactionTemplate transaction =
            new TransactionTemplate(transactionManager);

        Long userId = transaction.execute(status -> createTestUser());

        Long taskId = transaction.execute(status -> {
            Task saved = taskService.createTask(
                new Task(
                    null,
                    "DAYB-90 Persistence Test",
                    "Verify committed data",
                    false
                ), userId
            );

            assertNotNull(saved.getId());
            return saved.getId();
        });

        assertNotNull(taskId);

        try {
            Task retrieved = transaction.execute(status ->
                repository.findByIdAndOwnerId(taskId, userId).orElseThrow()
            );

            assertNotNull(retrieved);
            assertEquals(
                "DAYB-90 Persistence Test",
                retrieved.getTitle()
            );
            assertEquals(
                "Verify committed data",
                retrieved.getDescription()
            );
            assertFalse(retrieved.isCompleted());

        } finally {
            transaction.executeWithoutResult(status -> {
                repository.deleteById(taskId);
                repository.flush();
                userRepository.deleteById(userId);
            });
        }
    }

    @Test
    void updatedTaskRemainsUpdatedAfterTransactionCommits() {
        TransactionTemplate transaction =
            new TransactionTemplate(transactionManager);

        Long userId = transaction.execute(status -> createTestUser());

        Long taskId = transaction.execute(status ->
            taskService.createTask(
                new Task(null, "Original", "Before update", false), userId
            ).getId()
        );

        assertNotNull(taskId);

        try {
            transaction.executeWithoutResult(status -> {
                Task update = new Task(
                    null,
                    "Updated",
                    "After update",
                    true
                );

                assertTrue(
                    taskService.updateTask(taskId, update, userId).isPresent()
                );
            });

            Task retrieved = transaction.execute(status ->
                repository.findByIdAndOwnerId(taskId, userId).orElseThrow()
            );

            assertEquals("Updated", retrieved.getTitle());
            assertEquals("After update", retrieved.getDescription());
            assertTrue(retrieved.isCompleted());

        } finally {
            transaction.executeWithoutResult(status -> {
                repository.deleteById(taskId);
                repository.flush();
                userRepository.deleteById(userId);
            });
        }
    }

    @Test
    void scheduledTaskPersistsAndUpdates() {
        TransactionTemplate transaction =
            new TransactionTemplate(transactionManager);

        Long userId = transaction.execute(
            status -> createTestUser()
        );

        Long taskId = transaction.execute(status -> {
            Task task = new Task(
                null, "Go to the gym", "", false
            );

            task.setScheduledDate(LocalDate.of(2026, 12, 1));
            task.setScheduledTime(LocalTime.of(10, 0));

            return taskService.createTask(task, userId).getId();
        });

        try {
            Task retrieved = transaction.execute(status ->
                repository.findByIdAndOwnerId(taskId, userId)
                    .orElseThrow()
            );

            assertEquals(
                LocalDate.of(2026, 12, 1),
                retrieved.getScheduledDate()
            );

            assertEquals(
                LocalTime.of(10, 0),
                retrieved.getScheduledTime()
            );

            transaction.executeWithoutResult(status -> {
                Task update = new Task(
                    null, "Go to the gym", "", false
                );

                update.setScheduledDate(LocalDate.of(2026, 12, 2));
                update.setScheduledTime(LocalTime.of(14, 0));

                assertTrue(
                    taskService.updateTask(taskId, update, userId)
                        .isPresent()
                );
            });

            Task updated = transaction.execute(status ->
                repository.findByIdAndOwnerId(taskId, userId)
                    .orElseThrow()
            );

            assertEquals(
                LocalDate.of(2026, 12, 2),
                updated.getScheduledDate()
            );

            assertEquals(
                LocalTime.of(14, 0),
                updated.getScheduledTime()
            );

        } finally {
            transaction.executeWithoutResult(status -> {
                repository.deleteById(taskId);
                repository.flush();
                userRepository.deleteById(userId);
            });
        }
    }

}
