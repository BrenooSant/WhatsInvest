import { Link } from "react-router-dom";
import { ArrowRight, Building2, Database, LineChart, TrendingDown, TrendingUp, Wallet, type LucideIcon } from "lucide-react";
import { useRecurso, type EmpresaCompacta, type NumeroInicio } from "@whatsinvest/core";
import { Card, CardHeader, Delta, LogoEmpresa, Skeleton, botao } from "@whatsinvest/ui-web";
import BuscaEmpresa from "../../components/BuscaEmpresa";
import CardEmpresa, { CardEmpresaSkeleton } from "../../components/CardEmpresa";
import { api } from "../../services/api";
import Sobre from "./sobre";
import Contato from "./contato";

const ICONES: Record<NumeroInicio["icone"], LucideIcon> = {
  empresas: Building2,
  setores: LineChart,
  demonstrativos: Database,
  proventos: Wallet,
};

function ListaCompacta({ empresas, carregando, erro }: { empresas?: EmpresaCompacta[]; carregando: boolean; erro?: string }) {
  if (erro) return <p className="px-5 py-8 text-center text-sm text-ink-faint">{erro}</p>;
  if (carregando && !empresas) {
    return (
      <ul className="divide-y divide-line">
        {Array.from({ length: 5 }).map((_, i) => (
          <li key={i} className="flex items-center gap-3 px-5 py-3">
            <Skeleton className="size-8" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-14" />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="divide-y divide-line">
      {empresas?.map((e) => (
        <li key={e.ticker}>
          <Link to={`/empresa/${e.ticker}`} className="flex items-center gap-3 px-5 py-3 transition hover:bg-surface-2">
            <LogoEmpresa src={e.logo} iniciais={e.iniciais} tamanho="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{e.ticker}</p>
              <p className="truncate text-xs text-ink-faint">{e.nome}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-medium text-ink tabular">{e.preco}</p>
              <Delta variacao={e.destaque} className="text-xs" />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  const { data, loading, error } = useRecurso(api.inicio);
  const erro = error?.message;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0 opacity-60 [background:radial-gradient(60rem_30rem_at_80%_-10%,var(--brand-soft),transparent_60%)]"
          aria-hidden
        />
        <div className="container-page relative grid gap-10 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-soft">
              <span className="size-1.5 rounded-full bg-brand" />
              {data?.selo ?? "Empresas da B3 com dados oficiais"}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl">
              Descubra oportunidades na bolsa <span className="text-brand">com dados claros.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-ink-soft sm:text-lg">
              Cotações, indicadores e os demonstrativos oficiais da CVM de cada empresa, organizados para você comparar em segundos.
            </p>
            <div className="mt-8 max-w-xl">
              <BuscaEmpresa grande />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/empresas" className={botao.primario}>
                Explorar empresas <ArrowRight className="size-4" />
              </Link>
              <Link to="/calculadora" className={botao.secundario}>
                Simular investimento
              </Link>
            </div>
          </div>

          <Card className="shadow-xl shadow-black/5">
            <CardHeader
              titulo="Maiores altas do dia"
              descricao={data?.atualizadoEm ?? "Cotações com atraso de até 15 minutos"}
              acao={<TrendingUp className="size-5 text-up" aria-hidden />}
            />
            <ListaCompacta empresas={data?.altas} carregando={loading} erro={erro} />
          </Card>
        </div>
      </section>

      <section className="container-page grid grid-cols-2 gap-4 py-10 lg:grid-cols-4">
        {(data?.numeros ?? []).map(({ icone, valor, rotulo }) => {
          const Icone = ICONES[icone];
          return (
            <div key={rotulo} className="flex items-center gap-4 rounded-card border border-line bg-surface p-5">
              <div className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand-strong">
                <Icone className="size-5" aria-hidden />
              </div>
              <div>
                <p className="text-xl font-bold text-ink tabular">{valor}</p>
                <p className="text-sm text-ink-faint">{rotulo}</p>
              </div>
            </div>
          );
        })}
        {!data && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[86px] rounded-card" />)}
      </section>

      <section className="container-page pb-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">Maiores empresas da bolsa</h2>
            <p className="mt-1 text-sm text-ink-soft">Por valor de mercado</p>
          </div>
          <Link to="/empresas" className={botao.fantasma}>
            Ver todas <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data
            ? data.maiores.map((e) => <CardEmpresa key={e.ticker} empresa={e} />)
            : !error && Array.from({ length: 8 }).map((_, i) => <CardEmpresaSkeleton key={i} />)}
        </div>
      </section>

      <section className="container-page grid gap-4 py-10 md:grid-cols-2">
        <Card>
          <CardHeader titulo="Maiores baixas do dia" acao={<TrendingDown className="size-5 text-down" aria-hidden />} />
          <ListaCompacta empresas={data?.baixas} carregando={loading} erro={erro} />
        </Card>
        <Card>
          <CardHeader titulo="Maiores dividend yields" descricao="Proventos dos últimos 12 meses ÷ preço" acao={<Wallet className="size-5 text-brand" aria-hidden />} />
          <ListaCompacta empresas={data?.dividendos} carregando={loading} erro={erro} />
        </Card>
      </section>

      <Sobre />
      <Contato />
    </>
  );
}
