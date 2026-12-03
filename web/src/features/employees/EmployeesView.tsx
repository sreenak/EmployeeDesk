"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { EmployeeQuery } from "@/lib/api";
import { useCreateEmployee, useEmployee, useEmployees, useMeta } from "@/lib/queries";
import { formatDate, formatMoney, formatNumber, WORK_MODE_LABELS } from "@/lib/format";
import { UserPlus } from "lucide-react";
import { Button, SearchField, SelectField } from "@/components/ui/controls";
import { Avatar, Chip } from "@/components/ui/data";
import { ErrorState, Loading, Modal, PageHeader, Section } from "@/components/ui/layout";
import t from "@/components/table/table.module.css";
import { EmployeeForm } from "./EmployeeForm";
import styles from "./employees.module.css";

const ALL = "all";
const PER_PAGE = 25;

const COLUMNS = [
  { key: "full_name", label: "Employee" },
  { key: "job_title", label: "Job title" },
  { key: "country_code", label: "Country" },
  { key: "salary", label: "Annual salary", numeric: true },
  { key: "hired_on", label: "Hired", numeric: true },
] as const;

/** Shown when the list is narrowed to one manager's direct reports. */
function ManagerFilterNote({ id, onClear }: { id: string; onClear: () => void }) {
  const manager = useEmployee(id);
  return (
    <p className={styles.filterNote}>
      Showing the direct reports of{" "}
      {manager.data ? <Link href={`/employees/${id}`}>{manager.data.data.full_name}</Link> : "one manager"}.{" "}
      <button type="button" onClick={onClear} className={styles.linkButton}>
        Show everyone
      </button>
    </p>
  );
}

/** Reads list state from the URL so filtered views can be shared and bookmarked. */
function useListState() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const query: EmployeeQuery = {
    q: params.get("q") ?? "",
    country: params.get("country") ?? "",
    job_title: params.get("job_title") ?? "",
    department: params.get("department") ?? "",
    work_mode: params.get("work_mode") ?? "",
    manager_id: params.get("manager_id") ?? "",
    sort: params.get("sort") ?? "full_name",
    direction: params.get("direction") === "desc" ? "desc" : "asc",
    page: Number(params.get("page") ?? 1),
    per_page: PER_PAGE,
  };

  const update = (changes: Partial<Record<keyof EmployeeQuery, string | number | null>>) => {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === "" || value === undefined) next.delete(key);
      else next.set(key, String(value));
    }
    if (!("page" in changes)) next.delete("page"); // any filter change returns to page 1
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  return { query, update };
}

