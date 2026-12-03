import Link from "next/link";
import type { Band } from "@/lib/types";
import { formatMoney } from "@/lib/format";
import { bandGeometry, domainFor, ticks } from "./scale";
import styles from "./PayBand.module.css";

export function describeBand(band: Band, currency: string): string {
  const f = (v: number | null) => formatMoney(v, currency);
  return `Lowest ${f(band.min)}, middle half ${f(band.p25)} to ${f(band.p75)}, median ${f(band.median)}, highest ${f(band.max)}`;
}

interface PayBandProps {
  band: Band;
  domain: [number, number];
  currency: string;
  /** e.g. one employee's salary, drawn as a violet marker */
  marker?: number | null;
  markerLabel?: string;
}

/** One pay band: min–max line, P25–P75 box, median tick, optional marker. */
export function PayBand({ band, domain, currency, marker, markerLabel }: PayBandProps) {
  const g = bandGeometry(band, domain, marker);
  const label = describeBand(band, currency) + (marker != null ? `; ${markerLabel ?? "marker"} ${formatMoney(marker, currency)}` : "");
  if (!g) return <div className={styles.track} role="img" aria-label="No pay data" />;
  return (
    <div className={styles.track} role="img" aria-label={label} title={label}>
      <span className={styles.whisker} style={{ left: `${g.whisker.left}%`, width: `${g.whisker.width}%` }} />
      <span className={styles.box} style={{ left: `${g.box.left}%`, width: `${g.box.width}%` }} />
      <span className={styles.median} style={{ left: `${g.median}%` }} />
      {g.marker !== null && <span className={styles.marker} style={{ left: `${g.marker}%` }} />}
    </div>
  );
}

export interface LadderRow {
  key: string;
  label: string;
  detail?: string;
  band: Band;
  value?: number | null; // shown at the right, usually the median
  href?: string;
}

interface BandLadderProps {
  rows: LadderRow[];
  currency: string;
  valueLabel?: string;
  marker?: number | null;
  markerLabel?: string;
  /** Fewer axis ticks for narrow containers */
  tickCount?: number;
}

/** Several pay bands on one shared axis — the core comparison view of the app. */
export function BandLadder({ rows, currency, valueLabel = "Median", marker, markerLabel, tickCount = 4 }: BandLadderProps) {
  const [lo, hi, step] = domainFor(
    rows.map((r) => r.band),
    marker != null ? [marker] : [],
    tickCount,
  );
  const axis = ticks(lo, hi, step);

  return (
    <div className={styles.ladder}>
      <div className={styles.header} aria-hidden="true">
        <span />
        <span className={styles.axis}>
          {axis.map((t) => (
            <span key={t} className={styles.tick} style={{ left: `${((t - lo) / (hi - lo)) * 100}%` }}>
              {formatMoney(t, currency, { compact: true })}
            </span>
          ))}
        </span>
        <span className={styles.valueHead}>{valueLabel}</span>
      </div>
      <ul className={styles.rows}>
        {rows.map((row) => {
          const name = (
            <>
              <span className={styles.name}>{row.label}</span>
              {row.detail && <span className={styles.detail}>{row.detail}</span>}
            </>
          );
          return (
            <li key={row.key} className={styles.row}>
              {row.href ? (
                <Link href={row.href} className={styles.label}>
                  {name}
                </Link>
              ) : (
                <span className={styles.label}>{name}</span>
              )}
              <span className={styles.grid} style={{ backgroundSize: `${(step / (hi - lo)) * 100}% 100%` }}>
                <PayBand band={row.band} domain={[lo, hi]} currency={currency} marker={marker} markerLabel={markerLabel} />
              </span>
              <span className={styles.value}>{formatMoney(row.value ?? row.band.median, currency)}</span>
            </li>
          );
        })}
      </ul>
      <p className={styles.legend}>
        <span className={styles.legendWhisker} /> lowest to highest
        <span className={styles.legendBox} /> middle half (P25–P75)
        <span className={styles.legendMedian} /> median
        {marker != null && (
          <>
            <span className={styles.legendMarker} /> {markerLabel ?? "selected"}
          </>
        )}
      </p>
    </div>
  );
}
