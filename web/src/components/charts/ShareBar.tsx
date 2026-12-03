import styles from "./charts.module.css";

export interface Share {
  key: string;
  label: string;
  value: number;
  colour: string;
}

/**
 * Parts of a whole as one bar (2px gaps between segments) with a legend that
 * names every part and gives its count and share, so colour is never the only cue.
 */
export function ShareBar({ parts, label }: { parts: Share[]; label: string }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0) || 1;
  return (
    <figure className={styles.share}>
      <div className={styles.shareBar} role="img" aria-label={label}>
        {parts.map((p) => (
          <span
            key={p.key}
            className={styles.shareSegment}
            style={{ flexGrow: p.value, background: p.colour }}
            title={`${p.label}: ${p.value.toLocaleString("en-US")} (${Math.round((100 * p.value) / total)}%)`}
          />
        ))}
      </div>
      <ul className={styles.legend}>
        {parts.map((p) => (
          <li key={p.key}>
            <span className={styles.swatch} style={{ background: p.colour }} aria-hidden="true" />
            <span className={styles.legendLabel}>{p.label}</span>
            <span className={styles.legendValue}>
              {p.value.toLocaleString("en-US")} <span className={styles.legendShare}>{Math.round((100 * p.value) / total)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