export function EmployeesView() {
  const { query, update } = useListState();
  const meta = useMeta();
  const list = useEmployees(query);
  const create = useCreateEmployee();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState(query.q ?? "");

  // Debounce typing into the URL (and so into the API request).
  useEffect(() => {
    if (search === (query.q ?? "")) return;
    const timer = setTimeout(() => update({ q: search }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const sortBy = (column: string) => {
    const direction = query.sort === column && query.direction === "asc" ? "desc" : "asc";
    update({ sort: column, direction });
  };

  const filterOptions = (values: string[], allLabel: string) => [
    { id: ALL, name: allLabel },
    ...values.map((v) => ({ id: v, name: v })),
  ];

  const total = list.data?.meta.total ?? 0;
  const page = list.data?.meta.page ?? 1;
  const pages = list.data?.meta.total_pages ?? 1;
  const first = total === 0 ? 0 : (page - 1) * PER_PAGE + 1;
  const last = Math.min(page * PER_PAGE, total);

  return (
    <>
      <PageHeader
        title="Employees"
        lede={
          meta.data ? (
            <>
              {formatNumber(meta.data.countries.reduce((n, c) => n + c.headcount, 0))} people in{" "}
              {meta.data.countries.filter((c) => c.headcount > 0).length} countries.
            </>
          ) : undefined
        }
        actions={
          <Button variant="primary" onPress={() => setAdding(true)} isDisabled={!meta.data}>
            <UserPlus size={17} aria-hidden="true" /> Add employee
          </Button>
        }
      />

      <Section>
        <div className={styles.toolbar}>
          <SearchField
            label="Search employees"
            placeholder="Search by name, email or employee code"
            value={search}
            onChange={setSearch}
            className={styles.searchBox}
          />
          {meta.data && (
            <>
              <SelectField
                label="Country"
                options={[{ id: ALL, name: "All countries" }, ...meta.data.countries.map((c) => ({ id: c.code, name: c.name }))]}
                value={query.country || ALL}
                onChange={(v) => update({ country: v === ALL ? null : v })}
              />
              <SelectField
                label="Job title"
                options={filterOptions(meta.data.job_titles.map((j) => j.name), "All job titles")}
                value={query.job_title || ALL}
                onChange={(v) => update({ job_title: v === ALL ? null : v })}
              />
              <SelectField
                label="Department"
                options={filterOptions(meta.data.departments, "All departments")}
                value={query.department || ALL}
                onChange={(v) => update({ department: v === ALL ? null : v })}
              />
              <SelectField
                label="Work mode"
                options={[{ id: ALL, name: "All work modes" }, ...Object.entries(WORK_MODE_LABELS).map(([id, name]) => ({ id, name }))]}
                value={query.work_mode || ALL}
                onChange={(v) => update({ work_mode: v === ALL ? null : v })}
              />
            </>
          )}
        </div>

        {query.manager_id && <ManagerFilterNote id={String(query.manager_id)} onClear={() => update({ manager_id: null })} />}

        {list.isPending ? (
          <Loading label="Loading employees…" />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : (
          <>
            <div className={t.wrap} aria-busy={list.isFetching}>
              <table className={t.table}>
                <caption className="visually-hidden">Employees, sorted by {query.sort} {query.direction}</caption>
                <thead>
                  <tr>
                    {COLUMNS.map((col) => {
                      const active = query.sort === col.key;
                      return (
                        <th
                          key={col.key}
                          scope="col"
                          className={"numeric" in col ? t.num : undefined}
                          aria-sort={active ? (query.direction === "asc" ? "ascending" : "descending") : "none"}
                        >
                          <button type="button" className={t.sortButton} onClick={() => sortBy(col.key)}>
                            {col.label}
                            <span className={t.arrow} aria-hidden="true">
                              {active ? (query.direction === "asc" ? "▲" : "▼") : "↕"}
                            </span>
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {list.data.data.length === 0 ? (
                    <tr>
                      <td colSpan={COLUMNS.length} className={t.empty}>
                        Nobody matches these filters. Clear the search or choose another country.
                      </td>
                    </tr>
                  ) : (
                    list.data.data.map((e) => (
                      <tr key={e.id}>
                        <td>
                          <span className={t.person}>
                            <Avatar name={e.full_name} size="sm" />
                            <span>
                              <Link href={`/employees/${e.id}`} className={t.rowLink}>
                                {e.full_name}
                              </Link>
                              <span className={t.sub}>
                                {e.employee_code} {e.employment_type === "contractor" && <Chip>Contractor</Chip>}
                              </span>
                            </span>
                          </span>
                        </td>
                        <td>
                          {e.job_title}
                          <span className={t.sub}>{e.department}</span>
                        </td>
                        <td>
                          {e.country_name}
                          <span className={t.sub}>{e.currency}</span>
                        </td>
                        <td className={`${t.num} ${t.strong}`}>{formatMoney(e.salary, e.currency)}</td>
                        <td className={t.num}>{formatDate(e.hired_on)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <nav className={styles.pager} aria-label="Pagination">
              <span className={styles.range}>
                {total === 0 ? "No results" : `${formatNumber(first)}–${formatNumber(last)} of ${formatNumber(total)}`}
              </span>
              <div className={styles.pagerButtons}>
                <Button variant="secondary" isDisabled={page <= 1} onPress={() => update({ page: page - 1 })}>
                  Previous
                </Button>
                <span className={styles.pageOf}>
                  Page {page} of {formatNumber(pages)}
                </span>
                <Button variant="secondary" isDisabled={page >= pages} onPress={() => update({ page: page + 1 })}>
                  Next
                </Button>
              </div>
            </nav>
          </>
        )}
      </Section>

      {meta.data && (
        <Modal title="Add employee" isOpen={adding} onOpenChange={setAdding}>
          {(close) => (
            <EmployeeForm
              meta={meta.data}
              submitLabel="Add employee"
              onCancel={close}
              onSubmit={async (values) => {
                const { data } = await create.mutateAsync(values);
                close();
                router.push(`/employees/${data.id}?created=1`);
              }}
            />
          )}
        </Modal>
      )}
    </>
  );
}
