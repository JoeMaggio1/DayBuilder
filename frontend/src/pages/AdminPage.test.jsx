import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import AdminPage from "./AdminPage";
import { useAuth } from "../context/AuthContext";
import {
  getAdminStats,
  getAdminUsers,
  updateUserStatus,
  updateUserRole,
} from "../services/adminService";

vi.mock("../context/AuthContext", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../services/adminService", () => ({
  getAdminStats: vi.fn(),
  getAdminUsers: vi.fn(),
  updateUserStatus: vi.fn(),
  updateUserRole: vi.fn(),
}));

const sampleStats = {
  totalUsers: 3,
  activeUsers: 2,
  inactiveUsers: 1,
  activeAdmins: 1,
  totalTasks: 10,
  completedTasks: 6,
  pendingTasks: 4,
  completionRate: 60,
};

const sampleUsers = [
  {
    id: 1,
    email: "admin@example.com",
    role: "ADMIN",
    active: true,
  },
  {
    id: 2,
    email: "alex@example.com",
    role: "USER",
    active: true,
  },
  {
    id: 3,
    email: "sam@example.com",
    role: "USER",
    active: false,
  },
];

function renderAdmin() {
  return render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>
  );
}

async function getUserRow(email) {
  const cell = await screen.findByText(email);
  return within(cell.closest("tr"));
}

describe("AdminPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    useAuth.mockReturnValue({
      role: "ADMIN",
      token: "admin-token",
      user: {
        id: 1,
        email: "admin@example.com",
      },
    });

    getAdminStats.mockResolvedValue(sampleStats);
    getAdminUsers.mockResolvedValue(sampleUsers);
    updateUserStatus.mockResolvedValue({});
    updateUserRole.mockResolvedValue({});

    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prevents regular users from accessing the dashboard", () => {
    useAuth.mockReturnValue({
      role: "USER",
      token: "user-token",
    });

    renderAdmin();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "You need an admin account"
    );

    expect(getAdminStats).not.toHaveBeenCalled();
    expect(getAdminUsers).not.toHaveBeenCalled();
  });

  it("displays platform statistics", async () => {
    renderAdmin();

    expect(
      await screen.findByText("Total users")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Completed tasks")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("progressbar")
    ).toHaveAttribute("aria-valuenow", "60");

    expect(getAdminStats).toHaveBeenCalledWith("admin-token");
  });

  it("displays registered users", async () => {
    renderAdmin();

    for (const user of sampleUsers) {
      expect(
        await screen.findByText(user.email)
      ).toBeInTheDocument();
    }
  });

  it("searches users by email", async () => {
    renderAdmin();

    await screen.findByText("alex@example.com");

    fireEvent.change(
      screen.getByRole("searchbox"),
      { target: { value: "alex" } }
    );

    expect(
      screen.getByText("alex@example.com")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("sam@example.com")
    ).not.toBeInTheDocument();
  });

  it("filters users by role", async () => {
    renderAdmin();

    await screen.findByText("alex@example.com");

    fireEvent.change(
      screen.getByLabelText("Filter by role"),
      { target: { value: "ADMIN" } }
    );

    expect(
      screen.getByText("admin@example.com")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("alex@example.com")
    ).not.toBeInTheDocument();
  });

  it("filters inactive accounts", async () => {
    renderAdmin();

    await screen.findByText("sam@example.com");

    fireEvent.change(
      screen.getByLabelText("Filter by status"),
      { target: { value: "INACTIVE" } }
    );

    expect(
      screen.getByText("sam@example.com")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("alex@example.com")
    ).not.toBeInTheDocument();
  });

  it("protects the administrator's own account", async () => {
    renderAdmin();

    const row = await getUserRow("admin@example.com");

    expect(row.getByText("Protected")).toBeInTheDocument();
    expect(row.queryByRole("button")).not.toBeInTheDocument();
  });

  it("deactivates another user", async () => {
    renderAdmin();

    const row = await getUserRow("alex@example.com");

    fireEvent.click(
      row.getByRole("button", { name: "Deactivate" })
    );

    await waitFor(() => {
      expect(updateUserStatus).toHaveBeenCalledWith(
        2, false, "admin-token"
      );
    });

    expect(
      await screen.findByText(
        "alex@example.com was successfully deactivated."
      )
    ).toBeInTheDocument();
  });

  it("reactivates an inactive user", async () => {
    renderAdmin();

    const row = await getUserRow("sam@example.com");

    fireEvent.click(
      row.getByRole("button", { name: "Activate" })
    );

    await waitFor(() => {
      expect(updateUserStatus).toHaveBeenCalledWith(
        3, true, "admin-token"
      );
    });
  });

  it("promotes a user to administrator", async () => {
    renderAdmin();

    const row = await getUserRow("alex@example.com");

    fireEvent.click(
      row.getByRole("button", { name: "Make admin" })
    );

    await waitFor(() => {
      expect(updateUserRole).toHaveBeenCalledWith(
        2, "ADMIN", "admin-token"
      );
    });
  });

  it("cancels an action when confirmation is declined", async () => {
    window.confirm.mockReturnValue(false);

    renderAdmin();

    const row = await getUserRow("alex@example.com");

    fireEvent.click(
      row.getByRole("button", { name: "Deactivate" })
    );

    expect(updateUserStatus).not.toHaveBeenCalled();
  });

  it("displays errors when loading fails", async () => {
    getAdminStats.mockRejectedValue(
      new Error("Unable to load statistics.")
    );

    renderAdmin();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Unable to load statistics.");
  });

  it("refreshes platform statistics and users", async () => {
    renderAdmin();

    await screen.findByText("alex@example.com");

    fireEvent.click(
      screen.getByRole("button", { name: "Refresh" })
    );

    await waitFor(() => {
      expect(getAdminStats).toHaveBeenCalledTimes(2);
      expect(getAdminUsers).toHaveBeenCalledTimes(2);
    });
  });
});
