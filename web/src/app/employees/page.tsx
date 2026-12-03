import type { Metadata } from "next";
import { Suspense } from "react";
import { EmployeesView } from "@/features/employees/EmployeesView";

export const metadata: Metadata = { title: "Employees" };

export default function EmployeesPage() {
  // useSearchParams (URL-driven filters) needs a Suspense boundary
  return (
    <Suspense>
      <EmployeesView />
    </Suspense>
  );
}
