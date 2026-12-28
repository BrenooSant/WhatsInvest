import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, RefreshCw, Search, SearchX } from "lucide-react";
import { useRecurso, type ColunaEmpresa, type EmpresaLinha, type ListaEmpresas } from "@whatsinvest/core";
import { Card, Delta, ErroCampo, Estado, LogoEmpresa, Skeleton, TituloPagina, botao, campo, cx } from "@whatsinvest/ui-web";
import CardEmpresa, { CardEmpresaSkeleton } from "../../components/CardEmpresa";
import { useAtrasado } from "../../hooks/useAtrasado";
import { api, errosDeCampo } from "../../services/api";

// Os filtros ficam na URL com os mesmos nomes que a API recebe, então o link pode ser compartilhado.
const PARAMETROS = ["busca", "setor", "ordem", "direcao", "pagina"] as const;

function Celula({ empresa, coluna }: { empresa: EmpresaLinha; coluna: ColunaEmpresa }) {
  const valor = empresa[coluna.campo];
  return typeof valor === "string" ? <>{valor}</> : <Delta variacao={valor} />;
}

export default function EmpresaLista() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  // O texto da busca é local enquanto se digita; vai para a URL (e para a API) depois de uma pausa.
  const [busca, setBusca] = useState(params.get("busca") ?? "");
  const buscaAtrasada = useAtrasado(busca, 300);

  const atualizar = (mudancas: Partial<Record<(typeof PARAMETROS)[number], string | null>>, manterPagina = false) => {
    const novo = new URLSearchParams(params);
    Object.entries(mudancas).forEach(([k, v]) => (v ? novo.set(k, v) : novo.delete(k)));
    if (!manterPagina) novo.delete("pagina");
    setParams(novo, { replace: true });
  };

  useEffect(() => {
    if (buscaAtrasada.trim() !== (params.get("busca") ?? "")) atualizar({ busca: buscaAtrasada.trim() || null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscaAtrasada]);

  const filtros = Object.fromEntries(PARAMETROS.map((p) => [p, params.get(p) ?? undefined]));
  const chave = params.toString();
  const { data, loading, error, recarregar } = useRecurso<ListaEmpresas>(() => api.empresas(filtros), [chave]);
  const erros = errosDeCampo(error);
  // Erro de campo (busca curta) não apaga a lista: ela continua com o resultado anterior.
  const erroGeral = error && !Object.keys(erros).length ? error : null;
  const carregandoPrimeira = loading && !data;

  const f = data?.filtros;
  const ordenarPor = (ordem: string) => {
    if (!f) return;
    if (ordem === f.ordem) atualizar({ direcao: f.direcao === "desc" ? "asc" : "desc" });
    else atualizar({ ordem, direcao: null });
  };
  const seta = (ordem: string) =>
    f?.ordem === ordem && (f.direcao === "desc" ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />);

  const irPara = (pagina: number | null) => {
    if (!pagina) return;
    atualizar({ pagina: pagina > 1 ? String(pagina) : null }, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const limpar = () => {
    setBusca("");
    atualizar({ busca: null, setor: null });
  };

  return (
    <div className="container-page pb-16">
      <TituloPagina titulo={data?.titulo ?? "Empresas"} descricao={data?.descricao ?? "Todas as empresas acompanhadas, com cotação e indicadores."}>
        <button type="button" onClick={recarregar} className={botao.secundario} disabled={loading}>
          <RefreshCw className={cx("size-4", loading && "animate-spin")} /> Atualizar
        </button>
      </TituloPagina>

      <div className="mb-5 grid items-start gap-3 md:grid-cols-[1fr_220px_220px]">
        <div>
          <label className="relative block">
            <span className="sr-only">Buscar por nome ou ticker</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome ou ticker"
              aria-invalid={Boolean(erros.busca)}
              aria-describedby={erros.busca ? "erro-busca" : undefined}
              className={cx(campo, "pl-10")}
            />
          </label>
          <ErroCampo id="erro-busca" mensagem={erros.busca} />
        </div>
        <label>
          <span className="sr-only">Setor</span>
          <select value={f?.setor ?? ""} onChange={(e) => atualizar({ setor: e.target.value || null })} className={campo} disabled={!f}>
            {(f?.setores ?? [{ valor: "", rotulo: "Todos os setores" }]).map((s) => (
              <option key={s.valor} value={s.valor}>
                {s.rotulo}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="sr-only">Ordenar por</span>
            <select value={f?.ordem ?? ""} onChange={(e) => atualizar({ ordem: e.target.value, direcao: null })} className={campo} disabled={!f}>
              {f?.ordens.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => f && atualizar({ direcao: f.direcao === "desc" ? "asc" : "desc" })}
            className={cx(botao.secundario, "px-3")}
            disabled={!f}
            aria-label={f?.direcao === "asc" ? "Ordem crescente; clique para decrescente" : "Ordem decrescente; clique para crescente"}
            title={f?.direcao === "asc" ? "Crescente" : "Decrescente"}
          >
            {f?.direcao === "asc" ? <ArrowUp className="size-4" /> : <ArrowDown className="size-4" />}
          </button>
        </div>
      </div>

      {data?.resultado && (
        <div className="mb-4 flex items-center gap-3 text-sm text-ink-soft">
          <span>{data.resultado}</span>
          <button type="button" className="font-semibold text-brand hover:underline" onClick={limpar}>
            Limpar filtros
          </button>
        </div>
      )}

      {!data && erros.busca ? (
        <Card>
          <Estado icone={<Search className="size-6" />} titulo={erros.busca} />
        </Card>
      ) : erroGeral ? (
        <Card>
          <Estado
            titulo="Não foi possível carregar as empresas"
            descricao={erroGeral.message}
            acao={
              <button type="button" onClick={recarregar} className={botao.primario}>
                Tentar de novo
              </button>
            }
          />
        </Card>
      ) : data?.vazio ? (
        <Card>
          <Estado
            icone={<SearchX className="size-6" />}
            titulo={data.vazio.titulo}
            descricao={data.vazio.descricao}
            acao={
              <button type="button" onClick={limpar} className={botao.secundario}>
                Limpar filtros
              </button>
            }
          />
        </Card>
      ) : (
        <>
          <Card className={cx("hidden overflow-hidden md:block", loading && data && "opacity-70 transition-opacity")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="bg-surface-2 text-left text-xs font-semibold uppercase tracking-wide text-ink-faint">
                  <tr>
                    <th className="px-5 py-3" aria-sort={f?.ordem === "ticker" ? (f.direcao === "desc" ? "descending" : "ascending") : "none"}>
                      <button type="button" onClick={() => ordenarPor("ticker")} className="inline-flex items-center gap-1 uppercase hover:text-ink">
                        Empresa {seta("ticker")}
                      </button>
                    </th>
                    {data?.colunas.map((c) => (
                      <th key={c.campo} className="px-4 py-3 text-right" aria-sort={f?.ordem === c.campo ? (f.direcao === "desc" ? "descending" : "ascending") : "none"}>
                        <button
                          type="button"
                          onClick={() => ordenarPor(c.campo)}
                          title={c.dica}
                          className={cx("inline-flex items-center gap-1 uppercase hover:text-ink", f?.ordem === c.campo && "text-ink")}
                        >
                          {c.rotulo} {seta(c.campo)}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {carregandoPrimeira
                    ? Array.from({ length: 10 }).map((_, i) => (
                        <tr key={i}>
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <Skeleton className="size-8" />
                              <div className="space-y-1.5">
                                <Skeleton className="h-3.5 w-14" />
                                <Skeleton className="h-3 w-36" />
                              </div>
                            </div>
                          </td>
                          {Array.from({ length: 7 }).map((_, j) => (
                            <td key={j} className="px-4 py-3">
                              <Skeleton className="ml-auto h-3.5 w-14" />
                            </td>
                          ))}
                        </tr>
                      ))
                    : data?.itens.map((e) => (
                        <tr key={e.ticker} onClick={() => navigate(`/empresa/${e.ticker}`)} className="cursor-pointer transition hover:bg-surface-2">
                          <td className="px-5 py-3">
                            <a
                              href={`/empresa/${e.ticker}`}
                              onClick={(ev) => {
                                ev.preventDefault();
                                navigate(`/empresa/${e.ticker}`);
                              }}
                              className="flex items-center gap-3"
                            >
                              <LogoEmpresa src={e.logo} iniciais={e.iniciais} tamanho="sm" />
                              <div className="min-w-0">
                                <p className="font-semibold text-ink">{e.ticker}</p>
                                <p className="max-w-[260px] truncate text-xs text-ink-faint" title={e.nome}>
                                  {e.nome}
                                </p>
                              </div>
                            </a>
                          </td>
                          {data.colunas.map((c) => (
                            <td key={c.campo} className="whitespace-nowrap px-4 py-3 text-right text-ink tabular">
                              <Celula empresa={e} coluna={c} />
                            </td>
                          ))}
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 md:hidden">
            {carregandoPrimeira
              ? Array.from({ length: 6 }).map((_, i) => <CardEmpresaSkeleton key={i} />)
              : data?.itens.map((e) => <CardEmpresa key={e.ticker} empresa={e} />)}
          </div>

          {data && data.paginacao.totalPaginas > 1 && (
            <nav className="mt-6 flex flex-wrap items-center justify-between gap-3" aria-label="Paginação">
              <p className="text-sm text-ink-faint">{data.paginacao.faixa}</p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => irPara(data.paginacao.anterior)}
                  disabled={!data.paginacao.anterior}
                  className={cx(botao.secundario, "px-3")}
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="size-4" />
                </button>
                {data.paginacao.paginas.map((p, i) =>
                  p === null ? (
                    <span key={`r${i}`} className="px-2 text-ink-faint">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => irPara(p)}
                      aria-current={p === data.paginacao.pagina ? "page" : undefined}
                      className={cx(
                        "min-w-10 rounded-xl px-3 py-2 text-sm font-semibold transition",
                        p === data.paginacao.pagina ? "bg-brand text-on-brand" : "text-ink-soft hover:bg-surface-2",
                      )}
                    >
                      {p}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  onClick={() => irPara(data.paginacao.proxima)}
                  disabled={!data.paginacao.proxima}
                  className={cx(botao.secundario, "px-3")}
                  aria-label="Próxima página"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
