import type { Metadata } from "next";
import { Suspense } from "react";
import { RolesView } from "@/features/insights/RolesView";

export const metadata: Metadata = { title: "Compare roles" };

export default function RolesPage() {
  return (
    <Suspense>
      <RolesView />
    </Suspense>
  );
}
