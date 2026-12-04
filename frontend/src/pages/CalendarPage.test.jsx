import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CalendarPage from "./CalendarPage";
import { getTasks, createTask, updateTask } from "../services/taskService";
import { getCategories } from "../services/categoryService";

vi.mock("../services/taskService", () => ({
  getTasks: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
}));

vi.mock("../services/categoryService", () => ({
  getCategories: vi.fn(),
}));

// Pin "today" so the month grid is predictable: Wed Dec 9, 2026
const FIXED_NOW = new Date(2026, 11, 9, 10, 0, 0);

const sampleTasks = [
  {
    id: 1,
    title: "Physics exam",
    completed: false,
    scheduledDate: "2026-12-09",
    scheduledTime: "09:00:00",
    categoryId: 1,
    categoryName: "School",
    categoryColor: "#7657d4",
  },
  {
    id: 2,
    title: "Gym",
    completed: false,
    scheduledDate: "2026-12-09",
    scheduledTime: "17:30:00",
    categoryId: 2,
    categoryName: "Health",
    categoryColor: "#2f9e8f",
  },
  {
    id: 3,
    title: "Holiday party",
    completed: false,
    scheduledDate: "2026-12-18",
    categoryId: null,
  },
  { id: 4, title: "Someday", completed: false, scheduledDate: null },
];

const sampleCategories = [
  { id: 1, name: "School", color: "#7657d4" },
  { id: 2, name: "Health", color: "#2f9e8f" },
];

function dayPanel() {
  return screen.getByRole("complementary", { name: "Selected day" });
}

describe("CalendarPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(FIXED_NOW);
    vi.clearAllMocks();
    getTasks.mockResolvedValue(sampleTasks);
    getCategories.mockResolvedValue(sampleCategories);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the current month with tasks on their days", async () => {
    render(<CalendarPage />);

    expect(
      screen.getByRole("heading", { name: "December 2026" }),
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("button", {
        name: "Wednesday, December 9, 2 tasks",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Friday, December 18, 1 task" }),
    ).toBeInTheDocument();

    expect(screen.getByText(/1 task has no date/)).toBeInTheDocument();
  });

  it("lists today's tasks in time order in the day panel", async () => {
    render(<CalendarPage />);

    const panel = dayPanel();
    await within(panel).findByText("Physics exam");

    const titles = within(panel)
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(titles[0]).toContain("Physics exam");
    expect(titles[0]).toContain("9:00 AM · School");
    expect(titles[1]).toContain("Gym");
  });

  it("selects another day when it is clicked", async () => {
    render(<CalendarPage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Friday, December 18, 1 task",
      }),
    );

    const panel = dayPanel();
    expect(
      within(panel).getByRole("heading", { name: "Friday, December 18" }),
    ).toBeInTheDocument();
    expect(within(panel).getByText("Holiday party")).toBeInTheDocument();
  });

  it("moves between months", async () => {
    render(<CalendarPage />);
    await screen.findByText("Physics exam", { selector: ".day-task-title" });

    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(
      screen.getByRole("heading", { name: "January 2027" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(
      screen.getByRole("heading", { name: "December 2026" }),
    ).toBeInTheDocument();
  });

  it("hides a category's tasks when its filter is turned off", async () => {
    render(<CalendarPage />);

    const panel = dayPanel();
    await within(panel).findByText("Gym");

    fireEvent.click(await screen.findByRole("button", { name: "Health" }));

    expect(within(panel).queryByText("Gym")).not.toBeInTheDocument();
    expect(within(panel).getByText("Physics exam")).toBeInTheDocument();
  });

  it("marks a task complete from the day panel", async () => {
    updateTask.mockResolvedValue({ ...sampleTasks[0], completed: true });

    render(<CalendarPage />);

    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: "Mark Physics exam complete",
      }),
    );

    await waitFor(() => {
      expect(updateTask).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ completed: true }),
      );
    });
    expect(
      await screen.findByRole("checkbox", {
        name: "Mark Physics exam incomplete",
      }),
    ).toBeChecked();
  });

  it("adds a task to the selected day", async () => {
    createTask.mockResolvedValue({
      id: 9,
      title: "Study group",
      completed: false,
      scheduledDate: "2026-12-09",
      scheduledTime: "19:00:00",
      categoryId: 1,
      categoryName: "School",
      categoryColor: "#7657d4",
    });

    render(<CalendarPage />);
    const panel = dayPanel();
    await within(panel).findByText("Physics exam");

    fireEvent.change(within(panel).getByLabelText("New task title"), {
      target: { value: "Study group" },
    });
    fireEvent.change(within(panel).getByLabelText("New task time"), {
      target: { value: "19:00" },
    });
    fireEvent.change(await within(panel).findByLabelText("New task category"), {
      target: { value: "1" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Add task" }));

    await waitFor(() => {
      expect(createTask).toHaveBeenCalledWith({
        title: "Study group",
        description: "",
        completed: false,
        scheduledDate: "2026-12-09",
        scheduledTime: "19:00",
        categoryId: 1,
      });
    });
    expect(await within(panel).findByText("Study group")).toBeInTheDocument();
  });

  it("shows an error when tasks fail to load", async () => {
    getTasks.mockRejectedValue(new Error("down"));

    render(<CalendarPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load tasks.",
    );
  });
});
