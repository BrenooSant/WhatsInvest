// O que as telas exibem, no formato em que a API devolve (backend/modules/*/projecao.py).
// Os textos já vêm prontos: a tela não formata, não filtra e não ordena.

export type Tendencia = "alta" | "queda" | "neutra";

/** Variação já formatada; a tendência decide só a cor e a seta. */
export type Variacao = { texto: string; tendencia: Tendencia | null };

export type Opcao = { valor: string; rotulo: string };

export type MarcaEixo = { valor: number; rotulo: string };
export type Eixo = { marcas: MarcaEixo[]; dominio: [number, number] };

export type Identificacao = {
  ticker: string;
  nome: string;
  logo: string | null;
  /** Texto do lugar do logo quando ele não existe. */
  iniciais: string;
};

// --- lista -------------------------------------------------------------------

export type EmpresaLinha = Identificacao & {
  setor: string | null;
  preco: string;
  variacao: Variacao;
  pl: string;
  pvp: string;
  roe: string;
  dy: string;
  valorMercado: string;
};

export type ColunaEmpresa = { campo: Exclude<keyof EmpresaLinha, keyof Identificacao | "setor">; rotulo: string; dica?: string };

export type Direcao = "asc" | "desc";

export type ListaEmpresas = {
  titulo: string;
  descricao: string;
  itens: EmpresaLinha[];
  resultado: string | null;
  vazio: { titulo: string; descricao: string } | null;
  paginacao: {
    pagina: number;
    totalPaginas: number;
    faixa: string | null;
    /** null é o "…" entre páginas. */
    paginas: (number | null)[];
    anterior: number | null;
    proxima: number | null;
  };
  filtros: {
    busca: string;
    setor: string;
    ordem: string;
    direcao: Direcao;
    setores: Opcao[];
    ordens: Opcao[];
    /** Direção que a API usa para cada ordem quando nenhuma é pedida. */
    direcaoPadrao: Record<string, Direcao>;
  };
  colunas: ColunaEmpresa[];
};

export type FiltrosEmpresas = {
  busca?: string;
  setor?: string;
  ordem?: string;
  direcao?: string;
  pagina?: string;
};

// --- página inicial e busca --------------------------------------------------------

export type EmpresaCompacta = Identificacao & { preco: string; destaque: Variacao };

export type NumeroInicio = { icone: "empresas" | "setores" | "demonstrativos" | "proventos"; valor: string; rotulo: string };

export type Inicio = {
  selo: string;
  atualizadoEm: string;
  numeros: NumeroInicio[];
  altas: EmpresaCompacta[];
  baixas: EmpresaCompacta[];
  dividendos: EmpresaCompacta[];
  maiores: EmpresaLinha[];
};

export type Sugestoes = { itens: EmpresaCompacta[]; vazio: string | null };

// --- uma empresa ---------------------------------------------------------------

export type Indicador = { rotulo: string; valor: string; dica: string | null; tendencia: Tendencia | null };

export type Provento = { tipo: string; dataCom: string; pagamento: string; valor: string };

export type EmpresaDetalhe = Identificacao & {
  setor: string | null;
  industria: string | null;
  cotacao: { rotulo: string; preco: string; variacao: Variacao; atualizadoEm: string };
  /** posicao: 0 a 100, onde o preço está entre a mínima e a máxima. */
  faixa52: { minimo: string; maximo: string; posicao: number } | null;
  indicadores: Indicador[];
  rentabilidade: { titulo: string; descricao: string; itens: { rotulo: string; variacao: Variacao }[] };
  proventos: { titulo: string; descricao: string; vazio: string | null; itens: Provento[] };
  sobre: {
    titulo: string;
    descricao: string | null;
    site: { url: string; texto: string } | null;
    cidade: string | null;
    funcionarios: string | null;
    cnpj: string | null;
  } | null;
};

export type PontoCotacao = { valor: number; rotulo: string; dica: string; valorTexto: string };

export type GraficoCotacao = {
  titulo: string;
  periodo: string;
  periodos: Opcao[];
  descricao: string | null;
  variacao: Variacao | null;
  vazio: string | null;
  pontos: PontoCotacao[];
  eixoY: Eixo;
};

export type CorSerie = "marca" | "azul" | "alerta";

export type Demonstrativos = {
  titulo: string;
  descricao: string;
  vazio: { titulo: string; descricao: string } | null;
  tabela: {
    colunas: { campo: "ano" | "receita" | "lucro" | "margem" | "roe"; rotulo: string; dica?: string }[];
    linhas: { ano: string; receita: string; lucro: string; lucroTendencia: Tendencia | null; margem: string; roe: string }[];
  } | null;
  grafico: {
    series: { campo: "receita" | "lucro" | "roe"; rotulo: string; tipo: "barra" | "linha"; cor: CorSerie; eixo: "valor" | "percentual" }[];
    pontos: { rotulo: string; receita: number | null; lucro: number | null; roe: number | null; textos: Record<"receita" | "lucro" | "roe", string> }[];
    eixos: { valor: Eixo; percentual: Eixo };
  } | null;
};

// --- calculadora ---------------------------------------------------------------

export type Resultado = { rotulo: string; valor: string; tendencia?: Tendencia | null };

export type OpcoesCalculadora = {
  juros: {
    rotulo: string;
    campos: Record<"inicial" | "aporte" | "taxa" | "tempo", { rotulo: string; sufixo?: string }>;
    tiposTaxa: Opcao[];
    unidades: Opcao[];
    padrao: CamposJuros;
    observacao: string;
  };
  aposentadoria: {
    rotulo: string;
    generos: Opcao[];
    vazio: Resultado[];
    explicacao: { titulo: string; texto: string };
  };
};

export type CamposJuros = { inicial: string; aporte: string; taxa: string; tipoTaxa: string; tempo: string; unidade: string };
export type CamposAposentadoria = { genero: string; nascimento: string; anos: string; meses: string };

export type ResultadoJuros = {
  resultados: Resultado[];
  grafico: {
    titulo: string;
    descricao: string;
    series: { campo: "total" | "investido"; rotulo: string; cor: CorSerie; tracejado: boolean }[];
    pontos: { rotulo: string; dica: string; total: number; investido: number; textos: Record<"total" | "investido", string> }[];
    eixoY: Eixo;
  };
};

export type ResultadoAposentadoria = { resultados: Resultado[]; explicacao: { titulo: string; texto: string } };

/** Erro de validação: a mensagem de cada campo, pronta para a tela. */
export type ErrosDeCampo = Record<string, string>;
