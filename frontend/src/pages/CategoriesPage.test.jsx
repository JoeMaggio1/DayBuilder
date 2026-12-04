import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import CategoriesPage from "./CategoriesPage";
import { getTasks } from "../services/taskService";

import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/categoryService";

vi.mock("../services/taskService", () => ({
  getTasks: vi.fn(),
}));

vi.mock("../services/categoryService", () => ({
  getCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

const sampleCategories = [
  { id: 1, name: "School", color: "#7657d4", taskCount: 0, completedCount: 0 },
  { id: 2, name: "Work", color: "#e0598b", taskCount: 0, completedCount: 0 },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <CategoriesPage />
    </MemoryRouter>,
  );
}

describe("CategoriesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCategories.mockResolvedValue(sampleCategories);
    createCategory.mockResolvedValue({ id: 3, name: "Personal" });
    updateCategory.mockResolvedValue({ id: 1, name: "University" });
    deleteCategory.mockResolvedValue(undefined);
    getTasks.mockResolvedValue([]);
  });

  it("loads and displays categories", async () => {
    renderPage();

    expect(await screen.findByText("School")).toBeInTheDocument();
    expect(screen.getByText("Work")).toBeInTheDocument();
    expect(getCategories).toHaveBeenCalled();
  });

  it("displays an empty message when no categories exist", async () => {
    getCategories.mockResolvedValue([]);

    renderPage();

    expect(
      await screen.findByText("No categories yet. Add one above!"),
    ).toBeInTheDocument();
  });

  it("adds a new category", async () => {
    getCategories
      .mockResolvedValueOnce(sampleCategories)
      .mockResolvedValueOnce([
        ...sampleCategories,
        { id: 3, name: "Personal" },
      ]);

    renderPage();

    await screen.findByText("School");

    fireEvent.change(screen.getByLabelText("New category name"), {
      target: { value: "Personal" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add Category" }));

    await waitFor(() => {
      // First unused palette color is suggested by default
      expect(createCategory).toHaveBeenCalledWith({
        name: "Personal",
        color: "#2f9e8f",
      });
    });

    expect(await screen.findByText("Personal")).toBeInTheDocument();
    expect(screen.getByLabelText("New category name")).toHaveValue("");
  });

  it("renames an existing category", async () => {
    getCategories
      .mockResolvedValueOnce(sampleCategories)
      .mockResolvedValueOnce([
        { id: 1, name: "University" },
        { id: 2, name: "Work" },
      ]);

    renderPage();

    await screen.findByText("School");

    fireEvent.click(screen.getAllByRole("button", { name: "Rename" })[0]);

    fireEvent.change(screen.getByLabelText("Rename category"), {
      target: { value: "University" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(updateCategory).toHaveBeenCalledWith(1, {
        name: "University",
        color: "#7657d4",
      });
    });

    expect(await screen.findByText("University")).toBeInTheDocument();
  });

  it("deletes a category after confirmation", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

    getCategories
      .mockResolvedValueOnce(sampleCategories)
      .mockResolvedValueOnce([{ id: 2, name: "Work" }]);

    renderPage();

    await screen.findByText("School");

    fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]);

    await waitFor(() => {
      expect(deleteCategory).toHaveBeenCalledWith(1);
    });

    await waitFor(() => {
      expect(screen.queryByText("School")).not.toBeInTheDocument();
    });

    expect(confirmSpy).toHaveBeenCalledWith("Delete this category?");

    confirmSpy.mockRestore();
  });

  it("does not delete when confirmation is canceled", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);

    renderPage();

    await screen.findByText("School");

    fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]);

    expect(deleteCategory).not.toHaveBeenCalled();
    expect(screen.getByText("School")).toBeInTheDocument();

    confirmSpy.mockRestore();
  });

  it("displays an error when loading categories fails", async () => {
    getCategories.mockRejectedValue(new Error("Could not load categories"));

    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load categories",
    );
  });

  it("displays an error when adding a category fails", async () => {
    createCategory.mockRejectedValue(new Error("Could not create category"));

    renderPage();

    await screen.findByText("School");

    fireEvent.change(screen.getByLabelText("New category name"), {
      target: { value: "Personal" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add Category" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not create category",
    );
  });
  it("shows progress and lists a category's tasks", async () => {
    getCategories.mockResolvedValue([
      { id: 1, name: "School", color: "#7657d4", taskCount: 2, completedCount: 1 },
    ]);
    getTasks.mockResolvedValue([
      { id: 10, title: "Essay", completed: true, categoryId: 1 },
      { id: 11, title: "Lab report", completed: false, categoryId: 1 },
      { id: 12, title: "Groceries", completed: false, categoryId: null },
    ]);

    renderPage();

    expect(await screen.findByText("1 of 2 done")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "School progress" }),
    ).toHaveAttribute("aria-valuenow", "50");

    fireEvent.click(screen.getByRole("button", { name: "View tasks" }));

    expect(screen.getByText("Essay")).toBeInTheDocument();
    expect(screen.getByText("Lab report")).toBeInTheDocument();
    expect(screen.queryByText("Groceries")).not.toBeInTheDocument();
    expect(await screen.findByText(/1 task has/)).toBeInTheDocument();
  });

  it("saves a new color when editing", async () => {
    renderPage();

    await screen.findByText("School");

    fireEvent.click(screen.getAllByRole("button", { name: "Rename" })[0]);
    const editPicker = screen.getByRole("radiogroup", { name: "Category color" });
    fireEvent.click(within(editPicker).getByRole("radio", { name: "Color #e8913a" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(updateCategory).toHaveBeenCalledWith(1, {
        name: "School",
        color: "#e8913a",
      });
    });
  });
});
