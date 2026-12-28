import type { TooltipProps } from "recharts";

/** Caixa do tooltip dos gráficos: mostra os textos que vieram da API, sem formatar nada. */
export function Dica({ active, payload, titulo, linhas }: TooltipProps<number, string> & {
  titulo: (ponto: any) => string;
  linhas: (ponto: any) => { rotulo: string; valor: string; cor?: string }[];
}) {
  const ponto = payload?.[0]?.payload;
  if (!active || !ponto) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-ink">{titulo(ponto)}</p>
      {linhas(ponto).map((l) => (
        <p key={l.rotulo} className="flex items-center gap-2 text-ink-soft">
          {l.cor && <span className="size-2 rounded-full" style={{ background: l.cor }} />}
          {l.rotulo}: <span className="font-semibold text-ink tabular">{l.valor}</span>
        </p>
      ))}
    </div>
  );
}

/** Ticks e rótulos de um eixo calculado pela API. */
export function propsDoEixo(eixo: { marcas: { valor: number; rotulo: string }[]; dominio: [number, number] }) {
  const rotulos = new Map(eixo.marcas.map((m) => [m.valor, m.rotulo]));
  return {
    ticks: eixo.marcas.map((m) => m.valor),
    domain: eixo.dominio,
    tickFormatter: (v: number) => rotulos.get(v) ?? "",
    allowDataOverflow: true,
  };
}
