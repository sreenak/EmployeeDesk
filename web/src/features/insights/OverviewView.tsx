"use client";

import Link from "next/link";
import { Banknote, TrendingUp, TriangleAlert, Users } from "lucide-react";
import { useOverview } from "@/lib/queries";
import { formatMoney, formatNumber } from "@/lib/format";
import { BandLadder } from "@/components/charts/PayBand";
import { BarList, StatCard, StatRow } from "@/components/ui/data";
import { ErrorState, Fig, Grid, Loading, PageHeader, Section } from "@/components/ui/layout";
import t from "@/components/table/table.module.css";
import { currentUser, firstName, greeting } from "@/lib/session";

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
  const needsReview = data.pay_review.below + data.pay_review.above;

  return (
    <>
      <PageHeader
        eyebrow={`${greeting()}, ${firstName(currentUser.name)}`}
        title="Overview"
        lede={
          <>
            <Fig>{formatNumber(data.headcount)}</Fig> people in <Fig>{data.countries.length}</Fig> countries. Half earn
            less than <Fig>{usd(data.median_usd)}</Fig> a year.
          </>
        }
      />

      <StatRow>
        <StatCard icon={Users} tone="accent" label="Employees" value={formatNumber(data.headcount)} hint={`${data.countries.length} countries, ${data.departments.length} departments`} href="/employees" />
        <StatCard icon={Banknote} tone="accent" label="Annual payroll" value={formatMoney(data.payroll_usd, "USD", { compact: true })} hint="All countries, in USD" />
        <StatCard icon={TrendingUp} tone="accent" label="Median salary" value={usd(data.median_usd)} hint="Across the organisation, in USD" />
        <StatCard
          icon={TriangleAlert}
          tone="low"
          label="Needs pay review"
          value={formatNumber(needsReview)}
          hint={`${formatNumber(data.pay_review.below)} below peers, ${formatNumber(data.pay_review.above)} above`}
          href="/pay-review"
        />
      </StatRow>

      <Section
          title="Pay bands by country"
          description="In US dollars at fixed reference rates. Select a country for local-currency detail."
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

      <Grid layout="halves">
          <Section title="Headcount by country">
            <BarList
              colour="var(--cat-1)"
              items={data.countries.map((c) => ({
                key: c.code,
                label: c.name,
                value: c.headcount,
                display: formatNumber(c.headcount),
                href: `/countries/${c.code}`,
              }))}
            />
          </Section>
          <Section title="Headcount by department">
            <BarList
              colour="var(--cat-2)"
              items={data.departments.map((d) => ({
                key: d.name,
                label: d.name,
                value: d.headcount,
                display: formatNumber(d.headcount),
                href: `/employees?department=${encodeURIComponent(d.name)}`,
              }))}
            />
          </Section>
      </Grid>

      <Section title="Salaries by country" description="Annual gross pay in each country's own currency.">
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
                      <span className={t.sub}>{c.currency}</span>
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
