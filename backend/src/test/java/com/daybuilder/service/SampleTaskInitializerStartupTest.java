
package com.daybuilder.service;

import java.util.UUID;

import com.daybuilder.repository.UserRepository;

import com.daybuilder.model.Role;

import com.daybuilder.model.User;

import com.daybuilder.backend.BackendApplication;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(classes = BackendApplication.class)
@ActiveProfiles("test")
@org.springframework.transaction.annotation.Transactional
class SampleTaskInitializerStartupTest {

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


    @Test
    void newAccountStartsWithoutSampleTasks() {
        Long userId = createTestUser();
        assertTrue(taskService.getAllTasks(userId).isEmpty());
    }
}
