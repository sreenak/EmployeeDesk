"use client";

import Link from "next/link";
import { useOverview } from "@/lib/queries";
import { formatMoney, formatNumber } from "@/lib/format";
import { BandLadder } from "@/components/charts/PayBand";
import { ErrorState, Fig, Loading, PageHeader, Section } from "@/components/ui/layout";
import t from "@/components/table/table.module.css";
import styles from "./insights.module.css";

export function OverviewView() {
  const { data, error, isPending, refetch } = useOverview();

  if (isPending) return <Loading label="Loading pay across the organisation…" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (data.headcount === 0) {
    return (
      <PageHeader
        title="No employees yet"
        lede={
          <>
            Add people on the <Link href="/employees">Employees</Link> page, or run <code>bin/rails db:seed</code> to
            load 10,000 sample employees.
          </>
        }
      />
    );
  }

  const usd = (v: number | null) => formatMoney(v, "USD");
  return (
    <>
      <PageHeader
        title="Pay across the organisation"
        lede={
          <>
            <Fig>{formatNumber(data.headcount)}</Fig> people in <Fig>{data.countries.length}</Fig> countries. Half
            earn less than <Fig>{usd(data.median_usd)}</Fig> a year, and annual payroll comes to{" "}
            <Fig>{formatMoney(data.payroll_usd, "USD", { compact: true })}</Fig>.
          </>
        }
      />

      <div className={styles.attention}>
        <p>
          <Fig tone="low">{formatNumber(data.pay_review.below)}</Fig> people are paid at least 20% below the median for
          their job in their country, and <Fig tone="high">{formatNumber(data.pay_review.above)}</Fig> at least 20% above.
        </p>
        <Link href="/pay-review" className={styles.attentionLink}>
          Open pay review
        </Link>
      </div>

      <Section
        title="Pay bands by country"
        description="Converted to US dollars at fixed reference rates so countries can be compared. Select a country for local-currency detail."
      >
        <BandLadder
          currency="USD"
          rows={data.countries.map((c) => ({
            key: c.code,
            label: c.name,
            detail: `${formatNumber(c.headcount)} people, paid in ${c.currency}`,
            band: c.usd,
            href: `/countries/${c.code}`,
          }))}
        />
      </Section>

      <Section title="Countries in local currency" description="Minimum, average, median and maximum annual salary.">
        <div className={t.wrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Country</th>
                <th scope="col" className={t.num}>People</th>
                <th scope="col" className={t.num}>Minimum</th>
                <th scope="col" className={t.num}>Average</th>
                <th scope="col" className={t.num}>Median</th>
                <th scope="col" className={t.num}>Maximum</th>
                <th scope="col" className={t.num}>Payroll (USD)</th>
              </tr>
            </thead>
            <tbody>
              {data.countries.map((c) => {
                const money = (v: number | null) => formatMoney(v, c.currency);
                return (
                  <tr key={c.code}>
                    <td>
                      <Link href={`/countries/${c.code}`} className={t.rowLink}>
                        {c.name}
                      </Link>
                    </td>
                    <td className={t.num}>{formatNumber(c.headcount)}</td>
                    <td className={t.num}>{money(c.local.min)}</td>
                    <td className={`${t.num} ${t.strong}`}>{money(c.local.average)}</td>
                    <td className={t.num}>{money(c.local.median)}</td>
                    <td className={t.num}>{money(c.local.max)}</td>
                    <td className={t.num}>{formatMoney(c.payroll_usd, "USD", { compact: true })}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
