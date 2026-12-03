// Shapes returned by the Rails API (see api/app/serializers and api/app/queries).

export type EmploymentType = "full_time" | "contractor";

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
  hired_on: string;
  created_at: string;
  updated_at: string;
}

export type EmployeeInput = Pick<
  Employee,
  "full_name" | "email" | "job_title" | "department" | "country_code" | "salary" | "employment_type" | "hired_on"
>;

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

export interface EmployeeDetail {
  data: Employee;
  pay_position: PayPosition;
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
