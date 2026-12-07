# DayBuilder

## AI Planning Assistant

DayBuilder includes an AI-powered planning assistant that converts
natural language descriptions into structured, scheduled tasks.

### Features

- Natural language task extraction using Ollama
- Automatic date and time interpretation
- Chronological task organization
- Editable suggestions before saving
- Selective task creation
- JWT-authenticated chatbot endpoint
- Manual task scheduling and editing
- Graceful handling of AI service failures

### Ollama Setup

1. Install Ollama from https://ollama.com/download.
2. Run: ollama pull qwen2.5:3b
3. If Ollama is not already running, run: ollama serve
4. Start the DayBuilder backend and frontend normally.

Default Ollama URL: http://localhost:11434
Default model: qwen2.5:3b

These defaults can be overridden using the Spring Boot
properties ollama.url and ollama.model.

### Database Setup

Run the following SQL in Supabase if the columns do not exist:

    ALTER TABLE public.tasks
    ADD COLUMN IF NOT EXISTS scheduled_date DATE,
    ADD COLUMN IF NOT EXISTS scheduled_time TIME;

Both columns are nullable, so existing tasks remain compatible.

### Using the AI Planner

1. Sign into DayBuilder.
2. Click the AI Planner button.
3. Describe your plans in natural language.

Example: Today I have class at 9am, laundry at 2pm,
and studying at 5pm.

4. Review and edit the suggested tasks.
5. Select the tasks you want to save.
6. Confirm task creation.

Tasks are saved to the authenticated user's account and
displayed chronologically. Suggestions are not saved automatically.

### API

POST /chat/parse

Requires a valid JWT in the Authorization Bearer header.
Accepts a message and currentDate and returns suggested tasks.

### Testing

Backend (from backend directory):

    ./mvnw clean verify -Dspring.profiles.active=test

Frontend (from frontend directory):

    npm run test -- --run
    npm run build

Automated chatbot tests mock Ollama, so installing the
AI model is not required to run the tests.

### Limitations

- AI-generated scheduling information may be inaccurate.
- Users should review suggestions before saving.
- Ambiguous dates and times may require manual correction.
- Ollama must be accessible to the backend.
- Planning requests do not retain conversation history.
## Design Patterns

### 1. Facade Pattern

**Location:** `frontend/src/services/taskService.js`

DayBuilder implements the Facade Pattern by providing a simplified interface between frontend components and the backend API.

Functions such as `getTasks()`, `createTask()`, `updateTask()`, and `deleteTask()` allow components to interact with the backend without directly handling HTTP requests, authentication headers, response parsing, or error handling.

This reduces coupling, eliminates duplicated logic, and improves maintainability and testability.

### 2. Repository Pattern

**Location:** `backend/src/main/java/com/daybuilder/repository/`

DayBuilder implements the Repository Pattern through TaskRepository, UserRepository, and CategoryRepository.

These interfaces separate the application's business logic from its PostgreSQL database. Service classes interact with repository methods rather than directly managing database connections and SQL operations.

This promotes separation of responsibilities, improves testability, and simplifies persistent data management.
### Hosted AI Assistant (Render Deployment)

DayBuilder supports both local Ollama and the hosted Groq API.
The AI provider is selected through environment variables.

For local development, Ollama remains the default provider.

For cloud deployment, configure the following environment
variables in the Render backend service:

| Environment Variable | Value |
| --- | --- |
| AI_PROVIDER | groq |
| GROQ_API_KEY | Your Groq API key |
| GROQ_MODEL | openai/gpt-oss-20b |

Keep the API key private and never commit it to GitHub.

After configuring these variables, redeploy the backend.
No frontend changes or database schema changes are required
for switching AI providers.

The hosted provider sends planning messages to Groq for
processing and is subject to API usage and rate limits.

## Administrator Dashboard

Administrators can access the Admin Dashboard through the
navigation menu.

### Features

- Platform-wide user and task statistics.
- Task completion rate and progress visualization.
- Registered user search and filtering by role and status.
- Account activation and deactivation.
- Administrator promotion and demotion.
- Protection against modifying one's own administrator account.
- Protection of the last active administrator.
- Clearing the administrator's own completed tasks.

### Admin API Endpoints

All endpoints require an authenticated, active administrator.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /admin/stats | Retrieve platform statistics |
| GET | /admin/users | Retrieve registered users |
| PATCH | /admin/users/{id}/status | Activate or deactivate an account |
| PATCH | /admin/users/{id}/role | Update an account's role |

Deactivated accounts retain their existing data but cannot
sign in or access authenticated endpoints. Role changes are
enforced by the backend.

Users should sign in again after account reactivation or
role changes. Previously issued tokens may become valid
again if their original role and active status are restored.

### Database Migration

Before deploying the updated backend to an existing
PostgreSQL database, execute:

backend/migrations/add_user_active.sql

This migration adds the active account field while
preserving existing accounts and their data.

### Testing

Backend:
./mvnw clean verify -Dspring.profiles.active=test

Frontend:
npm run test -- --run
npm run build

