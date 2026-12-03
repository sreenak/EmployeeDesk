import { describe, expect, it } from "vitest";
import { employeeSchema, fieldForServerError } from "@/features/employees/schema";

const valid = {
  full_name: "Asha Rao",
  email: "asha.rao@employeedesk.example",
  job_title: "Data Scientist",
  department: "Data",
  country_code: "IN",
  salary: 2_500_000,
  employment_type: "full_time" as const,
  hired_on: "2024-03-01",
  work_mode: "hybrid",
  allowances: 0,
  bonus_target_percent: 10,
  manager_id: null,
};

const errorsFor = (input: unknown) => {
  const result = employeeSchema.safeParse(input);
  if (result.success) return {};
  // first message per field, which is what the form shows
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) errors[issue.path.join(".")] ??= issue.message;
  return errors;
};

describe("employeeSchema", () => {
  it("accepts a complete employee and trims text", () => {
    const parsed = employeeSchema.parse({ ...valid, full_name: "  Asha Rao  " });
    expect(parsed.full_name).toBe("Asha Rao");
  });

  it("explains each missing field", () => {
    const errors = errorsFor({ ...valid, full_name: "", email: "", country_code: "", salary: undefined, hired_on: "" });
    expect(errors).toMatchObject({
      full_name: "Enter the employee's full name",
      email: "Enter a work email",
      country_code: "Choose a country",
      salary: "Enter an annual salary",
      hired_on: "Enter the hire date",
    });
  });

  it("rejects bad emails, non-positive or fractional salaries and future hire dates", () => {
    expect(errorsFor({ ...valid, email: "asha" }).email).toBe("Enter a valid email address");
    expect(errorsFor({ ...valid, salary: 0 }).salary).toBe("Salary must be more than zero");
    expect(errorsFor({ ...valid, salary: 100.5 }).salary).toBe("Use a whole amount");
    expect(errorsFor({ ...valid, hired_on: "2999-01-01" }).hired_on).toBe("Hire date can't be in the future");
  });
});

describe("fieldForServerError", () => {
  it("maps API field names onto form fields", () => {
    expect(fieldForServerError("email")).toBe("email");
    expect(fieldForServerError("country")).toBe("country_code");
    expect(fieldForServerError("base")).toBeNull();
  });

  it("checks allowances and the bonus target", () => {
    expect(errorsFor({ ...valid, allowances: -1 }).allowances).toBe("Allowances can't be negative");
    expect(errorsFor({ ...valid, bonus_target_percent: 120 }).bonus_target_percent).toBe("Use 0 to 100");
    expect(errorsFor({ ...valid, work_mode: "moon" }).work_mode).toBe("Choose where they work");
  });

  it("maps a server error on the manager association to the manager field", () => {
    expect(fieldForServerError("manager")).toBe("manager_id");
  });
});
