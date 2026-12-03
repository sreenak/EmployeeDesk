"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMeta, useRoleComparison } from "@/lib/queries";
import { countryInSentence, formatMoney, formatNumber } from "@/lib/format";
import { BandLadder } from "@/components/charts/PayBand";
import { ArrowDownRight, ArrowUpRight, Users } from "lucide-react";
import { SelectField } from "@/components/ui/controls";
import { StatCard, StatRow } from "@/components/ui/data";
import { ErrorState, Fig, Loading, PageHeader, Section } from "@/components/ui/layout";
import t from "@/components/table/table.module.css";
import styles from "./insights.module.css";

const DEFAULT_ROLE = "Software Engineer";

export function RolesView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const meta = useMeta();
  const titles = meta.data?.job_titles.map((j) => j.name) ?? [];
  const jobTitle = params.get("job_title") ?? (titles.includes(DEFAULT_ROLE) ? DEFAULT_ROLE : titles[0] ?? "");
  const { data, error, isPending, refetch } = useRoleComparison(jobTitle);

  const top = data?.countries[0];
  const bottom = data?.countries[data.countries.length - 1];

  return (
    <>
      <PageHeader
        title="Compare roles across countries"
        lede={
          data && top && bottom && top !== bottom ? (
            <>
              A {data.job_title} in {countryInSentence(top.name)} has a median of <Fig>{formatMoney(top.usd.median, "USD")}</Fig>; in{" "}
              {countryInSentence(bottom.name)} it is <Fig>{formatMoney(bottom.usd.median, "USD")}</Fig>. Useful for hiring location and
              relocation decisions.
            </>
          ) : (
            "See what one job pays in every country, side by side in US dollars."
          )
        }
        actions={
          meta.data && (
            <SelectField
              label="Job title"
              className={styles.picker}
              options={titles.map((name) => ({ id: name, name }))}
              value={jobTitle || null}
              onChange={(v) => v && router.replace(`${pathname}?job_title=${encodeURIComponent(v)}`, { scroll: false })}
            />
          )
        }
      />

      {!jobTitle || meta.isPending || isPending ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          {top && bottom && (
            <StatRow>
              <StatCard icon={Users} tone="accent" label={`${data.job_title}s`} value={formatNumber(data.headcount)} hint={`In ${data.countries.length} countries`} />
              <StatCard icon={ArrowUpRight} label="Highest median" value={formatMoney(top.usd.median, "USD")} hint={top.name} />
              <StatCard icon={ArrowDownRight} label="Lowest median" value={formatMoney(bottom.usd.median, "USD")} hint={bottom.name} />
            </StatRow>
          )}
          <Section
            title={`${data.job_title}: pay bands in US dollars`}
            description={`${formatNumber(data.headcount)} people. Converted at fixed reference rates; highest median first.`}
          >
            <BandLadder
              currency="USD"
              rows={data.countries.map((c) => ({
                key: c.code,
                label: c.name,
                detail: `${formatNumber(c.headcount)} people`,
                band: c.usd,
                href: `/employees?country=${c.code}&job_title=${encodeURIComponent(data.job_title)}`,
              }))}
            />
          </Section>
          <Section title="In local currency">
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
                  </tr>
                </thead>
                <tbody>
                  {data.countries.map((c) => (
                    <tr key={c.code}>
                      <td className={t.strong}>{c.name}</td>
                      <td className={t.num}>{formatNumber(c.headcount)}</td>
                      <td className={t.num}>{formatMoney(c.local.min, c.currency)}</td>
                      <td className={`${t.num} ${t.strong}`}>{formatMoney(c.local.average, c.currency)}</td>
                      <td className={t.num}>{formatMoney(c.local.median, c.currency)}</td>
                      <td className={t.num}>{formatMoney(c.local.max, c.currency)}</td>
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
