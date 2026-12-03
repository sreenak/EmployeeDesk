"use client";

import clsx from "clsx";
import type { ReactNode } from "react";
import { Dialog, Heading, Modal as AriaModal, ModalOverlay } from "react-aria-components";
import styles from "./layout.module.css";

export function PageHeader({ title, lede, actions, eyebrow }: { title: ReactNode; lede?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className={styles.pageHeader}>
      <div className={styles.pageTitles}>
        {eyebrow && <div className={styles.eyebrow}>{eyebrow}</div>}
        <h1 className={styles.title}>{title}</h1>
        {lede && <p className={styles.lede}>{lede}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}

export function Section({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx(styles.section, className)}>
      {(title || actions) && (
        <header className={styles.sectionHead}>
          <div>
            {title && <h2 className={styles.sectionTitle}>{title}</h2>}
            {description && <p className={styles.sectionDescription}>{description}</p>}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export function Grid({ layout = "halves", children }: { layout?: "halves" | "main_side" | "thirds"; children: ReactNode }) {
  return <div className={clsx(styles.grid, styles[`grid_${layout}`])}>{children}</div>;
}

/** Figures emphasised inside running text: the app's way of stating insights. */
export function Fig({ children, tone }: { children: ReactNode; tone?: "low" | "high" }) {
  return <strong className={clsx(styles.fig, tone && styles[tone])}>{children}</strong>;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p className={styles.loading} role="status">
      {label}
    </p>
  );
}

export function ErrorState({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className={styles.errorState} role="alert">
      <p>
        <strong>Couldn&apos;t load this.</strong> {error.message}
      </p>
      {onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Modal({
  title,
  isOpen,
  onOpenChange,
  children,
  size = "md",
}: {
  title: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode | ((close: () => void) => ReactNode);
  size?: "sm" | "md";
}) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} isDismissable className={styles.overlay}>
      <AriaModal className={clsx(styles.modal, styles[`modal_${size}`])}>
        <Dialog className={styles.dialog}>
          {({ close }) => (
            <>
              <Heading slot="title" className={styles.modalTitle}>
                {title}
              </Heading>
              {typeof children === "function" ? children(close) : children}
            </>
          )}
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}
