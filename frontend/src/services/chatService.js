const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

export async function parsePlanningMessage(message) {
  const token = localStorage.getItem("authToken");

  const now = new Date();

  const currentDate = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  const response = await fetch(`${API_BASE_URL}/chat/parse`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      message,
      currentDate
    })
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Please sign in again.");
    }

    throw new Error(
      "The planning assistant is unavailable. Please try again."
    );
  }

  return response.json();
}
