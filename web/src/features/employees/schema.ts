import { z } from "zod";

// Mirrors the Rails model validations so most mistakes are caught before a
// round-trip; the API remains the source of truth (its field errors are
// shown on the same inputs).
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const MAX_SALARY = 10_000_000_000;

const today = () => new Date().toISOString().slice(0, 10);

export const employeeSchema = z.object({
  full_name: z.string().trim().min(1, "Enter the employee's full name").max(120, "Keep the name under 120 characters"),
  email: z.string().trim().min(1, "Enter a work email").regex(EMAIL, "Enter a valid email address"),
  job_title: z.string().trim().min(1, "Enter a job title").max(80, "Keep the job title under 80 characters"),
  department: z.string().trim().min(1, "Enter a department").max(60, "Keep the department under 60 characters"),
  country_code: z.string().length(2, "Choose a country"),
  salary: z
    .number({ error: "Enter an annual salary" })
    .int("Use a whole amount")
    .positive("Salary must be more than zero")
    .max(MAX_SALARY, "That salary looks too large"),
  employment_type: z.enum(["full_time", "contractor"], { error: "Choose an employment type" }),
  hired_on: z
    .string()
    .min(1, "Enter the hire date")
    .refine((value) => value <= today(), "Hire date can't be in the future"),
  work_mode: z.enum(["onsite", "hybrid", "remote"], { error: "Choose where they work" }),
  allowances: z
    .number({ error: "Enter annual allowances, or 0" })
    .int("Use a whole amount")
    .min(0, "Allowances can't be negative")
    .max(MAX_SALARY, "That amount looks too large"),
  bonus_target_percent: z
    .number({ error: "Enter a bonus target, or 0" })
    .int("Use a whole percentage")
    .min(0, "Use 0 to 100")
    .max(100, "Use 0 to 100"),
  manager_id: z.number().int().positive().nullable(),
});

export type EmployeeFormInput = z.input<typeof employeeSchema>;
export type EmployeeFormValues = z.output<typeof employeeSchema>;

/** Rails reports some errors under association names; map them to form fields. */
export function fieldForServerError(field: string): keyof EmployeeFormValues | null {
  const map: Record<string, keyof EmployeeFormValues> = { country: "country_code", manager: "manager_id" };
  const key = (map[field] ?? field) as keyof EmployeeFormValues;
  return key in employeeSchema.shape ? key : null;
}
