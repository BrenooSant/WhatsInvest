# @whatsinvest/web

Painel do WhatsInvest em React 19, Vite e Tailwind v4.

O app **só exibe**: as chamadas estão em `src/services/api.ts`, os tipos em
`@whatsinvest/core`, e cada tela busca com `useRecurso`. Filtro, ordem,
paginação, formatação e cálculo vêm prontos da API (veja o `CLAUDE.md` da raiz).

```
src/
  services/api.ts        chamadas às rotas do backend
  hooks/useAtrasado.ts   espera o usuário parar de digitar
  components/            busca, card de empresa e tooltip dos gráficos
  lib/cores.ts           cores do tema para o recharts
  pages/                 início, empresas, empresa, calculadora, sobre e contato
```

## Variáveis (`.env`)

| Variável | Para quê |
|---|---|
| `VITE_BACKEND_URL` | Endereço da API (padrão: `http://localhost:8000`) |
| `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` | Opcionais: resumo executivo. Sem elas, a seção não aparece |
| `VITE_REAL_ID` e `VITE_REAL_PASSWORD` | Opcionais: login de admin dos resumos (veja `PENDENCIAS.md`) |

## Comandos

```bash
pnpm dev        # http://localhost:5173
pnpm typecheck
pnpm lint
pnpm build
```
