"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "react-aria-components";
import { ApiError } from "@/lib/api";
import type { Employee, Meta } from "@/lib/types";
import { Button, Callout, MoneyField, SelectField, SuggestField, TextField } from "@/components/ui/controls";
import { EMPLOYMENT_LABELS } from "@/lib/format";
import {
  employeeSchema,
  fieldForServerError,
  type EmployeeFormInput,
  type EmployeeFormValues,
} from "./schema";
import styles from "./EmployeeForm.module.css";

interface EmployeeFormProps {
  meta: Pick<Meta, "countries" | "job_titles" | "departments">;
  initial?: Employee;
  submitLabel: string;
  onSubmit: (values: EmployeeFormValues) => Promise<unknown>;
  onCancel: () => void;
}

export function EmployeeForm({ meta, initial, submitLabel, onSubmit, onCancel }: EmployeeFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormInput, unknown, EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      full_name: initial?.full_name ?? "",
      email: initial?.email ?? "",
      job_title: initial?.job_title ?? "",
      department: initial?.department ?? "",
      country_code: initial?.country_code ?? "",
      salary: initial?.salary,
      employment_type: initial?.employment_type ?? "full_time",
      hired_on: initial?.hired_on ?? "",
    },
  });

  const countryCode = watch("country_code");
  const currency = meta.countries.find((c) => c.code === countryCode)?.currency ?? "USD";

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        for (const [field, messages] of Object.entries(error.fields)) {
          const key = fieldForServerError(field);
          if (key) setError(key, { message: messages[0] });
          else setFormError(messages[0] ?? error.message);
        }
      } else {
        setFormError(error instanceof Error ? error.message : "Something went wrong. Try again.");
      }
    }
  });

  return (
    <Form onSubmit={submit} validationBehavior="aria" className={styles.form}>
      {formError && <Callout tone="error">{formError}</Callout>}

      <div className={styles.grid}>
        <Controller
          control={control}
          name="full_name"
          render={({ field }) => (
            <TextField label="Full name" {...field} error={errors.full_name?.message} isRequired autoComplete="off" />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField label="Work email" type="email" {...field} error={errors.email?.message} isRequired autoComplete="off" />
          )}
        />
        <Controller
          control={control}
          name="job_title"
          render={({ field }) => (
            <SuggestField
              label="Job title"
              suggestions={meta.job_titles.map((t) => t.name)}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.job_title?.message}
              isRequired
            />
          )}
        />
        <Controller
          control={control}
          name="department"
          render={({ field }) => (
            <SuggestField
              label="Department"
              suggestions={meta.departments}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.department?.message}
              isRequired
            />
          )}
        />
        <Controller
          control={control}
          name="country_code"
          render={({ field }) => (
            <SelectField
              label="Country"
              options={meta.countries.map((c) => ({ id: c.code, name: `${c.name} (${c.currency})` }))}
              value={field.value || null}
              onChange={(v) => field.onChange(v ?? "")}
              placeholder="Choose a country"
              error={errors.country_code?.message}
              isRequired
            />
          )}
        />
        <Controller
          control={control}
          name="salary"
          render={({ field }) => (
            <MoneyField
              label="Annual salary"
              currency={currency}
              value={field.value ?? null}
              onChange={(v) => field.onChange(v ?? undefined)}
              onBlur={field.onBlur}
              description={countryCode ? `Gross, per year, in ${currency}` : "Choose a country to set the currency"}
              error={errors.salary?.message}
              isRequired
            />
          )}
        />
        <Controller
          control={control}
          name="employment_type"
          render={({ field }) => (
            <SelectField
              label="Employment type"
              options={Object.entries(EMPLOYMENT_LABELS).map(([id, name]) => ({ id, name }))}
              value={field.value}
              onChange={(v) => field.onChange(v ?? "full_time")}
              error={errors.employment_type?.message}
              isRequired
            />
          )}
        />
        <Controller
          control={control}
          name="hired_on"
          render={({ field }) => (
            <TextField label="Hire date" type="date" {...field} error={errors.hired_on?.message} isRequired />
          )}
        />
      </div>

      <div className={styles.footer}>
        <Button variant="quiet" onPress={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" isDisabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </Form>
  );
}
