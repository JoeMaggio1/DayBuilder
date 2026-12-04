import PlanningAssistant from "../components/PlanningAssistant";
import { useEffect, useState } from "react";
import TaskList from "../TaskList";
import TaskForm from "../TaskForm";
import {
  getTasks,
  deleteTask,
  updateTask,
  clearCompletedTasks,
} from "../services/taskService";
import { getCategories } from "../services/categoryService";

// DAYB-95: isAdmin comes from App, which reads the signed-in user's role
function TasksPage({ isAdmin = false }) {
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categoryError, setCategoryError] = useState(null);

  // Load tasks when the page opens
  useEffect(() => {
    getTasks()
      .then((data) => setTasks(data))
      .catch(() => setError("Could not load tasks. Is the backend running?"))
      .finally(() => setLoading(false));
  }, []);

  // Load categories when the page opens
  useEffect(() => {
    getCategories()
      .then((data) => setCategories(data))
      .catch(() => setCategoryError("Could not load categories."));
  }, []);

  // Add a newly created task to the list
  const handleTaskAdded = (newTask) => {
    setTasks((currentTasks) => [...currentTasks, newTask]);
  };

  // Update an existing task
  async function handleEdit(id, updatedTask) {
    try {
      setError(null);

      const savedTask = await updateTask(id, updatedTask);

      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === id ? savedTask : task
        )
      );

      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  // Delete a task
  async function handleDelete(id) {
    try {
      setError(null);

      await deleteTask(id);

      setTasks((currentTasks) => currentTasks.filter((task) => task.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  // DAYB-95: Admin-only action. The backend still checks the role,
  // so a 403 is handled in case someone gets the button to show anyway.
  async function handleClearCompleted() {
    try {
      setError(null);

      await clearCompletedTasks();

      setTasks((currentTasks) =>
        currentTasks.filter((task) => !task.completed),
      );
    } catch (err) {
      if (err.status === 403) {
        setError("Only admins can clear completed tasks.");
      } else {
        setError("Could not clear completed tasks. Please try again.");
      }
    }
  }

  const sortedTasks = [...tasks].sort((a, b) => {
    const dateA = a.scheduledDate || "9999-12-31";
    const dateB = b.scheduledDate || "9999-12-31";

    const dateComparison = dateA.localeCompare(dateB);

    if (dateComparison !== 0) return dateComparison;

    const timeA = a.scheduledTime || "99:99:99";
    const timeB = b.scheduledTime || "99:99:99";

    return timeA.localeCompare(timeB);
  });

  const completedCount = tasks.filter((task) => task.completed).length;

  return (
    <main className="dashboard">
      <section className="dashboard-hero">
        <p className="eyebrow">YOUR PERSONAL PLANNER</p>
        <h1>Make today count<span className="purple-dot">.</span></h1>
        <p className="hero-subtitle">Stay organized, focused, and on top of what matters.</p>
      </section>

      <section className="stats-card" aria-label="Task overview">
        <div className="stat"><strong>{tasks.length}</strong><span>Total tasks</span></div>
        <div className="stat"><strong>{completedCount}</strong><span>Completed</span></div>
        <div className="stat"><strong>{tasks.length - completedCount}</strong><span>Remaining</span></div>
      </section>

      <section className="dashboard-section">
        <p className="eyebrow">LET'S GET ORGANIZED</p>
        <h2 className="section-heading">Create a task</h2>
        <div className="surface task-form-surface">
          <TaskForm onTaskAdded={handleTaskAdded} categories={categories} />
        </div>
      </section>

      <section className="dashboard-section">
        <p className="eyebrow">YOUR DAILY OVERVIEW</p>
        <div className="section-heading-row">
          <h2 className="section-heading">My tasks</h2>
          <span className="task-count">{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
        </div>
        {isAdmin && (
          <button type="button" className="admin-action" onClick={handleClearCompleted}>
            Clear completed tasks
          </button>
        )}
        {loading && <p>Loading tasks...</p>}
        {error && <p role="alert">{error}</p>}
        {categoryError && <p>{categoryError}</p>}
        {!loading && (
          <div className="surface task-list-surface">
            <TaskList
              tasks={sortedTasks}
              categories={categories}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </div>
        )}
      </section>
    {!loading && <PlanningAssistant onTaskAdded={handleTaskAdded} />}
    </main>
  );
}

export default TasksPage;
