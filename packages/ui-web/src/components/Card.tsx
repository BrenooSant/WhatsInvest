import type { ReactNode } from "react";
import { cx } from "./classes";

export function Card({ children, className, as: Tag = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "article" }) {
  return <Tag className={cx("rounded-card border border-line bg-surface", className)}>{children}</Tag>;
}

export function CardHeader({ titulo, descricao, acao }: { titulo: ReactNode; descricao?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
      <div>
        <h2 className="text-base font-semibold text-ink">{titulo}</h2>
        {descricao && <p className="mt-0.5 text-sm text-ink-faint">{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}
