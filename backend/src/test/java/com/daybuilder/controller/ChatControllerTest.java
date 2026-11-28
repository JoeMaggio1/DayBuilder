package com.daybuilder.controller;

import com.daybuilder.backend.BackendApplication;
import com.daybuilder.model.Role;
import com.daybuilder.model.User;
import com.daybuilder.repository.UserRepository;
import com.daybuilder.repository.TaskRepository;
import com.daybuilder.security.JwtService;
import com.daybuilder.service.OllamaService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(classes = BackendApplication.class)
@ActiveProfiles("test")
@Transactional
class ChatControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private OllamaService ollamaService;

    private MockMvc mockMvc;
    private String token;
    private Long userId;

    private static final String REQUEST = """
        {
          "message": "Gym at 10am and laundry at 2pm today",
          "currentDate": "2026-11-27"
        }
        """;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
            .webAppContextSetup(context)
            .apply(SecurityMockMvcConfigurers.springSecurity())
            .build();

        User user = userRepository.saveAndFlush(
            new User(
                "chat-test@example.com",
                "test-password-hash",
                Role.USER
            )
        );

        userId = user.getId();

        token = "Bearer " + jwtService.generateToken(
            userId, user.getRole().name()
        );
    }

    @Test
    void chatRequiresAuthentication() throws Exception {
        mockMvc.perform(post("/chat/parse")
                .contentType(MediaType.APPLICATION_JSON)
                .content(REQUEST))
            .andExpect(status().isUnauthorized());

        verifyNoInteractions(ollamaService);
    }

    @Test
    void parsesAndSortsTasksWithoutSavingThem() throws Exception {
        when(ollamaService.generate(anyString())).thenReturn("""
            {
              "message": "Suggested tasks",
              "tasks": [
                {
                  "title": "Do laundry",
                  "description": "",
                  "scheduledDate": "2026-11-27",
                  "scheduledTime": "14:00:00"
                },
                {
                  "title": "Go to gym",
                  "description": "",
                  "scheduledDate": "2026-11-27",
                  "scheduledTime": "10:00:00"
                }
              ]
            }
            """);

        int before = taskRepository
            .findByOwnerIdOrderByIdAsc(userId).size();

        mockMvc.perform(post("/chat/parse")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(REQUEST))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.tasks.length()").value(2))
            .andExpect(jsonPath("$.tasks[0].title").value("Go to gym"))
            .andExpect(jsonPath("$.tasks[0].scheduledDate")
                .value("2026-11-27"))
            .andExpect(jsonPath("$.tasks[0].scheduledTime")
                .value("10:00:00"))
            .andExpect(jsonPath("$.tasks[1].title").value("Do laundry"))
            .andExpect(jsonPath("$.tasks[1].scheduledTime")
                .value("14:00:00"));

        assertEquals(
            before,
            taskRepository.findByOwnerIdOrderByIdAsc(userId).size()
        );
    }

    @Test
    void acceptsTasksWithoutSchedulingInformation() throws Exception {
        when(ollamaService.generate(anyString())).thenReturn("""
            {
              "message": "Suggested tasks",
              "tasks": [
                {
                  "title": "Clean room",
                  "description": "",
                  "scheduledDate": null,
                  "scheduledTime": null
                }
              ]
            }
            """);

        mockMvc.perform(post("/chat/parse")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(REQUEST))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.tasks[0].title").value("Clean room"))
            .andExpect(jsonPath("$.tasks[0].scheduledDate").isEmpty())
            .andExpect(jsonPath("$.tasks[0].scheduledTime").isEmpty())
            .andExpect(jsonPath("$.message").value(
                "Review your suggested tasks and fill in any missing dates or times."
            ));
    }

    @Test
    void rejectsEmptyPlanningMessage() throws Exception {
        mockMvc.perform(post("/chat/parse")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "message": "",
                      "currentDate": "2026-11-27"
                    }
                    """))
            .andExpect(status().isBadRequest());

        verifyNoInteractions(ollamaService);
    }

    @Test
    void rejectsMissingCurrentDate() throws Exception {
        mockMvc.perform(post("/chat/parse")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {"message": "Go to gym"}
                    """))
            .andExpect(status().isBadRequest());

        verifyNoInteractions(ollamaService);
    }

    @Test
    void handlesUnavailableOllama() throws Exception {
        when(ollamaService.generate(anyString()))
            .thenThrow(new IllegalStateException("Ollama unavailable"));

        mockMvc.perform(post("/chat/parse")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(REQUEST))
            .andExpect(status().isServiceUnavailable());
    }

    @Test
    void rejectsMalformedAiResponse() throws Exception {
        when(ollamaService.generate(anyString()))
            .thenReturn("not valid JSON");

        mockMvc.perform(post("/chat/parse")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(REQUEST))
            .andExpect(status().isServiceUnavailable());
    }

    @Test
    void rejectsBlankGeneratedTaskTitle() throws Exception {
        when(ollamaService.generate(anyString())).thenReturn("""
            {
              "message": "Suggested tasks",
              "tasks": [
                {
                  "title": "",
                  "description": "",
                  "scheduledDate": null,
                  "scheduledTime": null
                }
              ]
            }
            """);

        mockMvc.perform(post("/chat/parse")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(REQUEST))
            .andExpect(status().isServiceUnavailable());
    }

    @Test
    void handlesNoActionableTasks() throws Exception {
        when(ollamaService.generate(anyString())).thenReturn("""
            {
              "message": "",
              "tasks": []
            }
            """);

        mockMvc.perform(post("/chat/parse")
                .header("Authorization", token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(REQUEST))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.tasks.length()").value(0))
            .andExpect(jsonPath("$.message")
                .value("No actionable tasks were found."));
    }
}
