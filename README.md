# WhatsInvest

Consulta de empresas listadas na bolsa brasileira, com os demonstrativos financeiros que a CVM publica.

O usuário busca pelo ticker. A API descobre o CNPJ da companhia, baixa os arquivos oficiais da CVM, processa com pandas e devolve os números por ano. O painel junta isso com a cotação e o histórico de dividendos.

## Estrutura

```
Back-end/    API em Python: FastAPI, Pydantic e pandas
Front-end/   painel em React 19, TypeScript, Vite e Tailwind
```

## API

| Método | Rota | O que devolve |
|---|---|---|
| GET | `/health` | Estado da API e quantos tickers estão mapeados |
| GET | `/ticker/{ticker}/cnpj` | CNPJ da companhia, a partir do ticker |
| GET | `/financials/{cnpj}` | Receita, lucro líquido, ROE e margem líquida por ano, lidos dos arquivos DFP da CVM |

Com a API no ar, a documentação interativa fica em `/docs`.

## Como os indicadores são calculados

| Indicador | Conta | De onde vem |
|---|---|---|
| ROE | lucro líquido ÷ patrimônio líquido | DRE e balanço passivo (BPP), consolidados |
| Margem líquida | lucro líquido ÷ receita | DRE consolidada |

O patrimônio é o do fim do exercício. Quando ele é zero ou negativo, o ROE não é calculado.

As contas ficam em [`indicadores.py`](Back-end/services/indicadores.py), com [testes](Back-end/tests/test_indicadores.py) sobre os números publicados por Petrobras, Vale, Itaú, WEG e BB Seguridade em 2023.

## Fontes de dados

- [Dados abertos da CVM](https://dados.cvm.gov.br): demonstrações financeiras padronizadas (DFP)
- [brapi](https://brapi.dev): cotações e dividendos

## Rodar localmente

API:

```bash
cd Back-end
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn services.xml_scraper:app --reload
```

Testes da API:

```bash
pip install -r requirements-dev.txt
pytest
```

Painel:

```bash
cd Front-end
npm install
npm run dev
```

O painel lê estas variáveis de `Front-end/.env`:

| Variável | Para quê |
|---|---|
| `VITE_BACKEND_URL` | Endereço da API |
| `VITE_BRAPI_TOKEN` | Token da brapi |
| `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` | Projeto do Supabase com os resumos das empresas |
