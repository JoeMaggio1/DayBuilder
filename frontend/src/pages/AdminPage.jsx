import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  getAdminStats,
  getAdminUsers,
  updateUserStatus,
  updateUserRole,
} from "../services/adminService";
import "./AdminPage.css";

export default function AdminPage() {
  const { role, token, user: currentUser } = useAuth();

  if (role !== "ADMIN") {
    return (
      <main>
        <h1>Admin</h1>
        <p role="alert">
          You need an admin account to view this page.
        </p>
        <Link to="/">Back to Tasks</Link>
      </main>
    );
  }

  return (
    <AdminDashboard
      key={token}
      token={token}
      currentUser={currentUser}
    />
  );
}

function AdminDashboard({ token, currentUser }) {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  // Load platform statistics and registered users.
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getAdminStats(token),
      getAdminUsers(token),
    ])
      .then(([statsData, usersData]) => {
        if (!cancelled) {
          setStats(statsData);
          setUsers(usersData);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setStats(null);
          setUsers([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, refreshCount]);

  function refreshDashboard() {
    setLoading(true);
    setError("");
    setRefreshCount((count) => count + 1);
  }

  // Search and filter accounts.
  const filteredUsers = users.filter((account) => {
    const matchesSearch = account.email
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesRole =
      roleFilter === "ALL" || account.role === roleFilter;

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && account.active) ||
      (statusFilter === "INACTIVE" && !account.active);

    return matchesSearch && matchesRole && matchesStatus;
  });

  function isOwnAccount(account) {
    return (
      currentUser &&
      (
        String(account.id) === String(currentUser.id) ||
        account.email === currentUser.email
      )
    );
  }

  function isProtected(account) {
    return (
      !currentUser ||
      isOwnAccount(account) ||
      (
        account.role === "ADMIN" &&
        account.active &&
        stats?.activeAdmins <= 1
      )
    );
  }

  async function handleStatusChange(account) {
    if (busy || loading || isProtected(account)) return;

    const nextStatus = !account.active;
    const action = nextStatus ? "activate" : "deactivate";

    if (!window.confirm(
      `Are you sure you want to ${action} ${account.email}?`
    )) {
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await updateUserStatus(account.id, nextStatus, token);

      setSuccess(
        `${account.email} was successfully ${
          nextStatus ? "activated" : "deactivated"
        }.`
      );

      refreshDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleChange(account) {
    if (busy || loading || isProtected(account)) return;

    const nextRole =
      account.role === "ADMIN" ? "USER" : "ADMIN";

    if (!window.confirm(
      `Change ${account.email}'s role to ${nextRole}?`
    )) {
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await updateUserRole(account.id, nextRole, token);

      setSuccess(
        `${account.email}'s role was changed to ${nextRole}.`
      );

      refreshDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const statCards = stats
    ? [
        ["Total users", stats.totalUsers],
        ["Active users", stats.activeUsers],
        ["Inactive users", stats.inactiveUsers],
        ["Active administrators", stats.activeAdmins],
        ["Total tasks", stats.totalTasks],
        ["Completed tasks", stats.completedTasks],
        ["Pending tasks", stats.pendingTasks],
        ["Completion rate", `${stats.completionRate}%`],
      ]
    : [];

  return (
    <main className="dashboard admin-dashboard">
      <section className="dashboard-hero">
        <p className="eyebrow">ADMINISTRATION</p>
        <h1>
          Admin Dashboard<span className="purple-dot">.</span>
        </h1>
        <p className="hero-subtitle">
          Manage users and monitor DayBuilder activity.
        </p>
      </section>

      {error && <p role="alert">{error}</p>}

      {success && (
        <p className="admin-success-message" role="status">
          {success}
        </p>
      )}

      {loading && (
        <p className="admin-muted" role="status">
          Loading admin dashboard...
        </p>
      )}

      <section className="dashboard-section">
        <div className="section-heading-row">
          <h2 className="section-heading">
            Platform Overview
          </h2>
          <button
            onClick={refreshDashboard}
            disabled={loading || busy}
          >
            Refresh
          </button>
        </div>

        {stats && (
          <>
            <div className="admin-stats-grid">
              {statCards.map(([label, value]) => (
                <div className="admin-stat-card" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <div className="surface">
              <div className="section-heading-row">
                <h3>Task Completion</h3>
                <strong>{stats.completionRate}%</strong>
              </div>

              <p className="admin-muted">
                {stats.completedTasks} of {stats.totalTasks} tasks
                completed across DayBuilder.
              </p>

              <div
                className="admin-completion-track"
                role="progressbar"
                aria-label="Platform task completion"
                aria-valuenow={stats.completionRate}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="admin-completion-fill"
                  style={{ width: `${stats.completionRate}%` }}
                />
              </div>
            </div>
          </>
        )}
      </section>

      <section className="dashboard-section">
        <div className="section-heading-row">
          <h2 className="section-heading">User Management</h2>
          <span className="task-count">
            {filteredUsers.length} of {users.length} users
          </span>
        </div>

        <div className="surface">
          <p className="admin-muted">
            Search accounts, manage access, and update user roles.
          </p>

          {!currentUser && (
            <p className="admin-muted">
              Account controls are unavailable until your
              profile is loaded.
            </p>
          )}

          <div className="admin-toolbar">
            <input
              type="search"
              aria-label="Search users"
              placeholder="Search by email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="ALL">All roles</option>
              <option value="ADMIN">Administrators</option>
              <option value="USER">Regular users</option>
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((account) => (
                  <tr key={account.id}>
                    <td className="admin-email">
                      {account.email}
                      {isOwnAccount(account) && (
                        <p className="admin-muted">
                          Your account
                        </p>
                      )}
                    </td>

                    <td>
                      <span className="admin-badge admin-badge-role">
                        {account.role}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`admin-badge ${
                          account.active
                            ? "admin-badge-active"
                            : "admin-badge-inactive"
                        }`}
                      >
                        {account.active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      {isOwnAccount(account) ? (
                        <span className="admin-muted">
                          Protected
                        </span>
                      ) : (
                        <div className="admin-user-actions">
                          <button
                            className={
                              account.active
                                ? "admin-danger-button"
                                : ""
                            }
                            disabled={
                              busy || loading ||
                              isProtected(account)
                            }
                            onClick={() =>
                              handleStatusChange(account)
                            }
                          >
                            {account.active
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                          <button
                            disabled={
                              busy || loading ||
                              isProtected(account)
                            }
                            onClick={() =>
                              handleRoleChange(account)
                            }
                          >
                            {account.role === "ADMIN"
                              ? "Make user"
                              : "Make admin"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!loading && !error &&
              filteredUsers.length === 0 && (
                <p className="admin-muted">
                  No users match your search.
                </p>
              )}
          </div>
        </div>
      </section>

      <section className="dashboard-section">
        <h2 className="section-heading">Additional Tools</h2>

        <div className="surface">
          <h3>Clear Completed Tasks</h3>
          <p className="hero-subtitle">
            Use the Clear completed tasks button on your
            Tasks page to remove your own completed tasks.
          </p>
          <p style={{ marginTop: "16px" }}>
            <Link to="/">Go to Tasks</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
