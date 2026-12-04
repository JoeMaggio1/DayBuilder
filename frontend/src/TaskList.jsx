import { useState } from "react";

function formatDate(date) {
  if (!date) return "";

  const [year, month, day] = date.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );
}

function formatTime(time) {
  if (!time) return "";

  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";

  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

function TaskList({ tasks, onEdit, onDelete, categories = [] }) {
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");

  function startEditing(task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description || "");
    setEditDate(task.scheduledDate || "");
    setEditTime(task.scheduledTime?.slice(0, 5) || "");
    setEditCategoryId(task.categoryId != null ? String(task.categoryId) : "");
  }

  function cancelEditing() {
    setEditingId(null);
    setEditTitle("");
    setEditDescription("");
    setEditDate("");
    setEditTime("");
    setEditCategoryId("");
  }

  async function saveEdit(task) {
    const updatedTask = {
      ...task,
      title: editTitle,
      description: editDescription,
    };

    if (editDate || task.scheduledDate != null) {
      updatedTask.scheduledDate = editDate || null;
    }

    if (editTime || task.scheduledTime != null) {
      updatedTask.scheduledTime = editTime || null;
    }

    if (categories.length > 0) {
      updatedTask.categoryId = editCategoryId ? Number(editCategoryId) : null;
    }

    const success = await onEdit(task.id, updatedTask);

    if (success !== false) {
      cancelEditing();
    }
  }

  function getCategoryName(task) {
    if (task.categoryName) {
      return task.categoryName;
    }

    if (typeof task.category === "string") {
      return task.category;
    }

    if (task.category && typeof task.category === "object") {
      return task.category.name || "";
    }

    return "";
  }

  return (
    <section>
      <h2>Tasks</h2>

      {tasks.length === 0 && <p>No tasks yet.</p>}

      {tasks.map((task) => (
        <div className="task-card" key={task.id}>
          {editingId === task.id ? (
            <div className="task-edit-fields">
              <label>
                Title
                <input
                  type="text"
                  value={editTitle}
                  onChange={(event) => setEditTitle(event.target.value)}
                />
              </label>

              <label>
                Description
                <input
                  type="text"
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
                />
              </label>

              <label>
                Scheduled date
                <input
                  type="date"
                  value={editDate}
                  onChange={(event) => setEditDate(event.target.value)}
                />
              </label>

              <label>
                Scheduled time
                <input
                  type="time"
                  value={editTime}
                  onChange={(event) => setEditTime(event.target.value)}
                />
              </label>

              {categories.length > 0 && (
                <label>
                  Category
                  <select
                    value={editCategoryId}
                    onChange={(event) => setEditCategoryId(event.target.value)}
                  >
                    <option value="">No category</option>
                    {categories.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div>
                <button onClick={() => saveEdit(task)}>Save</button>
                <button onClick={cancelEditing}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <h3
  style={{
    textDecoration: task.completed
      ? "line-through"
      : "none"
  }}
>
  {task.title}
</h3>

              {(task.scheduledDate || task.scheduledTime) && (
                <div className="task-schedule">
                  {task.scheduledDate && (
                    <span className="task-date-badge">
                      {formatDate(task.scheduledDate)}
                    </span>
                  )}

                  {task.scheduledTime && (
                    <span className="task-time-badge">
                      {formatTime(task.scheduledTime)}
                    </span>
                  )}
                </div>
              )}

              {getCategoryName(task) && (
                <p className="task-category">
                  <span
                    className="category-dot"
                    style={{ background: task.categoryColor || "var(--purple)" }}
                    aria-hidden="true"
                  />
                  Category: {getCategoryName(task)}
                </p>
              )}

<button
  onClick={() =>
    onEdit(task.id, {
      ...task,
      completed: !task.completed
    })
  }
>
  {task.completed ? "Mark Incomplete" : "Mark Complete"}
</button>

<button onClick={() => startEditing(task)}>Edit</button>
<button onClick={() => onDelete(task.id)}>Delete</button>
            </>
          )}
        </div>
      ))}
    </section>
  );
}

export default TaskList;
