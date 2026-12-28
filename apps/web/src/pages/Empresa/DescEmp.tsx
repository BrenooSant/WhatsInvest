import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Building, ExternalLink, FileBarChart, Globe, MapPin, Users, Wallet } from "lucide-react";
import { Area, AreaChart, Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useRecurso, type EmpresaDetalhe } from "@whatsinvest/core";
import { Badge, Card, CardHeader, Delta, Estado, LogoEmpresa, Metrica, Skeleton, botao, cx } from "@whatsinvest/ui-web";
import { Dica, propsDoEixo } from "../../components/graficos/Dica";
import { useCorSerie, useCores } from "../../lib/cores";
import { ErroApi, api } from "../../services/api";
import { supabase } from "../../supabaseClient";
import Resumo_Exec from "./Res_Exec";

function Cabecalho({ empresa }: { empresa: EmpresaDetalhe }) {
  const { cotacao, faixa52 } = empresa;
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <LogoEmpresa src={empresa.logo} iniciais={empresa.iniciais} tamanho="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{empresa.ticker}</h1>
              {empresa.setor && <Badge>{empresa.setor}</Badge>}
            </div>
            <p className="mt-0.5 text-sm text-ink-soft sm:text-base">{empresa.nome}</p>
            {empresa.industria && <p className="text-xs text-ink-faint">{empresa.industria}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-10">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{cotacao.rotulo}</p>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-3xl font-bold text-ink tabular">{cotacao.preco}</span>
              <Delta variacao={cotacao.variacao} pill />
            </div>
            <p className="mt-1 text-xs text-ink-faint">{cotacao.atualizadoEm}</p>
          </div>
          {faixa52 && (
            <div className="w-full sm:w-56">
              <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">Faixa de 52 semanas</p>
              <div className="relative mt-3 h-1.5 rounded-full bg-surface-2">
                <div className="absolute inset-y-0 left-0 rounded-full bg-brand/40" style={{ width: `${faixa52.posicao}%` }} />
                <div
                  className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-brand shadow"
                  style={{ left: `${faixa52.posicao}%` }}
                  aria-hidden
                />
              </div>
              <div className="mt-2 flex justify-between text-xs text-ink-soft tabular">
                <span>{faixa52.minimo}</span>
                <span>{faixa52.maximo}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function GraficoCotacao({ ticker }: { ticker: string }) {
  const cores = useCores();
  const [periodo, setPeriodo] = useState<string | null>(null);
  const { data, loading, error } = useRecurso(() => api.cotacoes(ticker, periodo ?? ""), [ticker, periodo]);
  const cor = data?.variacao?.tendencia === "queda" ? cores.down : cores.up;

  return (
    <Card>
      <CardHeader
        titulo={data?.titulo ?? "Cotação"}
        descricao={data?.descricao && <>{data.descricao} <Delta variacao={data.variacao} /></>}
        acao={
          <div className="flex rounded-xl border border-line p-0.5" role="tablist" aria-label="Período do gráfico">
            {data?.periodos.map((p) => (
              <button
                key={p.valor}
                role="tab"
                aria-selected={data.periodo === p.valor}
                onClick={() => setPeriodo(p.valor)}
                className={cx(
                  "rounded-lg px-3 py-1 text-xs font-semibold transition",
                  data.periodo === p.valor ? "bg-brand text-on-brand" : "text-ink-soft hover:text-ink",
                )}
              >
                {p.rotulo}
              </button>
            ))}
          </div>
        }
      />
      <div className={cx("h-72 px-2 pb-2 pt-4 sm:px-4", loading && data && "opacity-70 transition-opacity")}>
        {error ? (
          <Estado titulo="Não foi possível carregar o gráfico" descricao={error.message} />
        ) : !data ? (
          <Skeleton className="h-full w-full" />
        ) : data.vazio ? (
          <Estado titulo={data.vazio} />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.pontos} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="preenchimento" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={cor} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={cor} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={cores.line} vertical={false} />
              <XAxis dataKey="rotulo" tick={{ fill: cores.inkFaint, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={40} />
              <YAxis {...propsDoEixo(data.eixoY)} tick={{ fill: cores.inkFaint, fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip content={<Dica titulo={(p) => p.dica} linhas={(p) => [{ rotulo: "Fechamento", valor: p.valorTexto }]} />} />
              <Area type="monotone" dataKey="valor" stroke={cor} strokeWidth={2} fill="url(#preenchimento)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

function Rentabilidade({ dados }: { dados: EmpresaDetalhe["rentabilidade"] }) {
  return (
    <Card>
      <CardHeader titulo={dados.titulo} descricao={dados.descricao} />
      <ul className="divide-y divide-line">
        {dados.itens.map((item) => (
          <li key={item.rotulo} className="flex items-center justify-between px-5 py-3 text-sm sm:px-6">
            <span className="text-ink-soft">{item.rotulo}</span>
            <Delta variacao={item.variacao} pill />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Demonstrativos({ ticker }: { ticker: string }) {
  const { data, error } = useRecurso(() => api.demonstrativos(ticker), [ticker]);
  const cores = useCores();
  const corSerie = useCorSerie();
  const carregandoCvm = error instanceof ErroApi && error.status === 503;

  return (
    <Card>
      <CardHeader
        titulo={data?.titulo ?? "Resultados anuais"}
        descricao={data?.descricao}
        acao={<FileBarChart className="size-5 text-ink-faint" aria-hidden />}
      />
      {error ? (
        <Estado titulo={carregandoCvm ? "Carregando os dados da CVM…" : "Não foi possível carregar os demonstrativos"} descricao={error.message} />
      ) : !data ? (
        <div className="space-y-3 p-6">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : data.vazio || !data.grafico || !data.tabela ? (
        <Estado titulo={data.vazio?.titulo ?? ""} descricao={data.vazio?.descricao} />
      ) : (
        <div className="grid gap-6 p-4 sm:p-6 xl:grid-cols-[1.2fr_1fr]">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.grafico.pontos} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={cores.line} vertical={false} />
                <XAxis dataKey="rotulo" tick={{ fill: cores.inkFaint, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="valor" {...propsDoEixo(data.grafico.eixos.valor)} tick={{ fill: cores.inkFaint, fontSize: 11 }} axisLine={false} tickLine={false} width={52} />
                <YAxis
                  yAxisId="percentual"
                  orientation="right"
                  {...propsDoEixo(data.grafico.eixos.percentual)}
                  tick={{ fill: cores.inkFaint, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  cursor={{ fill: cores.line, opacity: 0.4 }}
                  content={
                    <Dica
                      titulo={(p) => p.rotulo}
                      linhas={(p) => data.grafico!.series.map((s) => ({ rotulo: s.rotulo, valor: p.textos[s.campo], cor: corSerie(s.cor) }))}
                    />
                  }
                />
                <Legend wrapperStyle={{ fontSize: 12, color: cores.inkSoft }} />
                {data.grafico.series.map((s) =>
                  s.tipo === "barra" ? (
                    <Bar key={s.campo} yAxisId={s.eixo} dataKey={s.campo} name={s.rotulo} fill={corSerie(s.cor)} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  ) : (
                    <Line key={s.campo} yAxisId={s.eixo} dataKey={s.campo} name={s.rotulo} stroke={corSerie(s.cor)} strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  ),
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs font-semibold uppercase tracking-wide text-ink-faint">
                <tr className="border-b border-line">
                  {data.tabela.colunas.map((c, i) => (
                    <th key={c.campo} title={c.dica} className={cx("py-2", i === 0 ? "pr-3" : "px-3 text-right")}>
                      {c.rotulo}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.tabela.linhas.map((l) => (
                  <tr key={l.ano}>
                    <td className="py-2.5 pr-3 font-semibold text-ink">{l.ano}</td>
                    <td className="px-3 py-2.5 text-right text-ink tabular">{l.receita}</td>
                    <td className={cx("px-3 py-2.5 text-right tabular", l.lucroTendencia === "queda" ? "text-down" : "text-ink")}>{l.lucro}</td>
                    <td className="px-3 py-2.5 text-right text-ink-soft tabular">{l.margem}</td>
                    <td className="px-3 py-2.5 text-right text-ink-soft tabular">{l.roe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Card>
  );
}

function Proventos({ dados }: { dados: EmpresaDetalhe["proventos"] }) {
  return (
    <Card>
      <CardHeader titulo={dados.titulo} descricao={dados.descricao} acao={<Wallet className="size-5 text-ink-faint" aria-hidden />} />
      {dados.vazio ? (
        <Estado titulo={dados.vazio} />
      ) : (
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-faint">
              <tr>
                <th className="px-5 py-2.5">Tipo</th>
                <th className="px-3 py-2.5">Data-com</th>
                <th className="px-3 py-2.5">Pagamento</th>
                <th className="px-5 py-2.5 text-right">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {dados.itens.map((d, i) => (
                <tr key={i}>
                  <td className="px-5 py-2.5">
                    <Badge>{d.tipo}</Badge>
                  </td>
                  <td className="px-3 py-2.5 text-ink-soft tabular">{d.dataCom}</td>
                  <td className="px-3 py-2.5 text-ink-soft tabular">{d.pagamento}</td>
                  <td className="px-5 py-2.5 text-right font-medium text-ink tabular">{d.valor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function SobreEmpresa({ dados }: { dados: NonNullable<EmpresaDetalhe["sobre"]> }) {
  const [aberto, setAberto] = useState(false);
  return (
    <Card>
      <CardHeader titulo={dados.titulo} acao={<Building className="size-5 text-ink-faint" aria-hidden />} />
      <div className="space-y-4 p-5 sm:p-6">
        {dados.descricao && (
          <div>
            <p className={cx("whitespace-pre-line text-sm leading-relaxed text-ink-soft", !aberto && "line-clamp-4")}>{dados.descricao}</p>
            <button type="button" onClick={() => setAberto((v) => !v)} className="mt-2 text-sm font-semibold text-brand hover:underline">
              {aberto ? "Ler menos" : "Ler mais"}
            </button>
          </div>
        )}
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
          {dados.site && (
            <a href={dados.site.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-ink">
              <Globe className="size-4" /> {dados.site.texto} <ExternalLink className="size-3" />
            </a>
          )}
          {dados.cidade && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" /> {dados.cidade}
            </span>
          )}
          {dados.funcionarios && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-4" /> {dados.funcionarios}
            </span>
          )}
          {dados.cnpj && <span>{dados.cnpj}</span>}
        </div>
      </div>
    </Card>
  );
}

function Carregando() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-32 w-full rounded-card" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-[74px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 w-full rounded-card" />
    </div>
  );
}

export default function EmpresaDetalhesPage() {
  const { ticker = "" } = useParams<{ ticker: string }>();
  const { data: empresa, loading, error, recarregar } = useRecurso(() => api.empresa(ticker), [ticker]);
  const naoExiste = error instanceof ErroApi && error.status === 404;

  return (
    <div className="container-page space-y-4 pb-16 pt-6">
      <Link to="/empresas" className={cx(botao.fantasma, "-ml-3")}>
        <ArrowLeft className="size-4" /> Empresas
      </Link>

      {error ? (
        <Card>
          <Estado
            titulo={naoExiste ? error.message : "Não foi possível carregar a empresa"}
            descricao={naoExiste ? undefined : error.message}
            acao={
              <div className="flex gap-2">
                <Link to="/empresas" className={botao.secundario}>
                  Ver todas as empresas
                </Link>
                {!naoExiste && (
                  <button type="button" onClick={recarregar} className={botao.primario}>
                    Tentar de novo
                  </button>
                )}
              </div>
            }
          />
        </Card>
      ) : loading || !empresa ? (
        <Carregando />
      ) : (
        <>
          <Cabecalho empresa={empresa} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {empresa.indicadores.map((i) => (
              <Metrica key={i.rotulo} rotulo={i.rotulo} valor={i.valor} dica={i.dica} tendencia={i.tendencia} />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <GraficoCotacao ticker={empresa.ticker} />
            <Rentabilidade dados={empresa.rentabilidade} />
          </div>
          <Demonstrativos ticker={empresa.ticker} />
          <div className="grid gap-4 lg:grid-cols-2">
            <Proventos dados={empresa.proventos} />
            {empresa.sobre && <SobreEmpresa dados={empresa.sobre} />}
          </div>
          {supabase && <Resumo_Exec />}
        </>
      )}
    </div>
  );
}
