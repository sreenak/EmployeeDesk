"use client";

import { useState, type ReactNode } from "react";
import { niceDomain, ticks } from "./scale";
import { useWidth } from "./useWidth";
import styles from "./charts.module.css";

export interface TrendPoint {
  key: string;
  label: string;
  value: number;
  tooltip?: ReactNode;
}

const HEIGHT = 290;
const M = { top: 14, right: 16, bottom: 26, left: 44 };

/**
 * One series over time: a 2px line with markers, the latest value labelled
 * directly, recessive gridlines, and a crosshair + tooltip on hover/focus.
 */
export function TrendChart({
  data,
  format,
  label,
  colour = "var(--accent)",
}: {
  data: TrendPoint[];
  format: (v: number) => string;
  label: string;
  colour?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  if (data.length === 0) return null;

  const values = data.map((d) => d.value);
  const [lo, hi, step] = niceDomain(Math.min(...values), Math.max(...values), 3);
  const innerW = Math.max(10, width - M.left - M.right);
  const innerH = HEIGHT - M.top - M.bottom;
  const slot = innerW / data.length;
  const x = (i: number) => M.left + slot * (i + 0.5);
  const y = (v: number) => M.top + innerH - ((v - lo) / (hi - lo || 1)) * innerH;
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const last = data.length - 1;
  const shown = active ?? null;

  return (
    <div ref={ref} className={styles.trend}>
      <svg width={width} height={HEIGHT} role="img" aria-label={label}>
        {ticks(lo, hi, step).map((t) => (
          <g key={t}>
            <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} className={styles.grid} />
            <text x={M.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className={styles.axis}>
              {format(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => (
          <text key={d.key} x={x(i)} y={HEIGHT - 6} textAnchor="middle" className={styles.axis}>
            {d.label}
          </text>
        ))}
        {shown !== null && (
          <line x1={x(shown)} x2={x(shown)} y1={M.top} y2={M.top + innerH} className={styles.crosshair} />
        )}
        <path d={path} fill="none" stroke={colour} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <circle
            key={d.key}
            cx={x(i)}
            cy={y(d.value)}
            r={i === shown || i === last ? 4.5 : 3}
            fill={i === shown || i === last ? colour : "var(--surface)"}
            stroke={colour}
            strokeWidth={2}
          />
        ))}
        <text x={x(last)} y={y(data[last]!.value) - 10} textAnchor="end" className={styles.directLabel}>
          {format(data[last]!.value)}
        </text>
        {data.map((d, i) => (
          <rect
            key={d.key}
            x={x(i) - slot / 2}
            y={0}
            width={slot}
            height={HEIGHT}
            fill="transparent"
            tabIndex={0}
            aria-label={`${d.label}: ${format(d.value)}`}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            className={styles.hit}
          />
        ))}
      </svg>
      {shown !== null && data[shown]?.tooltip && (
        <div
          className={styles.tooltip}
          role="tooltip"
          style={{ left: Math.min(Math.max(x(shown) - 110, 0), width - 230), top: Math.max(y(data[shown]!.value) + 14, 0) }}
        >
          {data[shown]!.tooltip}
        </div>
      )}
    </div>
  );
}
