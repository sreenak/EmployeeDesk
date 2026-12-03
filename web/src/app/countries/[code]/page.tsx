import type { Metadata } from "next";
import { CountryView } from "@/features/insights/CountryView";

export const metadata: Metadata = { title: "Country pay" };

export default async function CountryPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <CountryView code={code} />;
}
