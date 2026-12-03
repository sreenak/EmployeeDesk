"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCountryInsights, useMeta } from "@/lib/queries";
import { countryInSentence, formatMoney, formatNumber } from "@/lib/format";
import { BandLadder } from "@/components/charts/PayBand";
import { Histogram } from "@/components/charts/Histogram";
import { SelectField } from "@/components/ui/controls";
import { ErrorState, Fig, Loading, PageHeader, Section } from "@/components/ui/layout";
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
        eyebrow={<Link href="/">Overview</Link>}
        title={country.name}
        lede={
          summary.headcount === 0 ? (
            <>Nobody is employed in {where} yet.</>
          ) : (
            <>
              <Fig>{formatNumber(summary.headcount)}</Fig> people in {where} are paid between{" "}
              <Fig>{money(summary.min)}</Fig> and <Fig>{money(summary.max)}</Fig> a year. The average is{" "}
              <Fig>{money(summary.average)}</Fig>; half earn less than <Fig>{money(summary.median)}</Fig>.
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
          <Section title={`Salaries in ${where}`} description={`Annual gross pay in ${country.currency}.`}>
            <dl className={styles.figures}>
              <div>
                <dt>Minimum</dt>
                <dd>{money(summary.min)}</dd>
              </div>
              <div>
                <dt>Average</dt>
                <dd>{money(summary.average)}</dd>
              </div>
              <div>
                <dt>Median</dt>
                <dd>{money(summary.median)}</dd>
              </div>
              <div>
                <dt>Maximum</dt>
                <dd>{money(summary.max)}</dd>
              </div>
            </dl>
            <Histogram buckets={data.distribution} currency={country.currency} median={summary.median} />
          </Section>

          <Section
            title="Average salary for a job title"
            description={`Pick a job title to see what people in that role earn in ${where}.`}
          >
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
                <p className={styles.answer} aria-live="polite">
                  <Fig>{formatNumber(selected.headcount)}</Fig> {selected.name}
                  {selected.headcount === 1 ? "" : "s"} in {where} earn <Fig>{money(selected.average)}</Fig> on
                  average. The middle half earn between <Fig>{money(selected.p25)}</Fig> and{" "}
                  <Fig>{money(selected.p75)}</Fig>.
                </p>
                <BandLadder
                  currency={country.currency}
                  valueLabel="Average"
                  rows={[
                    {
                      key: selected.name,
                      label: selected.name,
                      detail: `${formatNumber(selected.headcount)} people`,
                      band: selected,
                      value: selected.average,
                      href: `/employees?country=${country.code}&job_title=${encodeURIComponent(selected.name)}`,
                    },
                  ]}
                />
              </>
            )}
          </Section>

          <Section
            title="Pay bands by job title"
            description="Highest median first. Select a role to see the people in it."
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
