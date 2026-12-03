"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDeleteEmployee, useEmployee, useMeta, useUpdateEmployee } from "@/lib/queries";
import {
  countryInSentence,
  describeCompaRatio,
  EMPLOYMENT_LABELS,
  formatDate,
  formatMoney,
  formatNumber,
  yearsSince,
} from "@/lib/format";
import { BandLadder } from "@/components/charts/PayBand";
import { Button, Callout } from "@/components/ui/controls";
import { ErrorState, Fig, Loading, Modal, PageHeader, Section } from "@/components/ui/layout";
import { ApiError } from "@/lib/api";
import { EmployeeForm } from "./EmployeeForm";
import styles from "./employees.module.css";

export function EmployeeDetailView({ id }: { id: string }) {
  const router = useRouter();
  const justCreated = useSearchParams().get("created") === "1";
  const { data, error, isPending, refetch } = useEmployee(id);
  const meta = useMeta();
  const update = useUpdateEmployee(Number(id));
  const remove = useDeleteEmployee();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [saved, setSaved] = useState(false);

  if (isPending) return <Loading />;
  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <PageHeader
          eyebrow={<Link href="/employees">Employees</Link>}
          title="Employee not found"
          lede="They may have been deleted. Go back to the employee list to find someone else."
        />
      );
    }
    return <ErrorState error={error} onRetry={() => refetch()} />;
  }

  const e = data.data;
  const position = data.pay_position;
  const money = (v: number | null) => formatMoney(v, e.currency);
  const years = yearsSince(e.hired_on);
  const ratio = position.compa_ratio;
  const tone = ratio !== null && ratio < 0.8 ? "low" : ratio !== null && ratio > 1.2 ? "high" : undefined;

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/employees">Employees</Link>}
        title={e.full_name}
        lede={
          <>
            {e.job_title} in {e.department}, {e.country_name}. Joined {formatDate(e.hired_on)}
            {years > 0 ? ` (${years} year${years === 1 ? "" : "s"} ago)` : ""}.
          </>
        }
        actions={
          <>
            <Button variant="secondary" onPress={() => setEditing(true)} isDisabled={!meta.data}>
              Edit
            </Button>
            <Button variant="secondary" onPress={() => setConfirmingDelete(true)}>
              Delete
            </Button>
          </>
        }
      />

      {justCreated && !saved && <Callout tone="success">Employee added.</Callout>}
      {saved && <Callout tone="success">Changes saved.</Callout>}

      <Section title="Pay">
        <p className={styles.salary}>
          {money(e.salary)} a year
          {e.currency !== "USD" && <span className={styles.salaryUsd}>about {formatMoney(e.salary_usd, "USD")}</span>}
        </p>
        <p className={styles.position}>
          {position.peers.headcount <= 1 ? (
            <>
              Nobody else is a {e.job_title} in {countryInSentence(e.country_name)}, so there is no peer group to compare with yet.
            </>
          ) : (
            <>
              <Fig tone={tone}>{describeCompaRatio(ratio)}</Fig> for {formatNumber(position.peers.headcount)}{" "}
              {e.job_title}s in {countryInSentence(e.country_name)} (compa-ratio {ratio?.toFixed(2)}). Paid more than{" "}
              <Fig>{position.percentile}%</Fig> of them.
            </>
          )}
        </p>
        {position.peers.headcount > 1 && (
          <BandLadder
            currency={e.currency}
            marker={e.salary}
            markerLabel={e.full_name}
            rows={[
              {
                key: "peers",
                label: `${e.job_title}s`,
                detail: `in ${countryInSentence(e.country_name)}`,
                band: position.peers,
                href: `/employees?country=${e.country_code}&job_title=${encodeURIComponent(e.job_title)}`,
              },
            ]}
          />
        )}
        {!position.reliable && position.peers.headcount > 1 && (
          <p className={styles.note}>
            Fewer than 5 peers, so treat this comparison as indicative; the pay review ignores groups this small.
          </p>
        )}
      </Section>

      <Section title="Details">
        <dl className={styles.facts}>
          <dt>Employee code</dt>
          <dd>{e.employee_code}</dd>
          <dt>Work email</dt>
          <dd>
            <a href={`mailto:${e.email}`}>{e.email}</a>
          </dd>
          <dt>Job title</dt>
          <dd>{e.job_title}</dd>
          <dt>Department</dt>
          <dd>{e.department}</dd>
          <dt>Country</dt>
          <dd>
            <Link href={`/countries/${e.country_code}`}>{e.country_name}</Link> (paid in {e.currency})
          </dd>
          <dt>Employment type</dt>
          <dd>{EMPLOYMENT_LABELS[e.employment_type] ?? e.employment_type}</dd>
          <dt>Hire date</dt>
          <dd>{formatDate(e.hired_on)}</dd>
          <dt>Last updated</dt>
          <dd>{formatDate(e.updated_at)}</dd>
        </dl>
      </Section>

      {meta.data && (
        <Modal title={`Edit ${e.full_name}`} isOpen={editing} onOpenChange={setEditing}>
          {(close) => (
            <EmployeeForm
              meta={meta.data}
              initial={e}
              submitLabel="Save changes"
              onCancel={close}
              onSubmit={async (values) => {
                await update.mutateAsync(values);
                setSaved(true);
                close();
              }}
            />
          )}
        </Modal>
      )}

      <Modal title={`Delete ${e.full_name}?`} isOpen={confirmingDelete} onOpenChange={setConfirmingDelete} size="sm">
        {(close) => (
          <>
            <p className={styles.confirmText}>
              This permanently removes {e.full_name} ({e.employee_code}) and their salary from every report. This
              can&apos;t be undone.
            </p>
            {remove.error && <Callout tone="error">{remove.error.message}</Callout>}
            <div className={styles.confirmActions}>
              <Button variant="quiet" onPress={close}>
                Keep employee
              </Button>
              <Button
                variant="danger"
                isDisabled={remove.isPending}
                onPress={async () => {
                  await remove.mutateAsync(e.id);
                  close();
                  router.push("/employees");
                }}
              >
                {remove.isPending ? "Deleting…" : "Delete employee"}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
