import type {
  CountryInsights,
  Employee,
  EmployeeDetail,
  EmployeeInput,
  Meta,
  Overview,
  Paginated,
  PayReview,
  RoleComparison,
} from "./types";
import { clearToken, getToken, SIGNED_OUT_EVENT, type SessionUser } from "./session";

/** Error raised for any non-2xx API response, carrying field errors when present. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | number | undefined | null>;

export function toQueryString(query: Query = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (response.status === 204) return undefined as T;

  // A token the API no longer accepts (expired, signed out elsewhere): drop it
  // and let the app send the user back to sign in.
  if (response.status === 401 && token) {
    clearToken();
    window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = body?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "http_error",
      error?.message ?? `Request failed (${response.status})`,
      error?.fields ?? {},
    );
  }
  return body as T;
}

export interface EmployeeQuery extends Query {
  q?: string;
  country?: string;
  job_title?: string;
  department?: string;
  work_mode?: string;
  manager_id?: number | string;
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  per_page?: number;
}

export interface SignInResponse {
  token: string;
  expires_at: string;
  user: SessionUser;
}

export const api = {
  signIn: (email: string, password: string) =>
    request<SignInResponse>("/session", { method: "POST", body: JSON.stringify({ email, password }) }),
  me: () => request<{ user: SessionUser; expires_at: string }>("/session"),
  signOut: () => request<void>("/session", { method: "DELETE" }),
  meta: () => request<Meta>("/meta"),
  employees: (query: EmployeeQuery) => request<Paginated<Employee>>(`/employees${toQueryString(query)}`),
  employee: (id: number | string) => request<EmployeeDetail>(`/employees/${id}`),
  createEmployee: (input: EmployeeInput) =>
    request<{ data: Employee }>("/employees", { method: "POST", body: JSON.stringify({ employee: input }) }),
  updateEmployee: (id: number, input: Partial<EmployeeInput>) =>
    request<{ data: Employee }>(`/employees/${id}`, { method: "PATCH", body: JSON.stringify({ employee: input }) }),
  deleteEmployee: (id: number) => request<void>(`/employees/${id}`, { method: "DELETE" }),
  overview: () => request<Overview>("/insights/overview"),
  country: (code: string, jobTitle?: string) =>
    request<CountryInsights>(`/insights/countries/${code}${toQueryString({ job_title: jobTitle })}`),
  role: (jobTitle: string) => request<RoleComparison>(`/insights/roles${toQueryString({ job_title: jobTitle })}`),
  payReview: (query: { country?: string; direction?: string; limit?: number }) =>
    request<PayReview>(`/insights/pay_review${toQueryString(query)}`),
};
