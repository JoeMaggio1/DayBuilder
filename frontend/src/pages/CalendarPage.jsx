import { useEffect, useMemo, useState } from "react";
import { getTasks, createTask, updateTask } from "../services/taskService";
import { getCategories } from "../services/categoryService";
import "./CalendarPage.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_PILLS = 3;

// "YYYY-MM-DD" in local time (matches how tasks store scheduledDate)
function toDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatTime(time) {
  if (!time) return "";
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

// 6 weeks of days covering the month, starting on Sunday
function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

function byTime(a, b) {
  return (a.scheduledTime || "99:99").localeCompare(b.scheduledTime || "99:99");
}

export default function CalendarPage() {
  const today = new Date();
  const todayKey = toDateKey(today);

  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState(todayKey);
  const [hiddenCategories, setHiddenCategories] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("");
  const [newCategoryId, setNewCategoryId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getTasks()
      .then((data) => setTasks(Array.isArray(data) ? data : []))
      .catch(() => setError("Could not load tasks."))
      .finally(() => setLoading(false));

    getCategories()
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]));
  }, []);

  const visibleTasks = useMemo(
    () =>
      tasks.filter(
        (task) => !hiddenCategories.has(task.categoryId ?? "none"),
      ),
    [tasks, hiddenCategories],
  );

  const tasksByDay = useMemo(() => {
    const map = new Map();
    for (const task of visibleTasks) {
      if (!task.scheduledDate) continue;
      if (!map.has(task.scheduledDate)) map.set(task.scheduledDate, []);
      map.get(task.scheduledDate).push(task);
    }
    for (const list of map.values()) list.sort(byTime);
    return map;
  }, [visibleTasks]);

  const unscheduledCount = visibleTasks.filter((t) => !t.scheduledDate).length;
  const days = buildMonthGrid(viewYear, viewMonth);
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" },
  );

  const selectedTasks = tasksByDay.get(selectedKey) || [];
  const [selYear, selMonth, selDay] = selectedKey.split("-").map(Number);
  const selectedLabel = new Date(selYear, selMonth - 1, selDay).toLocaleDateString(
    "en-US",
    { weekday: "long", month: "long", day: "numeric" },
  );

  function changeMonth(offset) {
    const next = new Date(viewYear, viewMonth + offset, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function goToToday() {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedKey(todayKey);
  }

  function selectDay(day) {
    setSelectedKey(toDateKey(day));
    if (day.getMonth() !== viewMonth) {
      setViewYear(day.getFullYear());
      setViewMonth(day.getMonth());
    }
  }

  function toggleCategory(id) {
    setHiddenCategories((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function toggleComplete(task) {
    try {
      setError("");
      const saved = await updateTask(task.id, {
        ...task,
        completed: !task.completed,
      });
      setTasks((current) =>
        current.map((item) => (item.id === task.id ? saved : item)),
      );
    } catch {
      setError("Could not update that task.");
    }
  }

  async function handleAdd(event) {
    event.preventDefault();
    if (!newTitle.trim() || saving) return;

    setSaving(true);
    setError("");

    try {
      const created = await createTask({
        title: newTitle.trim(),
        description: "",
        completed: false,
        scheduledDate: selectedKey,
        ...(newTime ? { scheduledTime: newTime } : {}),
        categoryId: newCategoryId ? Number(newCategoryId) : null,
      });
      setTasks((current) => [...current, created]);
      setNewTitle("");
      setNewTime("");
    } catch {
      setError("Could not add the task. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function taskColor(task) {
    return task.categoryColor || "var(--purple)";
  }

  return (
    <main className="dashboard calendar-page">
      <section className="dashboard-hero">
        <p className="eyebrow">SEE YOUR MONTH AT A GLANCE</p>
        <h1>
          Calendar<span className="purple-dot">.</span>
        </h1>
      </section>

      <div className="calendar-toolbar">
        <div className="calendar-nav">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => changeMonth(-1)}
          >
            ‹
          </button>
          <h2 className="calendar-month" aria-live="polite">
            {monthLabel}
          </h2>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => changeMonth(1)}
          >
            ›
          </button>
        </div>
        <button type="button" onClick={goToToday}>
          Today
        </button>
      </div>

      {categories.length > 0 && (
        <div className="calendar-filters" aria-label="Filter by category">
          {categories.map((category) => {
            const shown = !hiddenCategories.has(category.id);
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={shown}
                className={`calendar-filter${shown ? "" : " off"}`}
                style={{ "--chip-color": category.color || "var(--purple)" }}
                onClick={() => toggleCategory(category.id)}
              >
                <span className="chip-dot" aria-hidden="true" />
                {category.name}
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={!hiddenCategories.has("none")}
            className={`calendar-filter${
              hiddenCategories.has("none") ? " off" : ""
            }`}
            style={{ "--chip-color": "#b9b3c9" }}
            onClick={() => toggleCategory("none")}
          >
            <span className="chip-dot" aria-hidden="true" />
            No category
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <div className="calendar-layout">
        <section className="surface calendar-surface" aria-busy={loading}>
          <div className="calendar-grid">
            <div className="calendar-weekdays" aria-hidden="true">
              {WEEKDAYS.map((name) => (
                <span key={name}>
                  {name}
                </span>
              ))}
            </div>

            <div className="calendar-days">
              {days.map((day) => {
                const key = toDateKey(day);
                const dayTasks = tasksByDay.get(key) || [];
                const outside = day.getMonth() !== viewMonth;
                const classes = [
                  "calendar-day",
                  outside && "outside",
                  key === todayKey && "today",
                  key === selectedKey && "selected",
                ]
                  .filter(Boolean)
                  .join(" ");
                const label = `${day.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}, ${dayTasks.length} ${
                  dayTasks.length === 1 ? "task" : "tasks"
                }`;

                return (
                  <button
                    key={key}
                    type="button"
                    className={classes}
                    aria-label={label}
                    aria-pressed={key === selectedKey}
                    onClick={() => selectDay(day)}
                  >
                    <span className="calendar-date">{day.getDate()}</span>

                    <span className="calendar-pills">
                      {dayTasks.slice(0, MAX_PILLS).map((task) => (
                        <span
                          key={task.id}
                          className={`calendar-pill${
                            task.completed ? " done" : ""
                          }`}
                          style={{ "--pill-color": taskColor(task) }}
                        >
                          {task.scheduledTime && (
                            <span className="pill-time">
                              {formatTime(task.scheduledTime).replace(" ", "")}
                            </span>
                          )}
                          {task.title}
                        </span>
                      ))}
                      {dayTasks.length > MAX_PILLS && (
                        <span className="calendar-more">
                          +{dayTasks.length - MAX_PILLS} more
                        </span>
                      )}
                    </span>

                    {dayTasks.length > 0 && (
                      <span className="calendar-dots" aria-hidden="true">
                        {dayTasks.slice(0, 4).map((task) => (
                          <span
                            key={task.id}
                            style={{ background: taskColor(task) }}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {unscheduledCount > 0 && (
            <p className="calendar-note">
              {unscheduledCount}{" "}
              {unscheduledCount === 1 ? "task has" : "tasks have"} no date and
              {unscheduledCount === 1 ? " isn't" : " aren't"} shown here.
            </p>
          )}
        </section>

        <aside className="surface calendar-day-panel" aria-label="Selected day">
          <p className="eyebrow">SELECTED DAY</p>
          <h2>{selectedLabel}</h2>

          {loading ? (
            <p>Loading tasks...</p>
          ) : selectedTasks.length === 0 ? (
            <p className="calendar-empty">Nothing scheduled.</p>
          ) : (
            <ul className="calendar-day-tasks">
              {selectedTasks.map((task) => (
                <li
                  key={task.id}
                  className={task.completed ? "done" : ""}
                  style={{ "--pill-color": taskColor(task) }}
                >
                  <input
                    type="checkbox"
                    checked={task.completed}
                    aria-label={`Mark ${task.title} ${
                      task.completed ? "incomplete" : "complete"
                    }`}
                    onChange={() => toggleComplete(task)}
                  />
                  <div>
                    <span className="day-task-title">{task.title}</span>
                    <span className="day-task-meta">
                      {task.scheduledTime
                        ? formatTime(task.scheduledTime)
                        : "Any time"}
                      {task.categoryName && ` · ${task.categoryName}`}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form className="calendar-add" onSubmit={handleAdd}>
            <h3>Add to this day</h3>
            <input
              type="text"
              placeholder="Task title"
              aria-label="New task title"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              required
            />
            <div className="calendar-add-row">
              <input
                type="time"
                aria-label="New task time"
                value={newTime}
                onChange={(event) => setNewTime(event.target.value)}
              />
              {categories.length > 0 && (
                <select
                  aria-label="New task category"
                  value={newCategoryId}
                  onChange={(event) => setNewCategoryId(event.target.value)}
                >
                  <option value="">No category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={String(category.id)}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <button type="submit" disabled={saving}>
              Add task
            </button>
          </form>
        </aside>
      </div>
    </main>
  );
}
