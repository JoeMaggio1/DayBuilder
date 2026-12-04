
package com.daybuilder.service;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import com.daybuilder.model.Category;
import com.daybuilder.model.Task;
import com.daybuilder.model.User;
import com.daybuilder.repository.CategoryRepository;
import com.daybuilder.repository.TaskRepository;
import com.daybuilder.repository.UserRepository;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;

    public TaskService(
            TaskRepository taskRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository) {
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
    }

    // Turn the categoryId a client sent into a Category this user owns.
    // null means "no category"; someone else's category is rejected.
    private Category resolveCategory(Long categoryId, Long userId) {
        if (categoryId == null) {
            return null;
        }

        return categoryRepository
            .findByIdAndOwner_Id(categoryId, userId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Unknown category"
            ));
    }

    // Return only tasks belonging to this user
    public List<Task> getAllTasks(Long userId) {
        return taskRepository.findByOwnerIdOrderByIdAsc(userId);
    }

    // Find a task only if the user owns it
    public Optional<Task> getTaskById(Long id, Long userId) {
        return taskRepository.findByIdAndOwnerId(id, userId);
    }

    // Create a task and assign it to the signed-in user
    @Transactional
    public Task createTask(Task task, Long userId) {
        User owner = userRepository.findById(userId)
            .orElseThrow(() ->
                new IllegalArgumentException("User not found")
            );

        Task newTask = new Task(
            null,
            task.getTitle(),
            task.getDescription(),
            task.isCompleted()
        );

        newTask.setOwner(owner);
        newTask.setScheduledDate(task.getScheduledDate());
        newTask.setScheduledTime(task.getScheduledTime());
        newTask.setCategory(
            resolveCategory(task.getCategoryId(), userId)
        );

        return taskRepository.save(newTask);
    }

    // Update only tasks owned by this user
    @Transactional
    public Optional<Task> updateTask(
            Long id,
            Task updatedTask,
            Long userId) {

        return taskRepository.findByIdAndOwnerId(id, userId)
            .map(existingTask -> {
                existingTask.setTitle(updatedTask.getTitle());
                existingTask.setDescription(
                    updatedTask.getDescription()
                );
                existingTask.setCompleted(
                    updatedTask.isCompleted()
                );

                existingTask.setScheduledDate(
                    updatedTask.getScheduledDate()
                );
                existingTask.setScheduledTime(
                    updatedTask.getScheduledTime()
                );

                existingTask.setCategory(
                    resolveCategory(updatedTask.getCategoryId(), userId)
                );

                return taskRepository.save(existingTask);
            });
    }

    // Delete only tasks owned by this user
    @Transactional
    public boolean deleteTask(Long id, Long userId) {
        Optional<Task> task =
            taskRepository.findByIdAndOwnerId(id, userId);

        if (task.isEmpty()) {
            return false;
        }

        taskRepository.delete(task.get());
        return true;
    }

    // Admin-only bulk deletion of the current user's tasks
    @Transactional
    public int clearCompletedTasks(Long userId) {
        return taskRepository.deleteCompletedTasks(userId);
    }
}
