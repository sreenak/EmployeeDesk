"use client";

import { useEffect, useRef } from "react";
import * as Plot from "@observablehq/plot";
import { formatMoney, formatNumber } from "@/lib/format";

interface Bucket {
  from: number;
  to: number;
  headcount: number;
}

interface HistogramProps {
  buckets: Bucket[];
  currency: string;
  median?: number | null;
}

/** Salary distribution for one country (buckets come pre-computed from the API). */
export function Histogram({ buckets, currency, median }: HistogramProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || buckets.length === 0) return;

    const style = getComputedStyle(document.documentElement);
    const color = (name: string) => style.getPropertyValue(name).trim();

    const chart = Plot.plot({
      width: el.clientWidth || 640,
      height: 220,
      marginLeft: 44,
      marginBottom: 32,
      style: { fontFamily: "inherit", fontSize: "12px", color: color("--ink-3"), background: "transparent" },
      x: { label: null, tickFormat: (d: number) => formatMoney(d, currency, { compact: true }), ticks: 5 },
      y: { label: "People", grid: true, tickFormat: (d: number) => formatNumber(d) },
      marks: [
        Plot.rectY(buckets, {
          x1: "from",
          x2: "to",
          y: "headcount",
          inset: 1,
          fill: color("--band"),
          fillOpacity: 0.85,
          rx: 2,
          title: (b: Bucket) =>
            `${formatMoney(b.from, currency)} – ${formatMoney(b.to, currency)}: ${formatNumber(b.headcount)} people`,
        }),
        Plot.ruleY([0], { stroke: color("--line") }),
        ...(median != null
          ? [
              Plot.ruleX([median], { stroke: color("--ink"), strokeWidth: 2 }),
              Plot.text([median], {
                x: (d: number) => d,
                frameAnchor: "top",
                dy: -2,
                dx: 6,
                textAnchor: "start",
                text: () => `Median ${formatMoney(median, currency, { compact: true })}`,
                fill: color("--ink"),
                fontWeight: 600,
              }),
            ]
          : []),
      ],
    });
    el.replaceChildren(chart);
    return () => chart.remove();
  }, [buckets, currency, median]);

  const total = buckets.reduce((n, b) => n + b.headcount, 0);
  return (
    <figure style={{ margin: 0 }}>
      <div ref={ref} />
      <figcaption className="visually-hidden">
        Salary distribution of {formatNumber(total)} people in {buckets.length} equal-width ranges.
      </figcaption>
    </figure>
  );
}
