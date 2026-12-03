import { describe, expect, it } from "vitest";
import { bandGeometry, domainFor, niceDomain, ticks } from "@/components/charts/scale";

describe("niceDomain", () => {
  it("rounds out to readable steps", () => {
    expect(niceDomain(33_600, 338_000)).toEqual([0, 400_000, 100_000]);
    expect(niceDomain(51_100, 99_000)).toEqual([40_000, 100_000, 20_000]);
  });

  it("copes with a single value", () => {
    const [lo, hi] = niceDomain(5, 5);
    expect(hi).toBeGreaterThan(lo);
  });
});

describe("ticks", () => {
  it("lists every step including both ends", () => {
    expect(ticks(0, 400, 100)).toEqual([0, 100, 200, 300, 400]);
  });
});

describe("domainFor", () => {
  it("covers every band and any extra marker", () => {
    const bands = [
      { min: 60, p25: 70, median: 80, p75: 90, max: 100 },
      { min: 20, p25: 30, median: 40, p75: 50, max: 60 },
    ];
    const [lo, hi] = domainFor(bands, [130]);
    expect(lo).toBeLessThanOrEqual(20);
    expect(hi).toBeGreaterThanOrEqual(130);
  });
});

describe("bandGeometry", () => {
  const band = { min: 20, p25: 40, median: 50, p75: 60, max: 80 };

  it("places each part as a percentage of the track", () => {
    expect(bandGeometry(band, [0, 100], 30)).toEqual({
      whisker: { left: 20, width: 60 },
      box: { left: 40, width: 20 },
      median: 50,
      marker: 30,
    });
  });

  it("clamps markers outside the axis to the edge", () => {
    expect(bandGeometry(band, [0, 100], 150)?.marker).toBe(100);
  });

  it("returns null when there is no data", () => {
    expect(bandGeometry({ min: null, p25: null, median: null, p75: null, max: null }, [0, 1])).toBeNull();
  });
});
