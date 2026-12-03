"use client";

import Link from "next/link";
import { useOverview } from "@/lib/queries";
import { formatMoney, formatNumber } from "@/lib/format";
import { PayBand } from "@/components/charts/PayBand";
import { domainFor } from "@/components/charts/scale";
import { Chip } from "@/components/ui/data";
import { ErrorState, Loading, PageHeader } from "@/components/ui/layout";
import styles from "./countries.module.css";

/** Every country at a glance; bands share one USD axis so they compare honestly. */
export function CountriesView() {
  const { data, error, isPending, refetch } = useOverview();
  if (isPending) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const [lo, hi] = domainFor(data.countries.map((c) => c.usd));
  return (
    <>
      <PageHeader
        title="Countries"
        lede="Where people work and what they are paid. Each card shows the local median and the pay band in US dollars on a shared scale."
      />
      <ul className={styles.grid}>
        {data.countries.map((c) => (
          <li key={c.code}>
            <Link href={`/countries/${c.code}`} className={styles.card}>
              <span className={styles.head}>
                <span className={styles.name}>{c.name}</span>
                <Chip>{c.currency}</Chip>
              </span>
              <span className={styles.median}>{formatMoney(c.local.median, c.currency)}</span>
              <span className={styles.caption}>
                median salary{c.currency !== "USD" && <>, about {formatMoney(c.usd.median, "USD")}</>}
              </span>
              <PayBand band={c.usd} domain={[lo, hi]} currency="USD" />
              <span className={styles.foot}>
                <span>{formatNumber(c.headcount)} people</span>
                <span>{formatMoney(c.payroll_usd, "USD", { compact: true })} payroll</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
