import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { Tendencia, Variacao } from "@whatsinvest/core";
import { cx } from "./classes";

const SR: Record<Tendencia, string> = { alta: "de alta", queda: "de queda", neutra: "sem variação" };

/** Variação com seta e cor. O texto vem pronto da API; a tendência só escolhe a cor. */
export function Delta({ variacao, className, pill = false }: { variacao: Variacao | null | undefined; className?: string; pill?: boolean }) {
  if (!variacao || !variacao.tendencia) return <span className={cx("text-ink-faint", className)}>{variacao?.texto ?? "—"}</span>;
  const { tendencia, texto } = variacao;
  const Icone = tendencia === "alta" ? ArrowUpRight : tendencia === "queda" ? ArrowDownRight : Minus;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-0.5 font-semibold tabular",
        tendencia === "alta" && "text-up",
        tendencia === "queda" && "text-down",
        tendencia === "neutra" && "text-ink-faint",
        pill && "rounded-full px-2 py-0.5 text-xs",
        pill && tendencia === "alta" && "bg-up-soft",
        pill && tendencia === "queda" && "bg-down-soft",
        pill && tendencia === "neutra" && "bg-surface-2",
        className,
      )}
    >
      <Icone className="size-[1.05em] shrink-0" aria-hidden />
      {texto}
      <span className="sr-only">{SR[tendencia]}</span>
    </span>
  );
}
