import type { ReactNode } from "react";
import type { Tendencia } from "@whatsinvest/core";
import { cx } from "./classes";

export function Metrica({ rotulo, valor, dica, tendencia }: { rotulo: string; valor: ReactNode; dica?: string | null; tendencia?: Tendencia | null }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3" title={dica ?? undefined}>
      <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{rotulo}</p>
      <p
        className={cx(
          "mt-1 text-lg font-semibold tabular",
          tendencia === "alta" ? "text-up" : tendencia === "queda" ? "text-down" : "text-ink",
        )}
      >
        {valor}
      </p>
    </div>
  );
}
