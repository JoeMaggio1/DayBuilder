import { useState, useRef } from "react";
import { parsePlanningMessage } from "../services/chatService";
import { createTask } from "../services/taskService";
import "./PlanningAssistant.css";

export default function PlanningAssistant({ onTaskAdded }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [lastMessage, setLastMessage] = useState("");
  const [reply, setReply] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);

  const selectedCount = suggestions.filter(
    (task) => task.selected
  ).length;

  async function handleSend(event) {
    event.preventDefault();

    if (!message.trim() || busy.current) return;

    busy.current = true;
    setLoading(true);
    setError("");
    setReply("");
    setSuggestions([]);
    setLastMessage(message.trim());

    try {
      const result = await parsePlanningMessage(message.trim());

      setReply(result.message);

      setSuggestions(
        result.tasks.map((task, index) => ({
          ...task,
          draftId: index,
          description: task.description || "",
          scheduledDate: task.scheduledDate || "",
          scheduledTime: task.scheduledTime?.slice(0, 5) || "",
          selected: true
        }))
      );

      setMessage("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }

  function updateSuggestion(id, field, value) {
    setSuggestions((current) =>
      current.map((task) =>
        task.draftId === id
          ? { ...task, [field]: value }
          : task
      )
    );
  }

  async function handleSave() {
    const selected = suggestions.filter(
      (task) => task.selected
    );

    if (!selected.length || busy.current) return;

    if (selected.some((task) => !task.title.trim())) {
      setError("Every selected task needs a title.");
      return;
    }

    busy.current = true;
    setSaving(true);
    setError("");

    const sessionToken = localStorage.getItem("authToken");
    let savedCount = 0;

    try {
      for (const task of selected) {
        if (localStorage.getItem("authToken") !== sessionToken) {
          throw new Error("Your session changed. Please sign in again.");
        }

        const savedTask = await createTask({
          title: task.title.trim(),
          description: task.description,
          scheduledDate: task.scheduledDate || null,
          scheduledTime: task.scheduledTime || null,
          completed: false
        });

        savedCount++;

        setSuggestions((current) =>
          current.filter(
            (item) => item.draftId !== task.draftId
          )
        );

        onTaskAdded(savedTask);
      }

      setReply(
        `${savedCount} ${savedCount === 1 ? "task" : "tasks"} added to your day!`
      );
    } catch (err) {
      setError(
        `${savedCount} tasks saved before an error occurred. Check your task list before retrying. ${err.message}`
      );
    } finally {
      setSaving(false);
      busy.current = false;
    }
  }

  return (
    <div className="planning-assistant">
      {open && (
        <section
          className="assistant-panel"
          aria-label="DayBuilder planning assistant"
        >
          <header className="assistant-header">
            <div className="assistant-avatar">✦</div>

            <div className="assistant-heading">
              <h2>DayBuilder Assistant</h2>
              <p>Your personal planning assistant</p>
            </div>

            <button
              type="button"
              className="assistant-close"
              aria-label="Close planning assistant"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </header>

          <div className="assistant-body">
            <div className="assistant-bubble">
              Hi! Tell me what you need to get done,
              and I'll help you organize your day. ✨
            </div>

            {lastMessage && (
              <div className="assistant-user-bubble">
                {lastMessage}
              </div>
            )}

            {loading && (
              <p className="assistant-thinking" role="status">
                ✦ Organizing your plans...
              </p>
            )}

            {reply && (
              <div className="assistant-bubble" role="status">
                {reply}
              </div>
            )}

            {suggestions.map((task, index) => (
              <div
                className="assistant-task"
                key={task.draftId}
              >
                <label className="assistant-select-task">
                  <input
                    type="checkbox"
                    checked={task.selected}
                    disabled={saving}
                    onChange={(event) =>
                      updateSuggestion(
                        task.draftId,
                        "selected",
                        event.target.checked
                      )
                    }
                  />
                  Task {index + 1}
                </label>

                <label>
                  Title
                  <input
                    value={task.title}
                    maxLength={255}
                    disabled={saving}
                    onChange={(event) =>
                      updateSuggestion(
                        task.draftId,
                        "title",
                        event.target.value
                      )
                    }
                  />
                </label>

                <label>
                  Description
                  <textarea
                    rows={2}
                    value={task.description}
                    disabled={saving}
                    onChange={(event) =>
                      updateSuggestion(
                        task.draftId,
                        "description",
                        event.target.value
                      )
                    }
                  />
                </label>

                <div className="assistant-date-time">
                  <label>
                    Date
                    <input
                      type="date"
                      value={task.scheduledDate}
                      disabled={saving}
                      onChange={(event) =>
                        updateSuggestion(
                          task.draftId,
                          "scheduledDate",
                          event.target.value
                        )
                      }
                    />
                  </label>

                  <label>
                    Time
                    <input
                      type="time"
                      value={task.scheduledTime}
                      disabled={saving}
                      onChange={(event) =>
                        updateSuggestion(
                          task.draftId,
                          "scheduledTime",
                          event.target.value
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            ))}

            {suggestions.length > 0 && (
              <>
                <p className="assistant-review-note">
                  AI suggestions may be inaccurate.
                  Please confirm your dates and times.
                </p>

                <button
                  type="button"
                  className="assistant-primary"
                  disabled={!selectedCount || saving || loading}
                  onClick={handleSave}
                >
                  {saving
                    ? "Adding tasks..."
                    : `+ Add ${selectedCount} ${
                        selectedCount === 1 ? "task" : "tasks"
                      } to my day`}
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setSuggestions([])}
                >
                  Discard suggestions
                </button>
              </>
            )}

            {error && <p role="alert">{error}</p>}
          </div>

          <form
            className="assistant-input-form"
            onSubmit={handleSend}
          >
            <textarea
              aria-label="Describe your day"
              placeholder="Tell me about your day..."
              value={message}
              rows={2}
              maxLength={2000}
              disabled={loading || saving}
              onChange={(event) =>
                setMessage(event.target.value)
              }
            />

            <button
              type="submit"
              aria-label="Send planning message"
              disabled={
                !message.trim() ||
                loading ||
                saving ||
                suggestions.length > 0
              }
            >
              ➤
            </button>
          </form>

          <p className="assistant-footer">
            Powered by AI · You stay in control
          </p>
        </section>
      )}

      <button
        type="button"
        className="assistant-launcher"
        aria-label={
          open
            ? "Hide planning assistant"
            : "Open planning assistant"
        }
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span aria-hidden="true">{open ? "×" : "✦"}</span>
        {!open && "AI Planner"}
      </button>
    </div>
  );
}
