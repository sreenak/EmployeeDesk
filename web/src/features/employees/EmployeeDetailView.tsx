"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Briefcase, Building2, CalendarDays, Hash, Laptop, Mail, MapPin, Pencil, Trash2, UserRound } from "lucide-react";
import { useDeleteEmployee, useEmployee, useMeta, useUpdateEmployee } from "@/lib/queries";
import {
  countryInSentence,
  describeCompaRatio,
  EMPLOYMENT_LABELS,
  WORK_MODE_LABELS,
  formatDate,
  formatMoney,
  formatNumber,
  yearsSince,
} from "@/lib/format";
import { BandLadder } from "@/components/charts/PayBand";
import { Button, Callout } from "@/components/ui/controls";
import { Avatar, Chip } from "@/components/ui/data";
import { ErrorState, Grid, Loading, Modal, PageHeader, Section } from "@/components/ui/layout";
import { ApiError } from "@/lib/api";
import { EmployeeForm } from "./EmployeeForm";
import { LeaveAndAttendance, PayBreakdown, ReportingLine } from "./ProfileSections";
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
  const tone = ratio === null ? "neutral" : ratio < 0.8 ? "low" : ratio > 1.2 ? "high" : "ok";
  const where = countryInSentence(e.country_name);

  return (
    <>
      <div className={styles.crumb}>
        <Link href="/employees">Employees</Link>
      </div>

      <section className={styles.profile}>
        <Avatar name={e.full_name} size="lg" />
        <div className={styles.profileText}>
          <h1 className={styles.profileName}>{e.full_name}</h1>
          <p className={styles.profileRole}>
            {e.job_title}, {e.department}
          </p>
          <div className={styles.chips}>
            <Chip>
              <MapPin size={12} aria-hidden="true" /> {e.country_name}
            </Chip>
            <Chip>{EMPLOYMENT_LABELS[e.employment_type] ?? e.employment_type}</Chip>
            <Chip>
              <Laptop size={12} aria-hidden="true" /> {WORK_MODE_LABELS[e.work_mode] ?? e.work_mode}
            </Chip>
            <Chip>
              <CalendarDays size={12} aria-hidden="true" /> {years > 0 ? `${years} year${years === 1 ? "" : "s"}` : "New joiner"}
            </Chip>
          </div>
        </div>
        <div className={styles.profileActions}>
          <Button variant="secondary" onPress={() => setEditing(true)} isDisabled={!meta.data}>
            <Pencil size={15} aria-hidden="true" /> Edit
          </Button>
          <Button variant="secondary" onPress={() => setConfirmingDelete(true)}>
            <Trash2 size={15} aria-hidden="true" /> Delete
          </Button>
        </div>
      </section>

      {justCreated && !saved && <Callout tone="success">Employee added.</Callout>}
      {saved && <Callout tone="success">Changes saved.</Callout>}

      <Grid layout="main_side">
        <Section title="Pay position">
          <div className={styles.payHead}>
            <div>
              <p className={styles.salary}>{money(e.salary)}</p>
              <p className={styles.salaryCaption}>
                Annual base salary
                {e.currency !== "USD" && <> (about {formatMoney(e.salary_usd, "USD")})</>}
              </p>
            </div>
            {position.peers.headcount > 1 && ratio !== null && (
              <div className={styles.compaBox}>
                <Chip tone={tone}>{describeCompaRatio(ratio)}</Chip>
                <span className={styles.compaValue}>Compa-ratio {ratio.toFixed(2)}</span>
              </div>
            )}
          </div>

          {position.peers.headcount <= 1 ? (
            <p className={styles.position}>
              Nobody else is a {e.job_title} in {where}, so there is no peer group to compare with yet.
            </p>
          ) : (
            <>
              <p className={styles.position}>
                Compared with {formatNumber(position.peers.headcount)} {e.job_title}s in {where}: paid more than{" "}
                <strong>{position.percentile}%</strong> of them. Their median is <strong>{money(position.peers.median)}</strong>.
              </p>
              <BandLadder
                currency={e.currency}
                marker={e.salary}
                markerLabel={e.full_name}
                tickCount={2}
                rows={[
                  {
                    key: "peers",
                    label: `${e.job_title}s`,
                    detail: `in ${where}`,
                    band: position.peers,
                    href: `/employees?country=${e.country_code}&job_title=${encodeURIComponent(e.job_title)}`,
                  },
                ]}
              />
              {!position.reliable && (
                <p className={styles.note}>
                  Fewer than 5 peers, so treat this comparison as indicative; the pay review ignores groups this small.
                </p>
              )}
            </>
          )}
        </Section>

        <Section title="Details">
          <dl className={styles.details}>
            <div>
              <dt>
                <Hash size={15} aria-hidden="true" /> Employee code
              </dt>
              <dd>{e.employee_code}</dd>
            </div>
            <div>
              <dt>
                <Mail size={15} aria-hidden="true" /> Work email
              </dt>
              <dd>
                <a href={`mailto:${e.email}`}>{e.email}</a>
              </dd>
            </div>
            <div>
              <dt>
                <Briefcase size={15} aria-hidden="true" /> Job title
              </dt>
              <dd>{e.job_title}</dd>
            </div>
            <div>
              <dt>
                <Building2 size={15} aria-hidden="true" /> Department
              </dt>
              <dd>{e.department}</dd>
            </div>
            <div>
              <dt>
                <MapPin size={15} aria-hidden="true" /> Country
              </dt>
              <dd>
                <Link href={`/countries/${e.country_code}`}>{e.country_name}</Link>, paid in {e.currency}
              </dd>
            </div>
            <div>
              <dt>
                <UserRound size={15} aria-hidden="true" /> Employment
              </dt>
              <dd>
                {EMPLOYMENT_LABELS[e.employment_type] ?? e.employment_type},{" "}
                {(WORK_MODE_LABELS[e.work_mode] ?? e.work_mode).toLowerCase()}
              </dd>
            </div>
            <div>
              <dt>
                <CalendarDays size={15} aria-hidden="true" /> Hire date
              </dt>
              <dd>{formatDate(e.hired_on)}</dd>
            </div>
          </dl>
          <p className={styles.note}>Last updated {formatDate(e.updated_at)}</p>
        </Section>
      </Grid>

      <Grid layout="thirds">
        <PayBreakdown detail={data} />
        <LeaveAndAttendance detail={data} />
        <ReportingLine detail={data} />
      </Grid>

      {meta.data && (
        <Modal title={`Edit ${e.full_name}`} isOpen={editing} onOpenChange={setEditing}>
          {(close) => (
            <EmployeeForm
              meta={meta.data}
              initial={e}
              initialManager={data.manager}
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
              {data.direct_reports.total > 0 && (
                <>
                  {" "}
                  {formatNumber(data.direct_reports.total)}{" "}
                  {data.direct_reports.total === 1 ? "person reports" : "people report"} to them and will be left
                  without a manager.
                </>
              )}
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
