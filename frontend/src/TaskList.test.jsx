import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import TaskList from "./TaskList";

describe("TaskList", () => {
  it("marks a task as completed", () => {
    const task = {
      id: 1,
      title: "Study",
      description: "Review notes",
      completed: false,
    };
  
    const onEdit = vi.fn();
  
    render(
      <TaskList
        tasks={[task]}
        onEdit={onEdit}
      />
    );
  
    fireEvent.click(
      screen.getByRole("button", {
        name: "Mark Complete"
      })
    );
  
    expect(onEdit).toHaveBeenCalledWith(1, {
      ...task,
      completed: true,
    });
  });
});