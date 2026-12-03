import type { Band } from "@/lib/types";

/** Round a domain out to "nice" numbers so axis ticks land on readable values. */
export function niceDomain(lo: number, hi: number, tickCount = 4): [number, number, number] {
  if (hi <= lo) hi = lo + 1;
  const rough = (hi - lo) / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude;
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step, step];
}

export function ticks(lo: number, hi: number, step: number): number[] {
  const out: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v));
  return out;
}

/** Shared domain for several bands so they can be compared on one axis. */
export function domainFor(bands: Band[], extra: number[] = [], tickCount = 4): [number, number, number] {
  const values = bands.flatMap((b) => [b.min, b.max]).concat(extra).filter((v): v is number => v !== null);
  if (values.length === 0) return [0, 1, 1];
  return niceDomain(Math.min(...values), Math.max(...values), tickCount);
}

const clampPct = (v: number) => Math.min(100, Math.max(0, v));

export interface BandGeometry {
  whisker: { left: number; width: number };
  box: { left: number; width: number };
  median: number;
  marker: number | null;
}

/** Position of a pay band (and an optional marker) as percentages of the track. */
export function bandGeometry(band: Band, [lo, hi]: [number, number], marker?: number | null): BandGeometry | null {
  const { min, p25, median, p75, max } = band;
  if (min === null || max === null || median === null || p25 === null || p75 === null) return null;
  const span = hi - lo || 1;
  const pct = (v: number) => clampPct(((v - lo) / span) * 100);
  return {
    whisker: { left: pct(min), width: pct(max) - pct(min) },
    box: { left: pct(p25), width: Math.max(pct(p75) - pct(p25), 0.6) },
    median: pct(median),
    marker: marker === null || marker === undefined ? null : pct(marker),
  };
}
