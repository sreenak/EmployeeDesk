"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import styles from "./charts.module.css";

export interface BarDatum {
  key: string;
  label: string;
  detail?: string;
  value: number;
  display: string;
  href?: string;
  /** Extra lines shown on hover. */
  tooltip?: ReactNode;
}

/**
 * Horizontal bars for comparing one measure across categories. One colour
 * (the categories are told apart by their labels), values printed at the
 * end of each bar, the full detail on hover or focus.
 */
export function BarChart({
  data,
  colour = "var(--accent)",
  label,
  labelWidth = 168,
  valueWidth = 92,
}: {
  data: BarDatum[];
  colour?: string;
  label: string;
  labelWidth?: number;
  valueWidth?: number;
}) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <ul
      className={styles.bars}
      aria-label={label}
      style={{ "--label-w": `${labelWidth}px`, "--value-w": `${valueWidth}px` } as CSSProperties}
    >
      {data.map((d) => {
        const width = `${Math.max(1, (100 * d.value) / max)}%`;
        const content = (
          <>
            <span className={styles.barLabel}>
              {d.label}
              {d.detail && <span className={styles.barDetail}>{d.detail}</span>}
            </span>
            <span className={styles.barTrack}>
              <span className={styles.barFill} style={{ width, background: colour }} />
            </span>
            <span className={styles.barValue}>{d.display}</span>
          </>
        );
        const events = {
          onMouseEnter: () => setActive(d.key),
          onMouseLeave: () => setActive(null),
          onFocus: () => setActive(d.key),
          onBlur: () => setActive(null),
        };
        return (
          <li key={d.key} className={styles.barRow} data-active={active === d.key || undefined}>
            {d.href ? (
              <Link href={d.href} className={styles.barHit} {...events}>
                {content}
              </Link>
            ) : (
              <div className={styles.barHit} tabIndex={d.tooltip ? 0 : undefined} {...events}>
                {content}
              </div>
            )}
            {active === d.key && d.tooltip && (
              <div className={styles.tooltip} role="tooltip" style={{ left: `min(calc(var(--label-w) + ${width}), calc(100% - 220px))` }}>
                {d.tooltip}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
