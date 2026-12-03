// Shapes returned by the Rails API (see api/app/serializers and api/app/queries).

export type EmploymentType = "full_time" | "contractor";
export type WorkMode = "onsite" | "hybrid" | "remote";

export interface Employee {
  id: number;
  employee_code: string;
  full_name: string;
  email: string;
  job_title: string;
  department: string;
  country_code: string;
  country_name: string;
  currency: string;
  salary: number;
  salary_usd: number;
  employment_type: EmploymentType;
  work_mode: WorkMode;
  allowances: number;
  bonus_target_percent: number;
  manager_id: number | null;
  hired_on: string;
  created_at: string;
  updated_at: string;
}

export type EmployeeInput = Pick<
  Employee,
  | "full_name"
  | "email"
  | "job_title"
  | "department"
  | "country_code"
  | "salary"
  | "employment_type"
  | "hired_on"
  | "work_mode"
  | "allowances"
  | "bonus_target_percent"
  | "manager_id"
>;

/** Enough to name and link a person (a manager or a direct report). */
export interface PersonBrief {
  id: number;
  employee_code: string;
  full_name: string;
  job_title: string;
}

export interface PageMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface Country {
  code: string;
  name: string;
  currency: string;
  usd_per_unit: number;
  headcount: number;
}

export interface Meta {
  countries: Country[];
  job_titles: { name: string; headcount: number }[];
  departments: string[];
  employment_types: EmploymentType[];
}

/** Five-number pay summary used everywhere a pay band is drawn. */
export interface Band {
  min: number | null;
  p25: number | null;
  median: number | null;
  p75: number | null;
  max: number | null;
}

export interface Stats extends Band {
  headcount: number;
  average: number | null;
}

export interface NamedStats extends Stats {
  name: string;
}

export interface PayPosition {
  peer_group: { job_title: string; country_code: string };
  peers: Stats;
  compa_ratio: number | null;
  percentile: number | null;
  reliable: boolean;
}

export interface Compensation {
  base: number;
  allowances: number;
  bonus_target: number;
  total_target: number;
  monthly_fixed: number;
}

export interface AttendanceMonth {
  month: string;
  working_days: number;
  present_days: number;
  paid_leave_days: number;
  sick_leave_days: number;
  unpaid_leave_days: number;
  gross: number;
  loss_of_pay: number;
  payable: number;
}

export interface EmployeeDetail {
  data: Employee;
  manager: PersonBrief | null;
  direct_reports: { total: number; people: PersonBrief[] };
  pay_position: PayPosition;
  compensation: Compensation;
  attendance: {
    months: AttendanceMonth[];
    summary: {
      months: number;
      working_days: number;
      present_days: number;
      attendance_rate: number | null;
      unpaid_leave_days: number;
      loss_of_pay: number;
    };
  };
  leave: { year: number; entitlement: number; taken: number; balance: number; sick_days: number; unpaid_days: number };
}

export interface CountryRow {
  code: string;
  name: string;
  currency: string;
  usd_per_unit: number;
  headcount: number;
  local: Omit<Stats, "headcount">;
  usd: Omit<Stats, "headcount">;
  payroll_usd: number;
}

export interface Overview {
  headcount: number;
  payroll_usd: number;
  median_usd: number | null;
  countries: CountryRow[];
  departments: { name: string; headcount: number }[];
  pay_review: { below: number; above: number };
  compensation: { base_usd: number; allowances_usd: number; bonus_target_usd: number; total_target_usd: number };
  workforce: {
    work_modes: { mode: WorkMode; headcount: number }[];
    employment_types: { type: EmploymentType; headcount: number }[];
    managers: number;
    average_team_size: number | null;
  };
  attendance: OrgAttendanceMonth[];
}

export interface OrgAttendanceMonth {
  month: string;
  attendance_rate: number | null;
  working_days: number;
  present_days: number;
  paid_leave_days: number;
  sick_leave_days: number;
  unpaid_leave_days: number;
  people_with_unpaid_leave: number;
  loss_of_pay_usd: number;
}

export interface CountryInsights {
  country: { code: string; name: string; currency: string; usd_per_unit: number };
  summary: Stats;
  job_title: NamedStats | null;
  by_job_title: NamedStats[];
  by_department: NamedStats[];
  distribution: { from: number; to: number; headcount: number }[];
}

export interface RoleComparison {
  job_title: string;
  headcount: number;
  countries: Omit<CountryRow, "usd_per_unit" | "payroll_usd">[];
}

export interface PayReviewRow {
  id: number;
  employee_code: string;
  full_name: string;
  job_title: string;
  department: string;
  country_code: string;
  country_name: string;
  currency: string;
  salary: number;
  peer_median: number;
  peers: number;
  compa_ratio: number;
}

export interface PayReview {
  thresholds: { low: number; high: number; min_peers: number };
  counts: { below: number; above: number };
  employees: PayReviewRow[];
}
