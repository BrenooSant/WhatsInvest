import type { ReactNode } from "react";

export function TituloPagina({ titulo, descricao, children }: { titulo: ReactNode; descricao?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-8 sm:pt-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{titulo}</h1>
        {descricao && <p className="mt-1.5 max-w-2xl text-sm text-ink-soft sm:text-base">{descricao}</p>}
      </div>
      {children}
    </div>
  );
}
