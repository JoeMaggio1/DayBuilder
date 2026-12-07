const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

async function adminRequest(path, token, options = {}) {
  const response = await fetch(`${API_BASE_URL}/admin${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  if (response.status === 403) {
    throw new Error("Administrator access is required.");
  }

  if (response.status === 409) {
    throw new Error("The last active administrator cannot be removed.");
  }

  if (!response.ok) {
    throw new Error("Unable to complete the admin request.");
  }

  return response.json();
}

export function getAdminStats(token) {
  return adminRequest("/stats", token);
}

export function getAdminUsers(token) {
  return adminRequest("/users", token);
}

export function updateUserStatus(id, active, token) {
  return adminRequest(`/users/${id}/status`, token, {
    method: "PATCH",
    body: JSON.stringify({ active }),
  });
}

export function updateUserRole(id, role, token) {
  return adminRequest(`/users/${id}/role`, token, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}
