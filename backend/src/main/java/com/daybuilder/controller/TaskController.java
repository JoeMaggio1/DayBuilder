
package com.daybuilder.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.daybuilder.model.Task;
import com.daybuilder.service.TaskService;

@RestController
@RequestMapping("/tasks")
public class TaskController {

    private final TaskService taskService;

    public TaskController(TaskService taskService) {
        this.taskService = taskService;
    }

    // Get the signed-in user's ID from their JWT
    private Long getUserId(Authentication authentication) {
        return Long.valueOf(authentication.getName());
    }

    // Return only the signed-in user's tasks
    @GetMapping
    public List<Task> getAllTasks(Authentication authentication) {
        Long userId = getUserId(authentication);
        return taskService.getAllTasks(userId);
    }

    // Create a task belonging to the signed-in user
    @PostMapping
    public ResponseEntity<Task> createTask(
            @RequestBody Task task,
            Authentication authentication) {

        Long userId = getUserId(authentication);

        Task createdTask = taskService.createTask(task, userId);

        return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(createdTask);
    }

    // Update a task only if the signed-in user owns it
    @PutMapping("/{id}")
    public ResponseEntity<Task> updateTask(
            @PathVariable Long id,
            @RequestBody Task task,
            Authentication authentication) {

        Long userId = getUserId(authentication);

        return taskService.updateTask(id, task, userId)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Delete a task only if the signed-in user owns it
    @DeleteMapping("/completed")
    public ResponseEntity<Void> clearCompletedTasks(
            Authentication authentication) {
        taskService.clearCompletedTasks(
            getUserId(authentication)
        );
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(
            @PathVariable Long id,
            Authentication authentication) {

        Long userId = getUserId(authentication);

        if (taskService.deleteTask(id, userId)) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}
