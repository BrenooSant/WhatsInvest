import type { ReactNode } from "react";

/** Tela de vazio ou de erro, com a mensagem pronta e uma ação opcional. */
export function Estado({ titulo, descricao, acao, icone }: { titulo: string; descricao?: ReactNode; acao?: ReactNode; icone?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      {icone && <div className="grid size-12 place-items-center rounded-2xl bg-surface-2 text-ink-faint">{icone}</div>}
      <p className="text-base font-semibold text-ink">{titulo}</p>
      {descricao && <p className="max-w-md text-sm text-ink-soft">{descricao}</p>}
      {acao}
    </div>
  );
}
