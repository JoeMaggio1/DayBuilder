package com.daybuilder.service;

import com.daybuilder.dto.AdminStatsResponse;
import com.daybuilder.dto.AdminUserResponse;
import com.daybuilder.model.Role;
import com.daybuilder.model.User;
import com.daybuilder.repository.TaskRepository;
import com.daybuilder.repository.UserRepository;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final TaskRepository taskRepository;

    public AdminService(
            UserRepository userRepository,
            TaskRepository taskRepository) {
        this.userRepository = userRepository;
        this.taskRepository = taskRepository;
    }

    // Calculate platform-wide statistics.
    @Transactional(readOnly = true)
    public AdminStatsResponse getStats() {
        long totalUsers = userRepository.count();
        long activeUsers = userRepository.countByActiveTrue();

        long activeAdmins =
            userRepository.countByRoleAndActiveTrue(Role.ADMIN);

        long totalTasks = taskRepository.count();
        long completedTasks = taskRepository.countByCompletedTrue();

        double completionRate = totalTasks == 0
            ? 0.0
            : Math.round(1000.0 * completedTasks / totalTasks) / 10.0;

        return new AdminStatsResponse(
            totalUsers,
            activeUsers,
            totalUsers - activeUsers,
            activeAdmins,
            totalTasks,
            completedTasks,
            totalTasks - completedTasks,
            completionRate
        );
    }

    // Return account information without passwords or private tasks.
    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers() {
        return userRepository.findAll(Sort.by("email"))
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional
    public AdminUserResponse updateStatus(
            Long adminId, Long userId, boolean active) {

        User user = findManagedUser(adminId, userId);

        if (!active) {
            protectLastAdmin(user);
        }

        user.setActive(active);

        return toResponse(userRepository.save(user));
    }

    @Transactional
    public AdminUserResponse updateRole(
            Long adminId, Long userId, Role role) {

        User user = findManagedUser(adminId, userId);

        if (role != Role.ADMIN) {
            protectLastAdmin(user);
        }

        user.setRole(role);

        return toResponse(userRepository.save(user));
    }

    private User findManagedUser(Long adminId, Long userId) {
        // Lock account rows to serialize administrative changes.
        List<User> users = userRepository.findAllForAdminUpdate();

        boolean authorized = users.stream().anyMatch(user ->
            user.getId().equals(adminId)
                && user.isActive()
                && user.getRole() == Role.ADMIN
        );

        if (!authorized) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Administrator access required."
            );
        }

        if (adminId.equals(userId)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "You cannot modify your own account."
            );
        }

        return users.stream()
            .filter(user -> user.getId().equals(userId))
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found."
            ));
    }

    private void protectLastAdmin(User user) {
        if (user.getRole() == Role.ADMIN
                && user.isActive()
                && userRepository.countByRoleAndActiveTrue(Role.ADMIN) <= 1) {

            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "The last active administrator cannot be removed."
            );
        }
    }

    private AdminUserResponse toResponse(User user) {
        return new AdminUserResponse(
            user.getId(),
            user.getEmail(),
            user.getRole().name(),
            user.isActive()
        );
    }
}
