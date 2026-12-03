import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LeaveAndAttendance, PayBreakdown, ReportingLine } from "@/features/employees/ProfileSections";
import type { EmployeeDetail } from "@/lib/types";

function detail(overrides: Partial<EmployeeDetail> = {}): EmployeeDetail {
  return {
    data: {
      id: 7, employee_code: "EMP-000007", full_name: "Asha Rao", email: "asha@employeedesk.example",
      job_title: "Data Scientist", department: "Data", country_code: "IN", country_name: "India", currency: "INR",
      salary: 1_200_000, salary_usd: 14_400, employment_type: "full_time", work_mode: "hybrid",
      allowances: 360_000, bonus_target_percent: 10, manager_id: 3, hired_on: "2020-01-01",
      created_at: "2020-01-01T00:00:00Z", updated_at: "2020-01-01T00:00:00Z",
    },
    manager: { id: 3, employee_code: "EMP-000003", full_name: "Liam Chen", job_title: "Engineering Manager" },
    direct_reports: { total: 0, people: [] },
    pay_position: {
      peer_group: { job_title: "Data Scientist", country_code: "IN" },
      peers: { headcount: 1, min: null, p25: null, median: null, p75: null, max: null, average: null },
      compa_ratio: null, percentile: null, reliable: false,
    },
    compensation: { base: 1_200_000, allowances: 360_000, bonus_target: 120_000, total_target: 1_680_000, monthly_fixed: 130_000 },
    attendance: {
      months: [
        { month: "2026-11-01", working_days: 21, present_days: 18, paid_leave_days: 1, sick_leave_days: 0,
          unpaid_leave_days: 2, gross: 130_000, loss_of_pay: 9_524, payable: 120_476 },
      ],
      summary: { months: 1, working_days: 21, present_days: 18, attendance_rate: 85.7, unpaid_leave_days: 2, loss_of_pay: 9_524 },
    },
    leave: { year: 2026, entitlement: 24, taken: 15, balance: 9, sick_days: 3, unpaid_days: 2 },
    ...overrides,
  };
}

describe("PayBreakdown", () => {
  it("adds up target pay and shows last month's unpaid-leave deduction", () => {
    render(<PayBreakdown detail={detail()} />);
    expect(screen.getByText("₹16,80,000")).toBeInTheDocument(); // total target, in lakhs
    expect(screen.getByText("−₹9,524")).toBeInTheDocument();
    expect(screen.getByText("2 days of 21 working days")).toBeInTheDocument();
    expect(screen.getByText("₹1,20,476")).toBeInTheDocument();
  });
});

describe("LeaveAndAttendance", () => {
  it("shows the remaining paid leave and the attendance rate", () => {
    render(<LeaveAndAttendance detail={detail()} />);
    expect(screen.getByText(/of 24 days paid leave left/)).toHaveTextContent("9 of 24 days paid leave left");
    expect(screen.getByText("85.7%")).toBeInTheDocument();
    expect(screen.getByLabelText(/Nov 2026: 18 of 21 days present; 1 paid, 0 sick, 2 unpaid/)).toBeInTheDocument();
  });

  it("explains that contractors have no paid leave", () => {
    render(<LeaveAndAttendance detail={detail({ leave: { year: 2026, entitlement: 0, taken: 0, balance: 0, sick_days: 0, unpaid_days: 4 } })} />);
    expect(screen.getByText(/Contractors have no paid leave/)).toBeInTheDocument();
  });
});

describe("ReportingLine", () => {
  it("links the manager and says when nobody reports to them", () => {
    render(<ReportingLine detail={detail()} />);
    expect(screen.getByRole("link", { name: "Liam Chen" })).toHaveAttribute("href", "/employees/3");
    expect(screen.getByText("No one reports to Asha.")).toBeInTheDocument();
  });

  it("links to the full list when there are more reports than shown", () => {
    const people = [{ id: 9, employee_code: "EMP-000009", full_name: "Mei Silva", job_title: "Data Analyst" }];
    render(<ReportingLine detail={detail({ direct_reports: { total: 12, people } })} />);
    expect(screen.getByRole("link", { name: "See all 12 direct reports" })).toHaveAttribute("href", "/employees?manager_id=7");
  });
});
