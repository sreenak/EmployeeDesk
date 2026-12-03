import type { Metadata } from "next";
import { CountriesView } from "@/features/insights/CountriesView";

export const metadata: Metadata = { title: "Countries" };

export default function CountriesPage() {
  return <CountriesView />;
}
