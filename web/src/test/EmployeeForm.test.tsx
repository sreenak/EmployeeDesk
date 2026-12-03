import { render as rtlRender, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EmployeeForm } from "@/features/employees/EmployeeForm";
import { ApiError } from "@/lib/api";
import type { Employee } from "@/lib/types";

const meta = {
  countries: [{ code: "IN", name: "India", currency: "INR", usd_per_unit: 0.012, headcount: 1 }],
  job_titles: [{ name: "Data Scientist", headcount: 1 }],
  departments: ["Data"],
};

const asha: Employee = {
  id: 7, employee_code: "EMP-000007", full_name: "Asha Rao", email: "asha@employeedesk.example",
  job_title: "Data Scientist", department: "Data", country_code: "IN", country_name: "India", currency: "INR",
  salary: 2_500_000, salary_usd: 30_000, employment_type: "full_time", hired_on: "2024-03-01",
  work_mode: "remote", allowances: 750_000, bonus_target_percent: 10, manager_id: 3,
  created_at: "2024-03-01T00:00:00Z", updated_at: "2024-03-01T00:00:00Z",
};

// The manager picker searches the API, so the form needs a query client.
const render = (ui: ReactElement) =>
  rtlRender(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

const manager = { id: 3, employee_code: "EMP-000003", full_name: "Liam Chen", job_title: "Engineering Manager" };

describe("EmployeeForm", () => {
  it("shows what is missing instead of submitting an empty form", async () => {
    const onSubmit = vi.fn();
    render(<EmployeeForm meta={meta} submitLabel="Add employee" onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.click(screen.getByRole("button", { name: "Add employee" }));

    expect(await screen.findByText("Enter the employee's full name")).toBeInTheDocument();
    expect(screen.getByText("Enter an annual salary")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits edited values", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EmployeeForm meta={meta} initial={asha} submitLabel="Save changes" onSubmit={onSubmit} onCancel={() => {}} />);

    const name = screen.getByLabelText(/Full name/);
    await userEvent.clear(name);
    await userEvent.type(name, "Asha R. Rao");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({ full_name: "Asha R. Rao", salary: 2_500_000, country_code: "IN" });
  });

  it("keeps the manager, work mode, allowances and bonus target", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <EmployeeForm meta={meta} initial={asha} initialManager={manager} submitLabel="Save changes"
        onSubmit={onSubmit} onCancel={() => {}} />,
    );

    expect(screen.getByLabelText(/Reports to/)).toHaveValue("Liam Chen");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({
      manager_id: 3, work_mode: "remote", allowances: 750_000, bonus_target_percent: 10,
    });
  });

  it("clearing the manager means no manager", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <EmployeeForm meta={meta} initial={asha} initialManager={manager} submitLabel="Save changes"
        onSubmit={onSubmit} onCancel={() => {}} />,
    );

    await userEvent.clear(screen.getByLabelText(/Reports to/));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({ manager_id: null });
  });

  it("shows a server error about the manager on the manager field", async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(422, "validation_failed", "Please correct", {
        manager: ["reports to this employee, so it would create a loop"],
      }),
    );
    render(
      <EmployeeForm meta={meta} initial={asha} initialManager={manager} submitLabel="Save changes"
        onSubmit={onSubmit} onCancel={() => {}} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("reports to this employee, so it would create a loop")).toBeInTheDocument();
  });

  it("puts server validation errors on the matching field", async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(422, "validation_failed", "Please correct", { email: ["has already been taken"] }),
    );
    render(<EmployeeForm meta={meta} initial={asha} submitLabel="Save changes" onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("has already been taken")).toBeInTheDocument();
  });
});
