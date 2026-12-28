# backend

API do WhatsInvest em FastAPI. Devolve cada tela pronta: o front não filtra,
não ordena, não formata e não calcula (veja o `CLAUDE.md` da raiz).

## Estrutura

```
app/main.py              monta a aplicação e registra os módulos
modules/
  empresas/              lista, busca, página inicial, detalhe e gráfico de cotação
  demonstrativos/        resultados anuais da CVM (receita, lucro, ROE, margem)
  calculadora/           juros compostos e aposentadoria
  health/                estado da API e dos caches
shared/
  formatacao/            moeda, percentual, datas e plural em pt-BR
  erros/                 DadosInvalidos → 422 { "erros": { campo: mensagem } }
  graficos/              marcas redondas para os eixos dos gráficos
  config.py              .env, pasta de cache e CORS
infra/
  brapi/                 cliente da brapi (cotações)
  cvm/                   download e leitura dos ZIPs de DFP
```

Cada módulo tem `rotas.py` (só lê parâmetros), `regras.py` (funções puras e
validação), `servico.py` (estado e dados externos), `projecao.py` (a resposta
da tela) e `tests/`.

## Rotas

| Método | Rota | O que devolve |
|---|---|---|
| GET | `/health` | Estado da API e dos caches |
| GET | `/empresas?busca=&setor=&ordem=&direcao=&pagina=&por_pagina=` | Uma página da lista, com filtros, colunas e paginação prontos |
| GET | `/empresas/inicio` | Página inicial: números, maiores altas e baixas, dividend yields e maiores empresas |
| GET | `/empresas/sugestoes?busca=` | Autocompletar da busca (até 8) |
| GET | `/empresas/{ticker}` | Cabeçalho, indicadores, rentabilidade, proventos e "sobre" |
| GET | `/empresas/{ticker}/cotacoes?periodo=1M\|3M\|6M\|12M` | Gráfico de cotação com eixo calculado |
| GET | `/empresas/{ticker}/demonstrativos` | Tabela e gráfico dos resultados anuais da CVM |
| GET | `/calculadora/opcoes` | Rótulos, opções e valores iniciais dos formulários |
| GET | `/calculadora/juros?inicial=&aporte=&taxa=&tipo_taxa=&tempo=&unidade=` | Resultado e gráfico dos juros compostos |
| GET | `/calculadora/aposentadoria?genero=&nascimento=&anos=&meses=` | Tempo que falta pela regra geral do INSS |
| GET | `/empresas/{ticker}/financials`, `/financials/{cnpj}`, `/ticker/{ticker}/cnpj` | Rotas antigas, com os números crus |

Parâmetro inválido volta 422 com a mensagem do campo, por exemplo
`{"erros": {"busca": "Digite ao menos 2 letras."}}`.

## Cache

Tudo fica em `.cache/` (fora do git):

- **CVM:** os ZIPs são baixados de novo a cada `CVM_TTL_HORAS`, e os números
  de todas as companhias são calculados de uma vez e salvos em
  `financials.json`.
- **brapi:** a lista de empresas é servida do `cotacoes.json` e atualizada em
  segundo plano quando passa de `BRAPI_TTL_MIN`. Tickers que mudaram de nome
  ficam em `apelidos.json`. Se a brapi recusar pelo plano, a atualização para
  na primeira recusa e o cache anterior continua no ar.

## Como os indicadores da CVM são calculados

| Indicador | Conta | De onde vem |
|---|---|---|
| ROE | lucro líquido ÷ patrimônio líquido | DRE e balanço passivo (BPP), consolidados |
| Margem líquida | lucro líquido ÷ receita | DRE consolidada |

O patrimônio é o do fim do exercício. Quando ele é zero ou negativo, o ROE não
é calculado. As contas ficam em `modules/demonstrativos/indicadores.py`, com
testes sobre os números publicados por Petrobras, Vale, Itaú, WEG e BB
Seguridade em 2023.

## Variáveis (`.env`)

| Variável | Para quê |
|---|---|
| `BRAPI_TOKEN` | Token da brapi (obrigatória) |
| `BRAPI_TTL_MIN` | Minutos até a lista de cotações ser atualizada (padrão: 15) |
| `BRAPI_TTL_DETALHE_MIN` | Minutos de cache do detalhe de uma empresa (padrão: 15) |
| `CVM_TTL_HORAS` | Horas até os ZIPs da CVM serem baixados de novo (padrão: 24) |
| `CORS_ORIGINS` | Origens permitidas, separadas por vírgula (padrão: `*`) |
| `CACHE_DIR` | Pasta do cache (padrão: `backend/.cache`) |

## Rodar

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt -r requirements-dev.txt
.venv/bin/uvicorn app.main:app --reload
.venv/bin/python -m pytest
```
