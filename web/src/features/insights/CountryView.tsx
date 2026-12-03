"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Calculator, TrendingUp, Users } from "lucide-react";
import { useCountryInsights, useMeta } from "@/lib/queries";
import { countryInSentence, formatMoney, formatNumber } from "@/lib/format";
import { BandLadder } from "@/components/charts/PayBand";
import { Histogram } from "@/components/charts/Histogram";
import { SelectField } from "@/components/ui/controls";
import { StatCard, StatRow } from "@/components/ui/data";
import { ErrorState, Fig, Grid, Loading, PageHeader, Section } from "@/components/ui/layout";
import t from "@/components/table/table.module.css";
import styles from "./insights.module.css";

export function CountryView({ code }: { code: string }) {
  const router = useRouter();
  const [chosenTitle, setChosenTitle] = useState<string | null>(null);
  const meta = useMeta();
  // Until the user picks one, answer for the role most people in the country hold.
  const base = useCountryInsights(code.toUpperCase());
  const mostCommon = base.data && [...base.data.by_job_title].sort((a, b) => b.headcount - a.headcount)[0]?.name;
  const jobTitle = chosenTitle ?? mostCommon ?? null;
  const { data, error, isPending, refetch } = useCountryInsights(code.toUpperCase(), jobTitle ?? undefined);

  if (isPending) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const { country, summary } = data;
  const where = countryInSentence(country.name);
  const money = (v: number | null) => formatMoney(v, country.currency);
  const titles = data.by_job_title.map((r) => r.name).sort();
  const selected = data.job_title;

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/countries">Countries</Link>}
        title={country.name}
        lede={
          summary.headcount === 0 ? (
            <>Nobody is employed in {where} yet.</>
          ) : (
            <>
              <Fig>{formatNumber(summary.headcount)}</Fig> people, paid in {country.currency}. Half earn less than{" "}
              <Fig>{money(summary.median)}</Fig> a year.
            </>
          )
        }
        actions={
          meta.data && (
            <SelectField
              label="Country"
              className={styles.picker}
              options={meta.data.countries.map((c) => ({ id: c.code, name: c.name }))}
              value={country.code}
              onChange={(v) => v && router.push(`/countries/${v}`)}
            />
          )
        }
      />

      {summary.headcount > 0 && (
        <>
          <StatRow>
            <StatCard icon={Users} tone="accent" label="Employees" value={formatNumber(summary.headcount)} hint={`${data.by_job_title.length} job titles`} />
            <StatCard icon={ArrowDownRight} label="Minimum salary" value={money(summary.min)} hint="Lowest annual salary" />
            <StatCard icon={Calculator} tone="accent" label="Average salary" value={money(summary.average)} hint={`Median ${money(summary.median)}`} />
            <StatCard icon={ArrowUpRight} label="Maximum salary" value={money(summary.max)} hint="Highest annual salary" />
          </StatRow>

          <Grid layout="halves">
            <Section title="Average salary for a job title" description={`What people in one role earn in ${where}.`}>
              <SelectField
                label="Job title"
                className={styles.picker}
                options={titles.map((name) => ({ id: name, name }))}
                value={jobTitle}
                onChange={setChosenTitle}
                placeholder="Choose a job title"
              />
              {selected && selected.headcount > 0 && (
                <>
                  <div className={styles.answerFigure} aria-live="polite">
                    <span className={styles.answerValue}>{money(selected.average)}</span>
                    <span className={styles.answerLabel}>
                      average for {formatNumber(selected.headcount)} {selected.name}
                      {selected.headcount === 1 ? "" : "s"}
                    </span>
                  </div>
                  <dl className={styles.miniStats}>
                    <div>
                      <dt>Minimum</dt>
                      <dd>{money(selected.min)}</dd>
                    </div>
                    <div>
                      <dt>Median</dt>
                      <dd>{money(selected.median)}</dd>
                    </div>
                    <div>
                      <dt>Maximum</dt>
                      <dd>{money(selected.max)}</dd>
                    </div>
                  </dl>
                  <Link
                    className={styles.inlineLink}
                    href={`/employees?country=${country.code}&job_title=${encodeURIComponent(selected.name)}`}
                  >
                    View these {formatNumber(selected.headcount)} people
                  </Link>
                </>
              )}
            </Section>

            <Section title="Salary distribution" description={`How many people earn each range, in ${country.currency}.`}>
              <Histogram buckets={data.distribution} currency={country.currency} median={summary.median} />
            </Section>
          </Grid>

          <Section
            title="Pay bands by job title"
            description="Highest median first. Select a role to see the people in it."
            actions={
              <span className={styles.sectionNote}>
                <TrendingUp size={15} aria-hidden="true" /> {country.currency}
              </span>
            }
          >
            <BandLadder
              currency={country.currency}
              rows={data.by_job_title.map((r) => ({
                key: r.name,
                label: r.name,
                detail: `${formatNumber(r.headcount)} people, average ${formatMoney(r.average, country.currency, { compact: true })}`,
                band: r,
                href: `/employees?country=${country.code}&job_title=${encodeURIComponent(r.name)}`,
              }))}
            />
          </Section>

          <Section title="By department">
            <div className={t.wrap}>
              <table className={t.table}>
                <thead>
                  <tr>
                    <th scope="col">Department</th>
                    <th scope="col" className={t.num}>People</th>
                    <th scope="col" className={t.num}>Minimum</th>
                    <th scope="col" className={t.num}>Average</th>
                    <th scope="col" className={t.num}>Median</th>
                    <th scope="col" className={t.num}>Maximum</th>
                  </tr>
                </thead>
                <tbody>
                  {data.by_department.map((d) => (
                    <tr key={d.name}>
                      <td className={t.strong}>{d.name}</td>
                      <td className={t.num}>{formatNumber(d.headcount)}</td>
                      <td className={t.num}>{money(d.min)}</td>
                      <td className={`${t.num} ${t.strong}`}>{money(d.average)}</td>
                      <td className={t.num}>{money(d.median)}</td>
                      <td className={t.num}>{money(d.max)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>
      )}
    </>
  );
}
