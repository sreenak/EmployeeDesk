"use client";

// Small design system on top of React Aria Components: accessible behaviour
// (keyboard, focus, screen readers) from the library, look from ui.module.css.

import clsx from "clsx";
import type { ReactNode } from "react";
import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
  ComboBox,
  FieldError,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  NumberField as AriaNumberField,
  Popover,
  SearchField as AriaSearchField,
  Select,
  SelectValue,
  Text,
  TextField as AriaTextField,
} from "react-aria-components";
import styles from "./ui.module.css";

type Variant = "primary" | "secondary" | "danger" | "quiet";

export function Button({ variant = "secondary", className, ...props }: AriaButtonProps & { variant?: Variant }) {
  return <AriaButton {...props} className={clsx(styles.button, styles[variant], className as string)} />;
}

interface FieldBase {
  label: string;
  error?: string;
  description?: string;
  className?: string;
}

export function TextField({
  label,
  error,
  description,
  className,
  type = "text",
  value,
  onChange,
  onBlur,
  name,
  isRequired,
  autoComplete,
}: FieldBase & {
  type?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  isRequired?: boolean;
  autoComplete?: string;
}) {
  return (
    <AriaTextField
      className={clsx(styles.field, className)}
      type={type}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      name={name}
      isRequired={isRequired}
      isInvalid={Boolean(error)}
      autoComplete={autoComplete}
    >
      <Label className={styles.label}>{label}</Label>
      <Input className={styles.input} />
      {description && !error && <Text slot="description" className={styles.description}>{description}</Text>}
      <FieldError className={styles.error}>{error}</FieldError>
    </AriaTextField>
  );
}

export function MoneyField({
  label,
  error,
  description,
  className,
  currency,
  value,
  onChange,
  onBlur,
  isRequired,
}: FieldBase & {
  currency: string;
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  isRequired?: boolean;
}) {
  return (
    <AriaNumberField
      className={clsx(styles.field, className)}
      value={value ?? Number.NaN}
      onChange={(v) => onChange(Number.isNaN(v) ? null : v)}
      onBlur={onBlur}
      minValue={0}
      step={1}
      isRequired={isRequired}
      isInvalid={Boolean(error)}
      formatOptions={{ style: "currency", currency, maximumFractionDigits: 0 }}
    >
      <Label className={styles.label}>{label}</Label>
      <Input className={styles.input} />
      {description && !error && <Text slot="description" className={styles.description}>{description}</Text>}
      <FieldError className={styles.error}>{error}</FieldError>
    </AriaNumberField>
  );
}

/** Whole-number field with a unit suffix, e.g. a percentage. */
export function NumberField({
  label,
  error,
  description,
  className,
  value,
  onChange,
  onBlur,
  minValue,
  maxValue,
  unit,
}: FieldBase & {
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  minValue?: number;
  maxValue?: number;
  unit?: "percent";
}) {
  return (
    <AriaNumberField
      className={clsx(styles.field, className)}
      value={value === null ? Number.NaN : unit === "percent" ? value / 100 : value}
      onChange={(v) => onChange(Number.isNaN(v) ? null : Math.round(unit === "percent" ? v * 100 : v))}
      onBlur={onBlur}
      minValue={minValue}
      maxValue={maxValue}
      step={unit === "percent" ? 0.01 : 1}
      isInvalid={Boolean(error)}
      formatOptions={unit === "percent" ? { style: "percent", maximumFractionDigits: 0 } : { maximumFractionDigits: 0 }}
    >
      <Label className={styles.label}>{label}</Label>
      <Input className={styles.input} />
      {description && !error && <Text slot="description" className={styles.description}>{description}</Text>}
      <FieldError className={styles.error}>{error}</FieldError>
    </AriaNumberField>
  );
}

export interface Option {
  id: string;
  name: string;
}

export function SelectField({
  label,
  error,
  className,
  options,
  value,
  onChange,
  placeholder = "Select…",
  isRequired,
}: FieldBase & {
  options: Option[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  isRequired?: boolean;
}) {
  return (
    <Select
      className={clsx(styles.field, className)}
      value={value}
      onChange={(key) => onChange(key === null || key === undefined ? null : String(key))}
      placeholder={placeholder}
      isRequired={isRequired}
      isInvalid={Boolean(error)}
    >
      <Label className={styles.label}>{label}</Label>
      <AriaButton className={clsx(styles.input, styles.selectButton)}>
        <SelectValue className={styles.selectValue} />
        <span aria-hidden="true" className={styles.chevron}>
          ▾
        </span>
      </AriaButton>
      <FieldError className={styles.error}>{error}</FieldError>
      <Popover className={styles.popover}>
        <ListBox className={styles.listbox} items={options}>
          {(item) => (
            <ListBoxItem id={item.id} className={styles.option} textValue={item.name}>
              {item.name}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </Select>
  );
}

/** Free text with suggestions: pick an existing job title or type a new one. */
export function SuggestField({
  label,
  error,
  className,
  suggestions,
  value,
  onChange,
  onBlur,
  isRequired,
}: FieldBase & {
  suggestions: string[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  isRequired?: boolean;
}) {
  const items = suggestions.map((s) => ({ id: s, name: s }));
  return (
    <ComboBox
      className={clsx(styles.field, className)}
      allowsCustomValue
      inputValue={value}
      onInputChange={onChange}
      onBlur={onBlur}
      items={items}
      isRequired={isRequired}
      isInvalid={Boolean(error)}
      menuTrigger="focus"
    >
      <Label className={styles.label}>{label}</Label>
      <Input className={styles.input} />
      <FieldError className={styles.error}>{error}</FieldError>
      <Popover className={styles.popover}>
        <ListBox className={styles.listbox}>
          {(item: Option) => (
            <ListBoxItem id={item.id} className={styles.option} textValue={item.name}>
              {item.name}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}

export function SearchField({
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <AriaSearchField className={clsx(styles.field, className)} value={value} onChange={onChange} aria-label={label}>
      <Input className={clsx(styles.input, styles.search)} placeholder={placeholder} />
    </AriaSearchField>
  );
}

export function Callout({ tone = "neutral", children }: { tone?: "neutral" | "error" | "success"; children: ReactNode }) {
  return (
    <p className={clsx(styles.callout, styles[`callout_${tone}`])} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
