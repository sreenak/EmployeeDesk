"use client";

import Link from "next/link";
import { useState } from "react";
import { useMeta, usePayReview } from "@/lib/queries";
import { describeCompaRatio, formatMoney, formatNumber } from "@/lib/format";
import { ArrowDownRight, ArrowUpRight, UsersRound } from "lucide-react";
import { Button, SelectField } from "@/components/ui/controls";
import { Avatar, StatCard, StatRow } from "@/components/ui/data";
import { ErrorState, Loading, PageHeader, Section } from "@/components/ui/layout";
import t from "@/components/table/table.module.css";
import styles from "./insights.module.css";

type Direction = "below" | "above" | "";
const PAGE = 25;

/** Compa-ratio drawn around 1.0: left of centre = below peers, right = above. */
export function CompaBar({ ratio }: { ratio: number }) {
  const offset = Math.max(-0.5, Math.min(0.5, ratio - 1)); // clamp to ±50%
  const width = Math.abs(offset) * 100;
  const left = offset < 0 ? 50 - width : 50;
  return (
    <span className={styles.compaBar} aria-hidden="true">
      <span className={styles.compaCentre} />
      <span
        className={`${styles.compaFill} ${offset < 0 ? styles.compaLow : styles.compaHigh}`}
        style={{ left: `${left}%`, width: `${width}%` }}
      />
    </span>
  );
}

export function PayReviewView() {
  const [direction, setDirection] = useState<Direction>("below");
  const [country, setCountry] = useState<string>("all");
  const [limit, setLimit] = useState(PAGE);
  const meta = useMeta();
  const { data, error, isPending, isFetching, refetch } = usePayReview({
    direction: direction || undefined,
    country: country === "all" ? undefined : country,
    limit,
  });
  const matching =
    data && (direction === "below" ? data.counts.below : direction === "above" ? data.counts.above : data.counts.below + data.counts.above);

  return (
    <>
      <PageHeader
        title="Pay review"
        lede="People paid far from colleagues with the same job title in the same country. Underpaid people are a retention and fairness risk; overpaid ones are worth checking too."
      />

      {data && (
        <StatRow>
          <StatCard icon={ArrowDownRight} tone="low" label="Paid 20%+ below peers" value={formatNumber(data.counts.below)} hint="Compa-ratio under 0.80" />
          <StatCard icon={ArrowUpRight} tone="high" label="Paid 20%+ above peers" value={formatNumber(data.counts.above)} hint="Compa-ratio over 1.20" />
          <StatCard icon={UsersRound} label="Peer group rule" value={`${data.thresholds.min_peers}+ people`} hint="Same job title, same country" />
        </StatRow>
      )}

      <Section
        title="People to review"
        description="Sorted by how far they are from their peer median. Compa-ratio = salary ÷ peer median."
        actions={
          <div className={styles.toolbar}>
            <div className={styles.toggle} role="group" aria-label="Show">
              {(
                [
                  ["below", "Paid below peers"],
                  ["above", "Paid above peers"],
                  ["", "Both"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={direction === value}
                  onClick={() => {
                    setDirection(value);
                    setLimit(PAGE);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {meta.data && (
              <SelectField
                label="Country"
                options={[{ id: "all", name: "All countries" }, ...meta.data.countries.map((c) => ({ id: c.code, name: c.name }))]}
                value={country}
                onChange={(v) => {
                  setCountry(v ?? "all");
                  setLimit(PAGE);
                }}
              />
            )}
          </div>
        }
      >
        {isPending ? (
          <Loading />
        ) : error ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : (
          <div className={t.wrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Employee</th>
                  <th scope="col">Job title</th>
                  <th scope="col">Country</th>
                  <th scope="col" className={t.num}>Salary</th>
                  <th scope="col" className={t.num}>Peer median</th>
                  <th scope="col" className={t.num}>Compared with peers</th>
                </tr>
              </thead>
              <tbody>
                {data.employees.length === 0 ? (
                  <tr>
                    <td colSpan={6} className={t.empty}>
                      Nobody here is more than 20% from their peer median.
                    </td>
                  </tr>
                ) : (
                  data.employees.map((e) => (
                    <tr key={e.id}>
                      <td>
                        <span className={t.person}>
                          <Avatar name={e.full_name} size="sm" />
                          <span>
                            <Link href={`/employees/${e.id}`} className={t.rowLink}>
                              {e.full_name}
                            </Link>
                            <span className={t.sub}>{e.employee_code}</span>
                          </span>
                        </span>
                      </td>
                      <td>{e.job_title}</td>
                      <td>{e.country_name}</td>
                      <td className={`${t.num} ${t.strong}`}>{formatMoney(e.salary, e.currency)}</td>
                      <td className={t.num}>
                        {formatMoney(e.peer_median, e.currency)}
                        <span className={t.sub}>{e.peers} peers</span>
                      </td>
                      <td className={t.num}>
                        <span className={styles.compa}>
                          {describeCompaRatio(e.compa_ratio).replace(" the peer median", "")}
                          <CompaBar ratio={e.compa_ratio} />
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {matching !== undefined && data.employees.length < matching && (
              <div style={{ display: "flex", justifyContent: "center", paddingTop: 16 }}>
                <Button variant="secondary" isDisabled={isFetching} onPress={() => setLimit((n) => Math.min(n + PAGE, 500))}>
                  {isFetching ? "Loading…" : `Show more (${formatNumber(data.employees.length)} of ${formatNumber(matching)})`}
                </Button>
              </div>
            )}
          </div>
        )}
      </Section>
    </>
  );
}
