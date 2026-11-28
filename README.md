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
