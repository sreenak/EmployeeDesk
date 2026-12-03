import type { Metadata } from "next";
import { Suspense } from "react";
import { EmployeeDetailView } from "@/features/employees/EmployeeDetailView";

export const metadata: Metadata = { title: "Employee" };

export default async function EmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <EmployeeDetailView id={id} />
    </Suspense>
  );
}
