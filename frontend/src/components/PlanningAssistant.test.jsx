import {
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import PlanningAssistant from "./PlanningAssistant";
import { parsePlanningMessage } from "../services/chatService";
import { createTask } from "../services/taskService";

vi.mock("../services/chatService", () => ({
  parsePlanningMessage: vi.fn(),
}));

vi.mock("../services/taskService", () => ({
  createTask: vi.fn(),
}));

const suggestions = {
  message: "Review your suggested tasks.",
  tasks: [
    {
      title: "Go to gym",
      description: "",
      scheduledDate: "2026-11-27",
      scheduledTime: "10:00:00",
    },
    {
      title: "Do laundry",
      description: "",
      scheduledDate: "2026-11-27",
      scheduledTime: "14:00:00",
    },
  ],
};

function openAssistant(onTaskAdded = vi.fn()) {
  render(
    <PlanningAssistant onTaskAdded={onTaskAdded} />
  );

  fireEvent.click(
    screen.getByRole("button", {
      name: "Open planning assistant",
    })
  );

  return onTaskAdded;
}

async function generateSuggestions() {
  fireEvent.change(
    screen.getByLabelText("Describe your day"),
    {
      target: {
        value: "Gym at 10am and laundry at 2pm today",
      },
    }
  );

  fireEvent.click(
    screen.getByRole("button", {
      name: "Send planning message",
    })
  );

  await screen.findByDisplayValue("Go to gym");
}

describe("PlanningAssistant", () => {
  beforeEach(() => {
    parsePlanningMessage.mockReset();
    createTask.mockReset();

    parsePlanningMessage.mockResolvedValue(suggestions);
  });

  it("opens and closes the assistant", () => {
    openAssistant();

    expect(
      screen.getByRole("heading", {
        name: "DayBuilder Assistant",
      })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Close planning assistant",
      })
    );

    expect(
      screen.queryByRole("heading", {
        name: "DayBuilder Assistant",
      })
    ).not.toBeInTheDocument();
  });

  it("disables sending an empty message", () => {
    openAssistant();

    expect(
      screen.getByRole("button", {
        name: "Send planning message",
      })
    ).toBeDisabled();

    expect(parsePlanningMessage).not.toHaveBeenCalled();
  });

  it("generates suggestions without automatically saving tasks", async () => {
    openAssistant();
    await generateSuggestions();

    expect(parsePlanningMessage).toHaveBeenCalledWith(
      "Gym at 10am and laundry at 2pm today"
    );

    expect(
      screen.getByDisplayValue("Do laundry")
    ).toBeInTheDocument();

    expect(createTask).not.toHaveBeenCalled();
  });

  it("saves selected tasks after confirmation", async () => {
    const onTaskAdded = openAssistant();

    createTask
      .mockResolvedValueOnce({ id: 1, title: "Go to gym" })
      .mockResolvedValueOnce({ id: 2, title: "Do laundry" });

    await generateSuggestions();

    fireEvent.click(
      screen.getByRole("button", {
        name: /add 2 tasks to my day/i,
      })
    );

    expect(
      await screen.findByText("2 tasks added to your day!")
    ).toBeInTheDocument();

    expect(createTask).toHaveBeenCalledTimes(2);
    expect(onTaskAdded).toHaveBeenCalledTimes(2);

    expect(createTask).toHaveBeenCalledWith({
      title: "Go to gym",
      description: "",
      scheduledDate: "2026-11-27",
      scheduledTime: "10:00",
      completed: false,
    });
  });

  it("allows editing and deselecting suggestions", async () => {
    openAssistant();

    createTask.mockResolvedValue({
      id: 1,
      title: "Gym workout",
    });

    await generateSuggestions();

    fireEvent.change(
      screen.getByDisplayValue("Go to gym"),
      {
        target: { value: "Gym workout" },
      }
    );

    fireEvent.click(
      screen.getAllByRole("checkbox")[1]
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /add 1 task to my day/i,
      })
    );

    await waitFor(() => {
      expect(createTask).toHaveBeenCalledTimes(1);
    });

    expect(createTask).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Gym workout",
      })
    );

    await screen.findByText("1 task added to your day!");
  });

  it("discards suggestions without saving them", async () => {
    openAssistant();
    await generateSuggestions();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Discard suggestions",
      })
    );

    expect(
      screen.queryByDisplayValue("Go to gym")
    ).not.toBeInTheDocument();

    expect(createTask).not.toHaveBeenCalled();
  });

  it("shows an error when the assistant is unavailable", async () => {
    parsePlanningMessage.mockRejectedValue(
      new Error("The planning assistant is unavailable.")
    );

    openAssistant();

    fireEvent.change(
      screen.getByLabelText("Describe your day"),
      {
        target: { value: "Go to gym" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Send planning message",
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "The planning assistant is unavailable."
    );

    expect(createTask).not.toHaveBeenCalled();
  });

  it("keeps unsaved suggestions after a partial saving failure", async () => {
    const onTaskAdded = openAssistant();

    createTask
      .mockResolvedValueOnce({
        id: 1,
        title: "Go to gym",
      })
      .mockRejectedValueOnce(
        new Error("Network error")
      );

    await generateSuggestions();

    fireEvent.click(
      screen.getByRole("button", {
        name: /add 2 tasks to my day/i,
      })
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "1 tasks saved before an error occurred"
    );

    expect(
      screen.queryByDisplayValue("Go to gym")
    ).not.toBeInTheDocument();

    expect(
      screen.getByDisplayValue("Do laundry")
    ).toBeInTheDocument();

    expect(onTaskAdded).toHaveBeenCalledTimes(1);
  });
});
