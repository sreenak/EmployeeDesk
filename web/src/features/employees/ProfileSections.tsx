"use client";

import Link from "next/link";
import type { EmployeeDetail } from "@/lib/types";
import { formatMoney, formatMonth, formatNumber, formatPercent } from "@/lib/format";
import { Avatar } from "@/components/ui/data";
import { Section } from "@/components/ui/layout";
import styles from "./profile.module.css";

const LEAVE_COLOURS = { paid: "var(--cat-2)", sick: "var(--cat-3)", unpaid: "var(--cat-4)" } as const;

/** Target pay for the year, and what last month's attendance means for this month's pay. */
export function PayBreakdown({ detail }: { detail: EmployeeDetail }) {
  const e = detail.data;
  const pay = detail.compensation;
  const money = (v: number) => formatMoney(v, e.currency);
  const latest = detail.attendance.months.at(-1);

  return (
    <Section title="Pay breakdown" description={`Per year, in ${e.currency}. Gross amounts, before tax.`}>
      <table className={styles.ledger}>
        <tbody>
          <tr>
            <th scope="row">Base salary</th>
            <td>{money(pay.base)}</td>
          </tr>
          <tr>
            <th scope="row">Allowances</th>
            <td>{money(pay.allowances)}</td>
          </tr>
          <tr>
            <th scope="row">
              Target bonus <span>{e.bonus_target_percent}% of base</span>
            </th>
            <td>{money(pay.bonus_target)}</td>
          </tr>
          <tr className={styles.total}>
            <th scope="row">Total target pay</th>
            <td>{money(pay.total_target)}</td>
          </tr>
        </tbody>
      </table>

      {latest && (
        <>
          <h3 className={styles.subhead}>{formatMonth(latest.month, true)} pay</h3>
          <table className={styles.ledger}>
            <tbody>
              <tr>
                <th scope="row">
                  Monthly fixed pay <span>(base + allowances) ÷ 12</span>
                </th>
                <td>{money(latest.gross)}</td>
              </tr>
              <tr>
                <th scope="row">
                  Unpaid leave deduction{" "}
                  <span>
                    {latest.unpaid_leave_days} day{latest.unpaid_leave_days === 1 ? "" : "s"} of{" "}
                    {latest.working_days} working days
                  </span>
                </th>
                <td className={latest.loss_of_pay > 0 ? styles.deduction : undefined}>
                  {latest.loss_of_pay > 0 ? `−${money(latest.loss_of_pay)}` : money(0)}
                </td>
              </tr>
              <tr className={styles.total}>
                <th scope="row">Payable before tax</th>
                <td>{money(latest.payable)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
    </Section>
  );
}

/** Leave balance for the year and days off month by month. */
export function LeaveAndAttendance({ detail }: { detail: EmployeeDetail }) {
  const { leave, attendance } = detail;
  const months = attendance.months;
  const used = leave.entitlement > 0 ? Math.min(100, (100 * leave.taken) / leave.entitlement) : 0;
  const maxOff = Math.max(4, ...months.map((m) => m.paid_leave_days + m.sick_leave_days + m.unpaid_leave_days));

  return (
    <Section title="Leave and attendance" description={`Leave, sick and unpaid days for ${leave.year}; attendance over the last ${months.length} months.`}>
      {leave.entitlement > 0 ? (
        <div className={styles.balance}>
          <div className={styles.balanceHead}>
            <span>
              <strong>{leave.balance}</strong> of {leave.entitlement} days paid leave left
            </span>
            <span className={styles.muted}>{leave.taken} taken</span>
          </div>
          <div className={styles.meter} role="img" aria-label={`${leave.taken} of ${leave.entitlement} days of paid leave taken`}>
            <span style={{ width: `${used}%` }} />
          </div>
        </div>
      ) : (
        <p className={styles.muted}>Contractors have no paid leave; any time off is unpaid.</p>
      )}

      <dl className={styles.stats}>
        <div>
          <dt>Attendance</dt>
          <dd>{formatPercent(attendance.summary.attendance_rate)}</dd>
        </div>
        <div>
          <dt>Sick days</dt>
          <dd>{formatNumber(leave.sick_days)}</dd>
        </div>
        <div>
          <dt>Unpaid days</dt>
          <dd>{formatNumber(leave.unpaid_days)}</dd>
        </div>
      </dl>

      {months.length === 0 ? (
        <p className={styles.muted}>No attendance recorded yet. It starts with their first full month.</p>
      ) : (
        <figure className={styles.months}>
          <figcaption className={styles.subhead}>Days off each month</figcaption>
          <ol className={styles.columns} aria-label="Days off each month">
            {months.map((m) => {
              const off = m.paid_leave_days + m.sick_leave_days + m.unpaid_leave_days;
              const label = `${formatMonth(m.month, true)}: ${m.present_days} of ${m.working_days} days present; ${m.paid_leave_days} paid, ${m.sick_leave_days} sick, ${m.unpaid_leave_days} unpaid`;
              return (
                <li key={m.month} title={label} aria-label={label}>
                  <span className={styles.stack} style={{ height: `${(100 * off) / maxOff}%` }}>
                    {(["unpaid", "sick", "paid"] as const).map((kind) => {
                      const days = m[`${kind}_leave_days`];
                      return days > 0 ? (
                        <span key={kind} style={{ flexGrow: days, background: LEAVE_COLOURS[kind] }} />
                      ) : null;
                    })}
                  </span>
                  <span className={styles.count}>{off || ""}</span>
                  <span className={styles.month}>{formatMonth(m.month).slice(0, 1)}</span>
                </li>
              );
            })}
          </ol>
          <ul className={styles.legend}>
            <li>
              <span style={{ background: LEAVE_COLOURS.paid }} /> Paid leave
            </li>
            <li>
              <span style={{ background: LEAVE_COLOURS.sick }} /> Sick
            </li>
            <li>
              <span style={{ background: LEAVE_COLOURS.unpaid }} /> Unpaid (deducted from pay)
            </li>
          </ul>
        </figure>
      )}
    </Section>
  );
}

/** Who they report to and who reports to them. */
export function ReportingLine({ detail }: { detail: EmployeeDetail }) {
  const { manager, direct_reports: reports, data: e } = detail;
  return (
    <Section title="Reporting line">
      <h3 className={styles.subheadTop}>Reports to</h3>
      {manager ? (
        <PersonRow person={manager} />
      ) : (
        <p className={styles.muted}>Nobody: {e.full_name.split(" ")[0]} heads their team.</p>
      )}

      <h3 className={styles.subhead}>
        Direct reports <span className={styles.muted}>{formatNumber(reports.total)}</span>
      </h3>
      {reports.total === 0 ? (
        <p className={styles.muted}>No one reports to {e.full_name.split(" ")[0]}.</p>
      ) : (
        <>
          <ul className={styles.people}>
            {reports.people.map((p) => (
              <li key={p.id}>
                <PersonRow person={p} />
              </li>
            ))}
          </ul>
          {reports.total > reports.people.length && (
            <Link href={`/employees?manager_id=${e.id}`} className={styles.more}>
              See all {formatNumber(reports.total)} direct reports
            </Link>
          )}
        </>
      )}
    </Section>
  );
}

function PersonRow({ person }: { person: { id: number; full_name: string; job_title: string; employee_code: string } }) {
  return (
    <div className={styles.person}>
      <Avatar name={person.full_name} size="sm" />
      <span className={styles.personText}>
        <Link href={`/employees/${person.id}`}>{person.full_name}</Link>
        <span className={styles.muted}>
          {person.job_title}, {person.employee_code}
        </span>
      </span>
    </div>
  );
}
