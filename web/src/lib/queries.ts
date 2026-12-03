"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type EmployeeQuery } from "./api";
import type { EmployeeInput } from "./types";

// Query keys in one place so mutations invalidate exactly what they change.
export const keys = {
  meta: ["meta"] as const,
  employees: (query: EmployeeQuery) => ["employees", query] as const,
  employee: (id: string | number) => ["employee", String(id)] as const,
  overview: ["insights", "overview"] as const,
  country: (code: string, jobTitle?: string) => ["insights", "country", code, jobTitle ?? null] as const,
  role: (jobTitle: string) => ["insights", "role", jobTitle] as const,
  payReview: (query: object) => ["insights", "pay-review", query] as const,
};

export const useMeta = () => useQuery({ queryKey: keys.meta, queryFn: api.meta, staleTime: 60_000 });

export const useEmployees = (query: EmployeeQuery) =>
  useQuery({ queryKey: keys.employees(query), queryFn: () => api.employees(query), placeholderData: keepPreviousData });

export const useEmployee = (id: string | number) =>
  useQuery({ queryKey: keys.employee(id), queryFn: () => api.employee(id) });

export const useOverview = () => useQuery({ queryKey: keys.overview, queryFn: api.overview });

export const useCountryInsights = (code: string, jobTitle?: string) =>
  useQuery({
    queryKey: keys.country(code, jobTitle),
    queryFn: () => api.country(code, jobTitle),
    placeholderData: keepPreviousData,
  });

export const useRoleComparison = (jobTitle: string) =>
  useQuery({ queryKey: keys.role(jobTitle), queryFn: () => api.role(jobTitle), enabled: jobTitle.length > 0 });

export const usePayReview = (query: { country?: string; direction?: string; limit?: number }) =>
  useQuery({ queryKey: keys.payReview(query), queryFn: () => api.payReview(query), placeholderData: keepPreviousData });

/** Any change to an employee can move every statistic, so refresh them all. */
function useInvalidateAll() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ["employees"] }),
      client.invalidateQueries({ queryKey: ["employee"] }),
      client.invalidateQueries({ queryKey: ["insights"] }),
      client.invalidateQueries({ queryKey: keys.meta }),
    ]);
}

export function useCreateEmployee() {
  const invalidate = useInvalidateAll();
  return useMutation({ mutationFn: (input: EmployeeInput) => api.createEmployee(input), onSuccess: invalidate });
}

export function useUpdateEmployee(id: number) {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: Partial<EmployeeInput>) => api.updateEmployee(id, input),
    onSuccess: invalidate,
  });
}

export function useDeleteEmployee() {
  const invalidate = useInvalidateAll();
  return useMutation({ mutationFn: (id: number) => api.deleteEmployee(id), onSuccess: invalidate });
}
