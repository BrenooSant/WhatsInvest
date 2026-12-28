import { useState, type FormEvent, type InputHTMLAttributes } from "react";
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Calculator, PiggyBank } from "lucide-react";
import {
  useRecurso,
  type CamposAposentadoria,
  type CamposJuros,
  type ErrosDeCampo,
  type OpcoesCalculadora,
  type ResultadoAposentadoria,
} from "@whatsinvest/core";
import { Card, CardHeader, ErroCampo, Estado, Metrica, Skeleton, TituloPagina, botao, campo, cx } from "@whatsinvest/ui-web";
import { Dica, propsDoEixo } from "../components/graficos/Dica";
import { useAtrasado } from "../hooks/useAtrasado";
import { useCorSerie, useCores } from "../lib/cores";
import { api, errosDeCampo } from "../services/api";

function Campo({ rotulo, sufixo, erro, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string; sufixo?: string; erro?: string; id: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink-soft">
        {rotulo}
      </label>
      <div className="relative">
        <input
          id={id}
          {...props}
          aria-invalid={Boolean(erro)}
          aria-describedby={erro ? `${id}-erro` : undefined}
          className={cx(campo, sufixo && "pr-16")}
        />
        {sufixo && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-ink-faint">{sufixo}</span>}
      </div>
      <ErroCampo id={`${id}-erro`} mensagem={erro} />
    </div>
  );
}

function JurosCompostos({ opcoes }: { opcoes: OpcoesCalculadora["juros"] }) {
  const cores = useCores();
  const corSerie = useCorSerie();
  const [campos, setCampos] = useState<CamposJuros>(opcoes.padrao);
  // A conta é da API; o atraso evita uma requisição a cada tecla.
  const enviados = useAtrasado(campos, 250);
  const { data, error } = useRecurso(() => api.juros(enviados), [JSON.stringify(enviados)]);
  const erros: ErrosDeCampo = errosDeCampo(error);
  const mudar = (nome: keyof CamposJuros) => (e: { target: { value: string } }) => setCampos((c) => ({ ...c, [nome]: e.target.value }));
  const { campos: rotulos } = opcoes;

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Card className="p-5 sm:p-6">
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()} noValidate>
          <Campo id="inicial" rotulo={rotulos.inicial.rotulo} sufixo={rotulos.inicial.sufixo} inputMode="decimal" value={campos.inicial} onChange={mudar("inicial")} erro={erros.inicial} />
          <Campo id="aporte" rotulo={rotulos.aporte.rotulo} sufixo={rotulos.aporte.sufixo} inputMode="decimal" value={campos.aporte} onChange={mudar("aporte")} erro={erros.aporte} />
          <div className="grid grid-cols-[1fr_130px] gap-2">
            <Campo id="taxa" rotulo={rotulos.taxa.rotulo} sufixo={rotulos.taxa.sufixo} inputMode="decimal" value={campos.taxa} onChange={mudar("taxa")} erro={erros.taxa} />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink-soft">&nbsp;</span>
              <select value={campos.tipoTaxa} onChange={mudar("tipoTaxa")} className={campo} aria-label="Taxa ao mês ou ao ano">
                {opcoes.tiposTaxa.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-[1fr_130px] gap-2">
            <Campo id="tempo" rotulo={rotulos.tempo.rotulo} inputMode="numeric" value={campos.tempo} onChange={mudar("tempo")} erro={erros.tempo} />
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-ink-soft">&nbsp;</span>
              <select value={campos.unidade} onChange={mudar("unidade")} className={campo} aria-label="Unidade do período">
                {opcoes.unidades.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="text-xs text-ink-faint">{opcoes.observacao}</p>
        </form>
      </Card>

      <div className={cx("space-y-4", Object.keys(erros).length > 0 && "opacity-60 transition-opacity")}>
        <div className="grid gap-3 sm:grid-cols-3">
          {data
            ? data.resultados.map((r) => <Metrica key={r.rotulo} rotulo={r.rotulo} valor={r.valor} tendencia={r.tendencia} />)
            : Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[74px] rounded-xl" />)}
        </div>
        <Card>
          <CardHeader titulo={data?.grafico.titulo ?? "Evolução do patrimônio"} descricao={data?.grafico.descricao} />
          <div className="h-80 px-2 pb-2 pt-4 sm:px-4">
            {error && !Object.keys(erros).length ? (
              <Estado titulo="Não foi possível calcular" descricao={error.message} />
            ) : !data ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.grafico.pontos} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="gTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={cores.brand} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={cores.brand} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={cores.line} vertical={false} />
                  <XAxis dataKey="rotulo" tick={{ fill: cores.inkFaint, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
                  <YAxis {...propsDoEixo(data.grafico.eixoY)} tick={{ fill: cores.inkFaint, fontSize: 11 }} axisLine={false} tickLine={false} width={64} />
                  <Tooltip
                    content={
                      <Dica
                        titulo={(p) => p.dica}
                        linhas={(p) => data.grafico.series.map((s) => ({ rotulo: s.rotulo, valor: p.textos[s.campo], cor: corSerie(s.cor) }))}
                      />
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: cores.inkSoft }} />
                  {data.grafico.series.map((s) => (
                    <Area
                      key={s.campo}
                      type="monotone"
                      dataKey={s.campo}
                      name={s.rotulo}
                      stroke={corSerie(s.cor)}
                      strokeWidth={2}
                      fill={s.tracejado ? "transparent" : "url(#gTotal)"}
                      strokeDasharray={s.tracejado ? "5 4" : undefined}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Aposentadoria({ opcoes }: { opcoes: OpcoesCalculadora["aposentadoria"] }) {
  const [campos, setCampos] = useState<CamposAposentadoria>({ genero: "", nascimento: "", anos: "", meses: "" });
  const [resultado, setResultado] = useState<ResultadoAposentadoria | null>(null);
  const [erros, setErros] = useState<ErrosDeCampo>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const mudar = (nome: keyof CamposAposentadoria) => (e: { target: { value: string } }) => setCampos((c) => ({ ...c, [nome]: e.target.value }));

  const calcular = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    try {
      setResultado(await api.aposentadoria(campos));
      setErros({});
      setErroGeral(null);
    } catch (erro) {
      const porCampo = errosDeCampo(erro);
      setErros(porCampo);
      setErroGeral(Object.keys(porCampo).length ? null : (erro as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Card className="p-5 sm:p-6">
        <form className="space-y-4" onSubmit={calcular} noValidate>
          <div>
            <label htmlFor="genero" className="mb-1.5 block text-sm font-medium text-ink-soft">
              Gênero
            </label>
            <select id="genero" value={campos.genero} onChange={mudar("genero")} className={campo} aria-invalid={Boolean(erros.genero)}>
              {opcoes.generos.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
            <ErroCampo mensagem={erros.genero} />
          </div>
          <Campo id="nascimento" rotulo="Data de nascimento" type="date" value={campos.nascimento} onChange={mudar("nascimento")} erro={erros.nascimento} />
          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink-soft">Tempo de contribuição</span>
            <div className="grid grid-cols-2 gap-2">
              <Campo id="anos" rotulo="Anos" inputMode="numeric" value={campos.anos} onChange={mudar("anos")} erro={erros.anos} />
              <Campo id="meses" rotulo="Meses" inputMode="numeric" value={campos.meses} onChange={mudar("meses")} erro={erros.meses} />
            </div>
          </div>
          {erroGeral && <ErroCampo mensagem={erroGeral} />}
          <button type="submit" className={cx(botao.primario, "w-full")} disabled={enviando}>
            {enviando ? "Calculando…" : "Calcular"}
          </button>
        </form>
      </Card>

      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {(resultado?.resultados ?? opcoes.vazio).map((r) => (
            <Metrica key={r.rotulo} rotulo={r.rotulo} valor={r.valor} />
          ))}
        </div>
        <Card className="p-5 text-sm leading-relaxed text-ink-soft sm:p-6">
          <p className="font-semibold text-ink">{opcoes.explicacao.titulo}</p>
          <p className="mt-2">{opcoes.explicacao.texto}</p>
        </Card>
      </div>
    </div>
  );
}

export default function Calculadora() {
  const [modo, setModo] = useState<"juros" | "aposentadoria">("juros");
  const { data: opcoes, error, recarregar } = useRecurso(api.opcoesCalculadora);
  const abas = [
    { id: "juros", icone: Calculator },
    { id: "aposentadoria", icone: PiggyBank },
  ] as const;

  return (
    <div className="container-page pb-16">
      <TituloPagina titulo="Calculadora" descricao="Simule o crescimento de um investimento ou veja quanto falta para a aposentadoria.">
        <div className="flex rounded-xl border border-line bg-surface p-1" role="tablist">
          {abas.map(({ id, icone: Icone }) => (
            <button
              key={id}
              role="tab"
              aria-selected={modo === id}
              onClick={() => setModo(id)}
              className={cx(
                "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition",
                modo === id ? "bg-brand text-on-brand" : "text-ink-soft hover:text-ink",
              )}
            >
              <Icone className="size-4" /> {opcoes?.[id].rotulo ?? (id === "juros" ? "Juros compostos" : "Aposentadoria")}
            </button>
          ))}
        </div>
      </TituloPagina>
      {error ? (
        <Card>
          <Estado
            titulo="Não foi possível abrir a calculadora"
            descricao={error.message}
            acao={
              <button type="button" onClick={recarregar} className={botao.primario}>
                Tentar de novo
              </button>
            }
          />
        </Card>
      ) : !opcoes ? (
        <Skeleton className="h-96 w-full rounded-card" />
      ) : modo === "juros" ? (
        <JurosCompostos opcoes={opcoes.juros} />
      ) : (
        <Aposentadoria opcoes={opcoes.aposentadoria} />
      )}
    </div>
  );
}
