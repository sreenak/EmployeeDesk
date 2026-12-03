import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BandLadder, PayBand } from "@/components/charts/PayBand";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

const band = { min: 60_000, p25: 70_000, median: 80_000, p75: 90_000, max: 100_000 };

describe("PayBand", () => {
  it("describes the band in words for screen readers", () => {
    render(<PayBand band={band} domain={[0, 120_000]} currency="EUR" marker={60_000} markerLabel="Asha" />);
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Lowest €60,000, middle half €70,000 to €90,000, median €80,000, highest €100,000; Asha €60,000",
    );
  });

  it("says when there is no data", () => {
    render(<PayBand band={{ min: null, p25: null, median: null, p75: null, max: null }} domain={[0, 1]} currency="EUR" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("No pay data");
  });
});

describe("BandLadder", () => {
  it("lists each row with a link and its median", () => {
    render(
      <BandLadder
        currency="USD"
        rows={[
          { key: "US", label: "United States", band, href: "/countries/US" },
          { key: "IN", label: "India", band: { ...band, median: 30_000, min: 10_000 } },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: /United States/ })).toHaveAttribute("href", "/countries/US");
    expect(screen.getByText("$80,000")).toBeInTheDocument();
    expect(screen.getByText("$30,000")).toBeInTheDocument();
  });
});
