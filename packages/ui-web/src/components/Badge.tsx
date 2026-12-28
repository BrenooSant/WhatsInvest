import type { ReactNode } from "react";
import { cx } from "./classes";

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("inline-flex items-center rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-ink-soft", className)}>
      {children}
    </span>
  );
}
