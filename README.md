# WhatsInvest

Consulta de empresas listadas na bolsa brasileira, com os demonstrativos financeiros que a CVM publica.

O usuário busca pelo nome ou ticker. A API junta a cotação e os indicadores de mercado (brapi) com os demonstrativos anuais oficiais da CVM e devolve cada tela pronta: filtrada, ordenada, paginada e com os textos já formatados. O front só exibe.

## Estrutura

```
apps/web/                  painel em React 19, Vite e Tailwind v4
packages/core/             tipos do que as telas exibem e o hook useRecurso
packages/design-tokens/    cores, raio e fonte (theme.css)
packages/ui-web/           componentes visuais compartilhados
backend/                   API em Python: FastAPI e pandas (fora do workspace do pnpm)
```

As regras de trabalho no repositório estão em [`CLAUDE.md`](CLAUDE.md), e o que ainda falta em [`PENDENCIAS.md`](PENDENCIAS.md). Cada pasta tem o seu README.

## Rodar localmente

Requisitos: Node 20+, pnpm 9 e Python 3.11+.

```bash
# uma vez
pnpm install
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt -r backend/requirements-dev.txt
cp backend/.env.example backend/.env      # e coloque o BRAPI_TOKEN

# cada vez, em dois terminais
pnpm dev:api      # http://localhost:8000 (documentação em /docs)
pnpm dev:web      # http://localhost:5173
```

Verificações:

```bash
pnpm typecheck && pnpm lint && pnpm build
pnpm test:api
```

## Fontes de dados

- [Dados abertos da CVM](https://dados.cvm.gov.br): demonstrações financeiras padronizadas (DFP)
- [brapi](https://brapi.dev): cotações, indicadores de mercado e proventos

## Deploy

A API roda a partir de `backend/` com o `Procfile` (`uvicorn app.main:app`). O painel é o `apps/web/dist` gerado por `pnpm build`, com `VITE_BACKEND_URL` apontando para a API.
