import type { Metadata } from "next";
import { PayReviewView } from "@/features/insights/PayReviewView";

export const metadata: Metadata = { title: "Pay review" };

export default function PayReviewPage() {
  return <PayReviewView />;
}
