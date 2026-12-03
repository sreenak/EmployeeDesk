"use client";

// Data display components shared by every page: stat tiles, avatars, chips
// and horizontal bar lists.

import clsx from "clsx";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./data.module.css";

type Tone = "neutral" | "accent" | "low" | "high" | "ok";

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "neutral",
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  href?: string;
}) {
  const body = (
    <>
      <span className={clsx(styles.statIcon, styles[`tone_${tone}`])} aria-hidden="true">
        <Icon size={18} strokeWidth={2} />
      </span>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
      {hint && <span className={styles.statHint}>{hint}</span>}
    </>
  );
  return href ? (
    <Link href={href} className={clsx(styles.stat, styles.statLink)}>
      {body}
    </Link>
  ) : (
    <div className={styles.stat}>{body}</div>
  );
}

export function StatRow({ children }: { children: ReactNode }) {
  return <div className={styles.statRow}>{children}</div>;
}

const AVATAR_COLOURS = ["#0e9384", "#4e5ba6", "#dc6803", "#c11574", "#2e90fa", "#669f2a", "#7a5af8", "#e04f16"];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1]![0] : "")).toUpperCase();
}

/** Stable colour per person, so the same employee always looks the same. */
export function avatarColour(seed: string): string {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLOURS[hash % AVATAR_COLOURS.length]!;
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={clsx(styles.avatar, styles[`avatar_${size}`])} style={{ background: avatarColour(name) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function Chip({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return <span className={clsx(styles.chip, styles[`chip_${tone}`])}>{children}</span>;
}

export interface BarItem {
  key: string;
  label: string;
  value: number;
  display?: string;
  href?: string;
}

/** Horizontal bars with labels: used for headcount by country / department. */
/** One colour per chart (calm); the swatch repeats it so each row reads as part of the same series. */
export function BarList({ items, colour = "var(--accent)" }: { items: BarItem[]; colour?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className={styles.bars}>
      {items.map((item) => {
        const label = (
          <span className={styles.barLabel}>
            {item.label}
          </span>
        );
        return (
          <li key={item.key} className={styles.barRow}>
            {item.href ? (
              <Link href={item.href} className={styles.barName}>
                {label}
              </Link>
            ) : (
              <span className={styles.barName}>{label}</span>
            )}
            <span className={styles.barValue}>{item.display ?? item.value}</span>
            <span className={styles.barTrack} aria-hidden="true">
              <span
                className={styles.barFill}
                style={{ width: `${(item.value / max) * 100}%`, background: colour }}
              />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
