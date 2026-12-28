import { Link } from "react-router-dom";
import type { EmpresaLinha } from "@whatsinvest/core";
import { Delta, LogoEmpresa, Skeleton } from "@whatsinvest/ui-web";

const INDICADORES = [
  { campo: "pl", rotulo: "P/L" },
  { campo: "pvp", rotulo: "P/VP" },
  { campo: "roe", rotulo: "ROE" },
  { campo: "dy", rotulo: "DY" },
] as const;

export default function CardEmpresa({ empresa }: { empresa: EmpresaLinha }) {
  return (
    <Link
      to={`/empresa/${empresa.ticker}`}
      className="group flex flex-col rounded-card border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-lg hover:shadow-brand/5"
    >
      <div className="flex items-start gap-3">
        <LogoEmpresa src={empresa.logo} iniciais={empresa.iniciais} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{empresa.ticker}</p>
          <p className="truncate text-sm text-ink-faint" title={empresa.nome}>
            {empresa.nome}
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-2">
        <span className="text-xl font-bold text-ink tabular">{empresa.preco}</span>
        <Delta variacao={empresa.variacao} pill />
      </div>
      <dl className="mt-4 grid grid-cols-4 gap-2 border-t border-line pt-4">
        {INDICADORES.map(({ campo, rotulo }) => (
          <div key={campo}>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-ink-faint">{rotulo}</dt>
            <dd className="mt-0.5 text-sm font-semibold text-ink tabular">{empresa[campo]}</dd>
          </div>
        ))}
      </dl>
    </Link>
  );
}

export function CardEmpresaSkeleton() {
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
      <Skeleton className="mt-5 h-6 w-24" />
      <Skeleton className="mt-5 h-8 w-full" />
    </div>
  );
}
