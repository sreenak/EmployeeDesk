"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ComboBox, FieldError, Input, Label, ListBox, ListBoxItem, Popover, Text } from "react-aria-components";
import { api } from "@/lib/api";
import type { PersonBrief } from "@/lib/types";
import styles from "@/components/ui/ui.module.css";

/**
 * Searches the 10,000 employees on the server as you type (debounced), rather
 * than loading everyone into a dropdown. Clearing the text means "no manager".
 */
export function ManagerField({
  value,
  initial,
  excludeId,
  onChange,
  error,
}: {
  value: number | null;
  initial: PersonBrief | null;
  excludeId?: number;
  onChange: (id: number | null) => void;
  error?: string;
}) {
  const [selected, setSelected] = useState<PersonBrief | null>(initial);
  const [text, setText] = useState(initial?.full_name ?? "");
  const [term, setTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 200);
    return () => clearTimeout(timer);
  }, [text]);

  const typing = text.trim().length >= 2 && text !== selected?.full_name;
  const searching = term.length >= 2 && term !== selected?.full_name;
  const { data, isFetching } = useQuery({
    queryKey: ["employees", "manager-search", term],
    queryFn: () => api.employees({ q: term, per_page: 8, sort: "full_name" }),
    enabled: searching,
    staleTime: 30_000,
  });
  const people = (searching ? (data?.data ?? []) : []).filter((p) => p.id !== excludeId);

  return (
    <ComboBox
      className={styles.field}
      items={people}
      inputValue={text}
      selectedKey={value === null ? null : String(value)}
      onInputChange={(next) => {
        setText(next);
        if (next.trim() === "") {
          setSelected(null);
          onChange(null);
        }
      }}
      onSelectionChange={(key) => {
        if (key === null) return;
        const person = people.find((p) => String(p.id) === String(key));
        if (!person) return;
        setSelected(person);
        setText(person.full_name);
        onChange(person.id);
      }}
      isInvalid={Boolean(error)}
      allowsEmptyCollection={typing}
      menuTrigger="input"
    >
      <Label className={styles.label}>Reports to</Label>
      <Input className={styles.input} placeholder="Search by name or code" />
      {!error && (
        <Text slot="description" className={styles.description}>
          {selected ? `${selected.job_title}, ${selected.employee_code}` : "Leave empty if they have no manager"}
        </Text>
      )}
      <FieldError className={styles.error}>{error}</FieldError>
      <Popover className={styles.popover}>
        <ListBox className={styles.listbox} renderEmptyState={() => (
          <div className={styles.option}>{isFetching || !searching || term !== text.trim() ? "Searching…" : "No one matches"}</div>
        )}>
          {(person: (typeof people)[number]) => (
            <ListBoxItem id={String(person.id)} className={styles.option} textValue={person.full_name}>
              {person.full_name}
              <span className={styles.optionHint}>
                {person.job_title}, {person.country_name}
              </span>
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}
