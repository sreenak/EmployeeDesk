"use client";

import Link from "next/link";
import { Banknote, CalendarCheck, Coins, TrendingUp, TriangleAlert, Users } from "lucide-react";
import { useOverview, usePayReview } from "@/lib/queries";
import { formatMoney, formatMonth, formatNumber, formatPercent, WORK_MODE_LABELS, EMPLOYMENT_LABELS } from "@/lib/format";
import { BarChart } from "@/components/charts/BarChart";
import { TrendChart } from "@/components/charts/TrendChart";
import { ShareBar } from "@/components/charts/ShareBar";
import { Avatar, StatCard, StatRow } from "@/components/ui/data";
import { ErrorState, Fig, Grid, Loading, PageHeader, Section } from "@/components/ui/layout";
import c from "@/components/charts/charts.module.css";
import t from "@/components/table/table.module.css";
import { useCurrentUser } from "@/features/auth/AuthProvider";
import { firstName, greeting } from "@/lib/session";
import styles from "./insights.module.css";

const WORK_MODE_COLOURS: Record<string, string> = { onsite: "var(--cat-1)", hybrid: "var(--cat-2)", remote: "var(--cat-3)" };

export function OverviewView() {
  const { data, error, isPending, refetch } = useOverview();
  const review = usePayReview({ direction: "below", limit: 5 });
  const currentUser = useCurrentUser();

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
  const compact = (v: number | null) => formatMoney(v, "USD", { compact: true });
  const needsReview = data.pay_review.below + data.pay_review.above;
  const months = data.attendance;
  const latest = months.at(-1);
  const previous = months.at(-2);
  const change =
    latest?.attendance_rate != null && previous?.attendance_rate != null
      ? latest.attendance_rate - previous.attendance_rate
      : null;
  const byMedian = [...data.countries].sort((a, b) => (b.usd.median ?? 0) - (a.usd.median ?? 0));

  return (
    <>
      <PageHeader
        eyebrow={`${greeting()}, ${firstName(currentUser.name)}`}
        title="Overview"
        lede={
          <>
            <Fig>{formatNumber(data.headcount)}</Fig> people in <Fig>{data.countries.length}</Fig> countries. Half earn
            less than <Fig>{usd(data.median_usd)}</Fig> a year
            {latest && (
              <>
                , and <Fig>{formatPercent(latest.attendance_rate)}</Fig> of working days were attended in{" "}
                {formatMonth(latest.month, true)}
              </>
            )}
            .
          </>
        }
      />

      <StatRow>
        <StatCard
          icon={Users}
          tone="accent"
          label="Employees"
          value={formatNumber(data.headcount)}
          hint={`${formatNumber(data.workforce.managers)} people managers`}
          href="/employees"
        />
        <StatCard icon={Banknote} tone="accent" label="Base payroll" value={compact(data.payroll_usd)} hint="Per year, in USD" />
        <StatCard
          icon={Coins}
          tone="accent"
          label="Total target pay"
          value={compact(data.compensation.total_target_usd)}
          hint="With allowances and bonus"
        />
        <StatCard icon={TrendingUp} tone="accent" label="Median salary" value={usd(data.median_usd)} hint="Across the organisation" />
        <StatCard
          icon={CalendarCheck}
          tone={change !== null && change < 0 ? "high" : "ok"}
          label="Attendance"
          value={formatPercent(latest?.attendance_rate)}
          hint={
            latest
              ? `${formatMonth(latest.month, true)}${change !== null ? `, ${change >= 0 ? "up" : "down"} ${Math.abs(change).toFixed(1)} pts` : ""}`
              : "No attendance yet"
          }
        />
        <StatCard
          icon={TriangleAlert}
          tone="low"
          label="Needs pay review"
          value={formatNumber(needsReview)}
          hint={`${formatNumber(data.pay_review.below)} below peers, ${formatNumber(data.pay_review.above)} above`}
          href="/pay-review"
        />
      </StatRow>

      <Grid layout="halves">
        <Section title="Median salary by country" description="In US dollars at fixed reference rates. Select a country for local pay.">
          <BarChart
            label="Median salary by country, in US dollars"
            data={byMedian.map((country) => ({
              key: country.code,
              label: country.name,
              detail: `${formatNumber(country.headcount)} people`,
              value: country.usd.median ?? 0,
              display: compact(country.usd.median),
              href: `/countries/${country.code}`,
              tooltip: (
                <>
                  <strong>{country.name}</strong>
                  <span className={c.tooltipRow}>Median<b>{formatMoney(country.local.median, country.currency)}</b></span>
                  <span className={c.tooltipRow}>Average<b>{formatMoney(country.local.average, country.currency)}</b></span>
                  <span className={c.tooltipRow}>Range<b>{compact(country.usd.min)}–{compact(country.usd.max)}</b></span>
                  <span className={c.tooltipRow}>Payroll<b>{compact(country.payroll_usd)}</b></span>
                </>
              ),
            }))}
          />
        </Section>

        <Section
          title="Attendance, last 12 months"
          description="Share of working days attended. Paid, sick and unpaid leave count as absent."
        >
          <TrendChart
            label="Attendance rate by month"
            format={(v) => `${v.toFixed(0)}%`}
            data={months.map((m) => ({
              key: m.month,
              label: formatMonth(m.month),
              value: m.attendance_rate ?? 0,
              tooltip: (
                <>
                  <strong>
                    {formatMonth(m.month, true)}: {formatPercent(m.attendance_rate)}
                  </strong>
                  <span className={c.tooltipRow}>Paid leave<b>{formatNumber(m.paid_leave_days)} days</b></span>
                  <span className={c.tooltipRow}>Sick leave<b>{formatNumber(m.sick_leave_days)} days</b></span>
                  <span className={c.tooltipRow}>Unpaid leave<b>{formatNumber(m.unpaid_leave_days)} days</b></span>
                  <span className={c.tooltipRow}>Pay deducted<b>{usd(m.loss_of_pay_usd)}</b></span>
                </>
              ),
            }))}
          />
          {latest && (
            <dl className={styles.facts}>
              <div>
                <dt>Unpaid leave in {formatMonth(latest.month)}</dt>
                <dd>
                  {formatNumber(latest.unpaid_leave_days)} days
                  <span>{formatNumber(latest.people_with_unpaid_leave)} people</span>
                </dd>
              </div>
              <div>
                <dt>Pay deducted for it</dt>
                <dd>
                  {usd(latest.loss_of_pay_usd)}
                  <span>loss of pay, in USD</span>
                </dd>
              </div>
              <div>
                <dt>Paid leave taken</dt>
                <dd>
                  {formatNumber(latest.paid_leave_days)} days
                  <span>plus {formatNumber(latest.sick_leave_days)} sick days</span>
                </dd>
              </div>
            </dl>
          )}
        </Section>
      </Grid>

      <Grid layout="thirds">
        <Section title="Headcount by department">
          <BarChart
            label="Headcount by department"
            colour="var(--cat-2)"
            labelWidth={128}
            valueWidth={52}
            data={data.departments.map((d) => ({
              key: d.name,
              label: d.name,
              value: d.headcount,
              display: formatNumber(d.headcount),
              href: `/employees?department=${encodeURIComponent(d.name)}`,
            }))}
          />
        </Section>

        <Section title="How people work">
          <ShareBar
            label="Employees by work mode"
            parts={data.workforce.work_modes.map((m) => ({
              key: m.mode,
              label: WORK_MODE_LABELS[m.mode] ?? m.mode,
              value: m.headcount,
              colour: WORK_MODE_COLOURS[m.mode] ?? "var(--ink-3)",
            }))}
          />
          <h3 className={styles.subhead}>Employment type</h3>
          <ul className={styles.plainList}>
            {data.workforce.employment_types.map((e) => (
              <li key={e.type}>
                <span>{EMPLOYMENT_LABELS[e.type] ?? e.type}</span>
                <b>{formatNumber(e.headcount)}</b>
              </li>
            ))}
          </ul>
          <h3 className={styles.subhead}>Pay on top of base, per year</h3>
          <ul className={styles.plainList}>
            <li>
              <span>Allowances</span>
              <b>{compact(data.compensation.allowances_usd)}</b>
            </li>
            <li>
              <span>Target bonuses</span>
              <b>{compact(data.compensation.bonus_target_usd)}</b>
            </li>
          </ul>
        </Section>

        <Section
          title="Furthest below peers"
          actions={
            <Link href="/pay-review" className={styles.sectionLink}>
              All {formatNumber(data.pay_review.below)}
            </Link>
          }
        >
          {review.data ? (
            <ul className={styles.people}>
              {review.data.employees.map((p) => (
                <li key={p.id}>
                  <Avatar name={p.full_name} size="sm" />
                  <span className={styles.person}>
                    <Link href={`/employees/${p.id}`}>{p.full_name}</Link>
                    <span>
                      {p.job_title}, {p.country_name}
                    </span>
                  </span>
                  <span className={styles.gap}>{Math.round((1 - p.compa_ratio) * 100)}% below</span>
                </li>
              ))}
            </ul>
          ) : (
            <Loading label="Loading…" />
          )}
        </Section>
      </Grid>

      <Section title="Salaries by country" description="Annual base pay in each country's own currency.">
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
              {data.countries.map((country) => {
                const money = (v: number | null) => formatMoney(v, country.currency);
                return (
                  <tr key={country.code}>
                    <td>
                      <Link href={`/countries/${country.code}`} className={t.rowLink}>
                        {country.name}
                      </Link>
                      <span className={t.sub}>{country.currency}</span>
                    </td>
                    <td className={t.num}>{formatNumber(country.headcount)}</td>
                    <td className={t.num}>{money(country.local.min)}</td>
                    <td className={`${t.num} ${t.strong}`}>{money(country.local.average)}</td>
                    <td className={t.num}>{money(country.local.median)}</td>
                    <td className={t.num}>{money(country.local.max)}</td>
                    <td className={t.num}>{compact(country.payroll_usd)}</td>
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
