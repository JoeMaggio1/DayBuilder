package com.daybuilder.controller;

import com.daybuilder.backend.BackendApplication;
import com.daybuilder.model.Role;
import com.daybuilder.model.User;
import com.daybuilder.model.Task;
import com.daybuilder.repository.UserRepository;
import com.daybuilder.repository.TaskRepository;
import com.daybuilder.security.JwtService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = BackendApplication.class)
@ActiveProfiles("test")
@Transactional
class AdminControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private MockMvc mockMvc;
    private User admin;
    private User user;
    private String adminToken;
    private String userToken;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
            .webAppContextSetup(context)
            .apply(springSecurity())
            .build();

        admin = userRepository.saveAndFlush(
            new User(
                "management-admin@example.com",
                passwordEncoder.encode("password123"),
                Role.ADMIN
            )
        );

        user = userRepository.saveAndFlush(
            new User(
                "management-user@example.com",
                passwordEncoder.encode("password123"),
                Role.USER
            )
        );

        adminToken = tokenFor(admin);
        userToken = tokenFor(user);
    }

    private String tokenFor(User account) {
        return "Bearer " + jwtService.generateToken(
            account.getId(),
            account.getRole().name()
        );
    }

    @Test
    void anonymousUserCannotAccessAdminPage() throws Exception {
        mockMvc.perform(get("/admin/users"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void regularUserCannotAccessAdminEndpoints() throws Exception {
        mockMvc.perform(get("/admin/users")
                .header("Authorization", userToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/admin/stats")
                .header("Authorization", userToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(patch("/admin/users/" + user.getId() + "/role")
                .header("Authorization", userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"ADMIN\"}"))
            .andExpect(status().isForbidden());

        mockMvc.perform(patch("/admin/users/" + admin.getId() + "/status")
                .header("Authorization", userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"active\":false}"))
            .andExpect(status().isForbidden());
    }

    @Test
    void adminCanViewUsersWithoutPasswords() throws Exception {
        mockMvc.perform(get("/admin/users")
                .header("Authorization", adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$").isArray())
            .andExpect(jsonPath("$[*].passwordHash").doesNotExist())
            .andExpect(jsonPath("$[*].tasks").doesNotExist());
    }

    @Test
    void adminCanViewPlatformStatistics() throws Exception {
        Task task = new Task(null, "Completed task", "", true);
        task.setOwner(user);
        taskRepository.saveAndFlush(task);

        mockMvc.perform(get("/admin/stats")
                .header("Authorization", adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalUsers")
                .value(userRepository.count()))
            .andExpect(jsonPath("$.activeUsers")
                .value(userRepository.countByActiveTrue()))
            .andExpect(jsonPath("$.totalTasks")
                .value(taskRepository.count()))
            .andExpect(jsonPath("$.completedTasks")
                .value(taskRepository.countByCompletedTrue()))
            .andExpect(jsonPath("$.completionRate").isNumber());
    }

    @Test
    void adminCanDeactivateAndReactivateUser() throws Exception {
        mockMvc.perform(patch("/admin/users/" + user.getId() + "/status")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"active\":false}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.active").value(false));

        assertFalse(userRepository.findById(user.getId())
            .orElseThrow().isActive());

        // Existing tokens must stop working.
        mockMvc.perform(get("/tasks")
                .header("Authorization", userToken))
            .andExpect(status().isUnauthorized());

        // Deactivated users cannot sign in.
        mockMvc.perform(post("/auth/signin")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"management-user@example.com",
                     "password":"password123"}
                    """))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/admin/users/" + user.getId() + "/status")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"active\":true}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.active").value(true));

        mockMvc.perform(post("/auth/signin")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"email":"management-user@example.com",
                     "password":"password123"}
                    """))
            .andExpect(status().isOk());
    }

    @Test
    void adminCanPromoteAndDemoteUser() throws Exception {
        mockMvc.perform(patch("/admin/users/" + user.getId() + "/role")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"ADMIN\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("ADMIN"));

        // An old regular-user token cannot gain admin privileges.
        mockMvc.perform(get("/admin/stats")
                .header("Authorization", userToken))
            .andExpect(status().isUnauthorized());

        User promoted = userRepository.findById(user.getId())
            .orElseThrow();

        String promotedToken = tokenFor(promoted);

        mockMvc.perform(get("/admin/stats")
                .header("Authorization", promotedToken))
            .andExpect(status().isOk());

        mockMvc.perform(patch("/admin/users/" + user.getId() + "/role")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"USER\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("USER"));

        // A previously issued admin token must no longer work.
        mockMvc.perform(get("/admin/stats")
                .header("Authorization", promotedToken))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void adminCannotModifyOwnAccount() throws Exception {
        mockMvc.perform(patch("/admin/users/" + admin.getId() + "/status")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"active\":false}"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/admin/users/" + admin.getId() + "/role")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"USER\"}"))
            .andExpect(status().isBadRequest());
    }

    @Test
    void missingUserReturnsNotFound() throws Exception {
        mockMvc.perform(patch("/admin/users/99999999/status")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"active\":false}"))
            .andExpect(status().isNotFound());
    }

    @Test
    void invalidRequestsAreRejected() throws Exception {
        mockMvc.perform(patch("/admin/users/" + user.getId() + "/status")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/admin/users/" + user.getId() + "/role")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/admin/users/" + user.getId() + "/role")
                .header("Authorization", adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"INVALID\"}"))
            .andExpect(status().isBadRequest());
    }
}
