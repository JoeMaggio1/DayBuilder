package com.daybuilder.controller;

import com.daybuilder.dto.AdminStatsResponse;
import com.daybuilder.dto.AdminUserResponse;
import com.daybuilder.model.Role;
import com.daybuilder.service.AdminService;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/stats")
    public AdminStatsResponse getStats() {
        return adminService.getStats();
    }

    @GetMapping("/users")
    public List<AdminUserResponse> getUsers() {
        return adminService.getUsers();
    }

    @PatchMapping("/users/{id}/status")
    public AdminUserResponse updateStatus(
            @PathVariable Long id,
            @RequestBody StatusRequest request,
            Authentication authentication) {

        if (request == null || request.active() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Account status is required."
            );
        }

        return adminService.updateStatus(
            Long.valueOf(authentication.getName()),
            id,
            request.active()
        );
    }

    @PatchMapping("/users/{id}/role")
    public AdminUserResponse updateRole(
            @PathVariable Long id,
            @RequestBody RoleRequest request,
            Authentication authentication) {

        if (request == null || request.role() == null) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Account role is required."
            );
        }

        return adminService.updateRole(
            Long.valueOf(authentication.getName()),
            id,
            request.role()
        );
    }

    public record StatusRequest(Boolean active) {}

    public record RoleRequest(Role role) {}
}
