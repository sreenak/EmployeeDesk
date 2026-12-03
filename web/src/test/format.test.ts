import { describe, expect, it } from "vitest";
import { countryInSentence, describeCompaRatio, formatMoney, formatMonth, yearsSince } from "@/lib/format";

describe("formatMoney", () => {
  it("formats whole amounts in the employee's currency", () => {
    expect(formatMoney(121000, "USD")).toBe("$121,000");
    expect(formatMoney(84000, "EUR")).toBe("€84,000");
  });

  it("groups Indian rupees in lakhs", () => {
    expect(formatMoney(2680000, "INR")).toBe("₹26,80,000");
  });

  it("can abbreviate for axes and summaries", () => {
    expect(formatMoney(878_670_461, "USD", { compact: true })).toBe("$879M");
    expect(formatMoney(1_034_000_000, "USD", { compact: true })).toBe("$1.03B");
    expect(formatMoney(39_200, "USD", { compact: true })).toBe("$39.2K");
  });

  it("names months from calendar dates without a timezone shift", () => {
    expect(formatMonth("2026-11-01")).toBe("Nov");
    expect(formatMonth("2026-01-01", true)).toBe("Jan 2026");
  });

  it("shows a dash for missing values", () => {
    expect(formatMoney(null, "USD")).toBe("—");
  });
});

describe("describeCompaRatio", () => {
  it("states the gap to the peer median in plain words", () => {
    expect(describeCompaRatio(0.75)).toBe("25% below the peer median");
    expect(describeCompaRatio(1.2)).toBe("20% above the peer median");
    expect(describeCompaRatio(1.004)).toBe("At the peer median");
    expect(describeCompaRatio(null)).toBe("No peer data");
  });
});

describe("yearsSince", () => {
  const today = new Date("2026-06-15T00:00:00Z");
  it("counts completed years only", () => {
    expect(yearsSince("2020-06-15", today)).toBe(6);
    expect(yearsSince("2020-06-16", today)).toBe(5);
    expect(yearsSince("2026-01-01", today)).toBe(0);
  });
});

describe("countryInSentence", () => {
  it("adds 'the' where English needs it", () => {
    expect(countryInSentence("United States")).toBe("the United States");
    expect(countryInSentence("India")).toBe("India");
  });
});
