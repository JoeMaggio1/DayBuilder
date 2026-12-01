# DAYB-76 — Refactoring Log

## Refactoring: Duplicate API Request Logic

**File:** `frontend/src/services/taskService.js`

**Code smell:** Duplicate Code

**Refactoring technique:** Extract Method

### Problem

The API service originally repeated similar HTTP request-handling logic across `getTasks()`, `createTask()`, `updateTask()`, and `deleteTask()`.

Each function made a `fetch()` request and checked whether the response was successful. The GET, POST, and PUT functions also repeated JSON response parsing.

This made the code harder to maintain because changes to request handling would need to be made in multiple places.

### Solution

We applied Extract Method by introducing a shared `request(path, options)` helper.

The helper now handles making requests, checking unsuccessful responses, constructing error messages, and parsing JSON when appropriate.

The four exported API functions call the helper with their specific endpoints and request options.

### Testing

Before refactoring, all 36 frontend tests passed.

During refactoring, one test initially failed because the GET request passed an empty options object to `fetch()`. We corrected this to preserve the original GET behavior.

After the correction, all 36 tests passed again.

We then added two additional tests to verify that:

- Successful DELETE requests do not parse JSON.
- Successful GET requests parse JSON exactly once.

With these tests added, all 38 frontend tests passed across 6 test files.

### Result

The refactoring reduced duplicated request-handling code while preserving the existing API behavior.

Centralizing this logic makes future changes easier and reduces the risk of inconsistent error handling.

### Related Jira Tasks

- DAYB-73 — Identify Duplicate Code
- DAYB-74 — Refactor Duplicate API Request Logic
- DAYB-75 — Test Refactored API Behavior
- DAYB-76 — Document Refactoring

### Reference

https://refactoring.guru/smells/duplicate-code
## Refactoring: Centralize CORS Configuration

**Jira:** DAYB-39

**File:** `backend/src/main/java/com/daybuilder/config/CorsConfig.java`

**Code smell:** Duplicate Code

**Technique:** Centralize Configuration

**Problem:** Managing CORS configuration within individual controllers created unnecessary duplication.

**Solution:** Moved CORS configuration into a centralized configuration class.

**Result:** Improved maintainability and established consistent cross-origin access rules across the backend.

**Evidence:** https://github.com/JoeMaggio1/DayBuilder/pull/12

## Refactoring: Repository Dependency Injection

**Jira:** DAYB-63

**File:** `backend/src/main/java/com/daybuilder/service/TaskService.java`

**Code smell:** Tight Coupling

**Technique:** Dependency Injection

**Problem:** The service's dependency management made it more difficult to separate business logic from data access.

**Solution:** Injected TaskRepository through the TaskService constructor.

**Result:** Improved separation of responsibilities, modularity, and testability.

**Evidence:** https://github.com/JoeMaggio1/DayBuilder/pull/47

## Refactoring: Extract Task Creation Logic

**Jira:** DAYB-66

**File:** `frontend/src/TaskForm.jsx`

**Code smell:** Mixed Responsibilities

**Technique:** Extract Method / Facade

**Problem:** The TaskForm component handled both user interface responsibilities and backend communication.

**Solution:** Moved API communication into the createTask function within taskService.js.

**Result:** Simplified the frontend component and centralized API communication.

**Evidence:** https://github.com/JoeMaggio1/DayBuilder/pull/48

## Refactoring: Extract Sample Task Initialization

**Jira:** DAYB-82, DAYB-83, DAYB-84

**File:** `backend/src/main/java/com/daybuilder/service/TaskService.java`

**Code smell:** Mixed Responsibilities

**Technique:** Extract Class

**Problem:** The TaskService constructor was responsible for both managing tasks and initializing sample data.

**Solution:** Extracted sample data initialization into a separate SampleTaskInitializer component.

**Result:** Improved adherence to the Single Responsibility Principle and allowed TaskService to focus on task management.

**Evidence:**

- https://github.com/JoeMaggio1/DayBuilder/pull/69
- https://github.com/JoeMaggio1/DayBuilder/pull/70
- https://github.com/JoeMaggio1/DayBuilder/pull/74

**Subsequent development:** Automatic sample task creation was later removed when individual user accounts were introduced.