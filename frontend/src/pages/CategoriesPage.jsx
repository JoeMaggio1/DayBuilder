import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/categoryService";
import { getTasks } from "../services/taskService";
import "./CategoriesPage.css";

// Same palette the backend hands out by default
const CATEGORY_COLORS = [
  "#7657d4",
  "#e0598b",
  "#2f9e8f",
  "#e8913a",
  "#3d7be0",
  "#9b59b6",
  "#5fa83a",
  "#d64545",
];

function ColorPicker({ value, onChange, label }) {
  return (
    <div className="color-picker" role="radiogroup" aria-label={label}>
      {CATEGORY_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={`Color ${color}`}
          className={`color-swatch${value === color ? " selected" : ""}`}
          style={{ background: color }}
          onClick={() => onChange(color)}
        />
      ))}
    </div>
  );
}

function formatShortDate(date) {
  if (!date) return "";
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(CATEGORY_COLORS[0]);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [editingColor, setEditingColor] = useState(CATEGORY_COLORS[0]);
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadCategories() {
    try {
      setError("");
      const data = await getCategories();
      setCategories(data);
      // Suggest the next unused color for the add form
      const used = new Set(data.map((item) => item.color));
      const next = CATEGORY_COLORS.find((color) => !used.has(color));
      setNewColor(next || CATEGORY_COLORS[data.length % CATEGORY_COLORS.length]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadTasks() {
    try {
      const data = await getTasks();
      setTasks(Array.isArray(data) ? data : []);
    } catch {
      // Task previews are optional; the page still works without them
      setTasks([]);
    }
  }

  useEffect(() => {
    loadCategories();
    loadTasks();
  }, []);

  async function handleAdd(event) {
    event.preventDefault();
    if (!newName.trim() || saving) return;

    setSaving(true);
    setError("");

    try {
      await createCategory({ name: newName.trim(), color: newColor });
      setNewName("");
      await loadCategories();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEditing(category) {
    setEditingId(category.id);
    setEditingName(category.name);
    setEditingColor(category.color || CATEGORY_COLORS[0]);
  }

  async function handleRename(id) {
    if (!editingName.trim() || saving) return;

    setSaving(true);
    setError("");

    try {
      await updateCategory(id, {
        name: editingName.trim(),
        color: editingColor,
      });
      setEditingId(null);
      await Promise.all([loadCategories(), loadTasks()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category) {
    const count = category.taskCount || 0;
    const message =
      count > 0
        ? `Delete "${category.name}"? Its ${count} ${
            count === 1 ? "task" : "tasks"
          } will be kept without a category.`
        : "Delete this category?";

    if (!window.confirm(message)) return;

    setSaving(true);
    setError("");

    try {
      await deleteCategory(category.id);
      if (openId === category.id) setOpenId(null);
      await Promise.all([loadCategories(), loadTasks()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const uncategorizedCount = tasks.filter(
    (task) => task.categoryId == null,
  ).length;

  return (
    <main className="dashboard categories-page">
      <section className="dashboard-hero">
        <p className="eyebrow">ORGANIZE YOUR WORK</p>
        <h1>
          Categories<span className="purple-dot">.</span>
        </h1>
        <p className="hero-subtitle">
          Group tasks by area of your life and see how each one is going.
        </p>
      </section>

      <section className="surface category-add">
        <form onSubmit={handleAdd}>
          <div className="category-add-row">
            <input
              type="text"
              placeholder="New category name"
              aria-label="New category name"
              value={newName}
              maxLength={100}
              onChange={(event) => setNewName(event.target.value)}
              required
            />
            <button type="submit" disabled={saving}>
              Add Category
            </button>
          </div>
          <ColorPicker
            value={newColor}
            onChange={setNewColor}
            label="New category color"
          />
        </form>
      </section>

      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      {loading ? (
        <p>Loading categories...</p>
      ) : categories.length === 0 ? (
        <p className="category-empty">No categories yet. Add one above!</p>
      ) : (
        <ul className="category-grid">
          {categories.map((category) => {
            const total = category.taskCount || 0;
            const done = category.completedCount || 0;
            const percent = total === 0 ? 0 : Math.round((done / total) * 100);
            const color = category.color || CATEGORY_COLORS[0];
            const isOpen = openId === category.id;
            const categoryTasks = tasks
              .filter((task) => task.categoryId === category.id)
              .sort((a, b) =>
                (a.scheduledDate || "9999").localeCompare(
                  b.scheduledDate || "9999",
                ),
              );

            return (
              <li
                key={category.id}
                className="category-card"
                style={{ "--category-color": color }}
              >
                {editingId === category.id ? (
                  <div className="category-edit">
                    <input
                      aria-label="Rename category"
                      value={editingName}
                      maxLength={100}
                      onChange={(event) => setEditingName(event.target.value)}
                    />
                    <ColorPicker
                      value={editingColor}
                      onChange={setEditingColor}
                      label="Category color"
                    />
                    <div className="category-actions">
                      <button
                        type="button"
                        className="primary"
                        disabled={saving}
                        onClick={() => handleRename(category.id)}
                      >
                        Save
                      </button>
                      <button type="button" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="category-card-header">
                      <span className="category-dot" aria-hidden="true" />
                      <h2>{category.name}</h2>
                    </div>

                    <p className="category-stats">
                      {total === 0
                        ? "No tasks yet"
                        : `${done} of ${total} done`}
                    </p>

                    <div
                      className="category-progress"
                      role="progressbar"
                      aria-label={`${category.name} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={percent}
                    >
                      <span style={{ width: `${percent}%` }} />
                    </div>

                    <div className="category-actions">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        disabled={total === 0}
                        onClick={() => setOpenId(isOpen ? null : category.id)}
                      >
                        {isOpen ? "Hide tasks" : "View tasks"}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => startEditing(category)}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        className="danger"
                        disabled={saving}
                        onClick={() => handleDelete(category)}
                      >
                        Delete
                      </button>
                    </div>

                    {isOpen && (
                      <ul className="category-task-list">
                        {categoryTasks.map((task) => (
                          <li
                            key={task.id}
                            className={task.completed ? "done" : ""}
                          >
                            <span className="category-task-check" aria-hidden="true">
                              {task.completed ? "✓" : "○"}
                            </span>
                            <span className="category-task-title">
                              {task.title}
                            </span>
                            {task.scheduledDate && (
                              <span className="category-task-date">
                                {formatShortDate(task.scheduledDate)}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!loading && uncategorizedCount > 0 && (
        <p className="category-footnote">
          {uncategorizedCount} {uncategorizedCount === 1 ? "task has" : "tasks have"}{" "}
          no category. Edit a task on the <Link to="/">Tasks page</Link> to
          assign one.
        </p>
      )}
    </main>
  );
}
