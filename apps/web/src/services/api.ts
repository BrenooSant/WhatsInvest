// Chamadas às rotas que existem em backend/. Nada aqui trata dado: a resposta
// já vem filtrada, ordenada e formatada, e vai para a tela como chegou.
import type {
  CamposAposentadoria,
  CamposJuros,
  Demonstrativos,
  EmpresaDetalhe,
  ErrosDeCampo,
  FiltrosEmpresas,
  GraficoCotacao,
  Inicio,
  ListaEmpresas,
  OpcoesCalculadora,
  ResultadoAposentadoria,
  ResultadoJuros,
  Sugestoes,
} from "@whatsinvest/core";

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "");

export class ErroApi extends Error {
  constructor(
    public status: number,
    mensagem: string,
    /** Em erro de validação (422), a mensagem de cada campo. */
    public erros: ErrosDeCampo = {},
  ) {
    super(mensagem);
  }
}

async function get<T>(caminho: string, params: Record<string, string | undefined> = {}): Promise<T> {
  const url = new URL(`${BACKEND_URL}${caminho}`);
  Object.entries(params).forEach(([chave, valor]) => valor && url.searchParams.set(chave, valor));
  let resposta: Response;
  try {
    resposta = await fetch(url);
  } catch {
    throw new ErroApi(0, "Não foi possível falar com o servidor. Ele está rodando?");
  }
  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => ({}));
    throw new ErroApi(resposta.status, corpo.detail || Object.values(corpo.erros ?? {})[0] || `Erro ${resposta.status}`, corpo.erros);
  }
  return resposta.json() as Promise<T>;
}

export const api = {
  inicio: () => get<Inicio>("/empresas/inicio"),
  empresas: (filtros: FiltrosEmpresas) => get<ListaEmpresas>("/empresas", { ...filtros }),
  sugestoes: (busca: string) => get<Sugestoes>("/empresas/sugestoes", { busca }),
  empresa: (ticker: string) => get<EmpresaDetalhe>(`/empresas/${encodeURIComponent(ticker)}`),
  cotacoes: (ticker: string, periodo: string) => get<GraficoCotacao>(`/empresas/${encodeURIComponent(ticker)}/cotacoes`, { periodo }),
  demonstrativos: (ticker: string) => get<Demonstrativos>(`/empresas/${encodeURIComponent(ticker)}/demonstrativos`),
  opcoesCalculadora: () => get<OpcoesCalculadora>("/calculadora/opcoes"),
  juros: (c: CamposJuros) =>
    get<ResultadoJuros>("/calculadora/juros", {
      inicial: c.inicial,
      aporte: c.aporte,
      taxa: c.taxa,
      tipo_taxa: c.tipoTaxa,
      tempo: c.tempo,
      unidade: c.unidade,
    }),
  aposentadoria: (c: CamposAposentadoria) => get<ResultadoAposentadoria>("/calculadora/aposentadoria", { ...c }),
};

/** Mensagens por campo de um erro de validação; vazio para qualquer outro erro. */
export const errosDeCampo = (erro: unknown): ErrosDeCampo => (erro instanceof ErroApi ? erro.erros : {});
