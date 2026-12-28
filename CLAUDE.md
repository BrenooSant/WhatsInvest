# WhatsInvest — regras do repositório

Monorepo com pnpm e Turborepo: `apps/web` (React + Vite), `packages/*`
(código compartilhado do front) e `backend/` (FastAPI em Python, fora do
workspace do pnpm).

## O frontend não trata dado

`apps/` e `packages/` só fazem requisição e exibem o que a API devolve. Toda
regra e todo tratamento de dado ficam no `backend/`:

- nada de filtrar, ordenar, somar, paginar ou buscar em lista no app. Se a
  tela precisa de "só Energia" ou "ordenado por DY", a API devolve assim, com
  parâmetro na rota (`/empresas?setor=&ordem=&direcao=&pagina=`);
- nada de formatar ou converter valor (moeda, percentual, data, "R$ 1,2 bi",
  plural): a API devolve o texto pronto para a tela, e o app manda o campo do
  jeito que foi digitado (a calculadora manda `"1.234,56"` como string);
- nada de calcular: variação de período, DY, rentabilidade, juros compostos,
  tempo para a aposentadoria e as marcas dos eixos dos gráficos vêm da API;
- nada de decidir regra de negócio: a API valida e responde. Em erro de
  validação ela devolve 422 com `{ "erros": { "campo": "mensagem" } }`, e a
  tela só mostra a mensagem embaixo do campo.

A cor de alta e de queda vem da `tendencia` (`alta`, `queda`, `neutra`) que a
API manda junto do texto: o app só escolhe a cor, não compara número.

O app pode ter estado de tela (texto sendo digitado, aba aberta, período
escolhido) e esperar o usuário parar de digitar antes de chamar a API. Isso é
visual, não regra.

## O frontend não inventa contrato

O app só chama rota que já existe em `backend/` (veja `backend/README.md`). Se
uma tela precisa de um dado que a API ainda não tem, **pergunte antes**. Não
crie chamada, tipo nem rota "para quando existir".

- As chamadas ficam em `apps/web/src/services/api.ts`.
- Os tipos em `packages/core/src/types.ts` descrevem **o que a tela exibe**,
  espelhando as projeções de `backend/modules/*/projecao.py`. Mudou a
  projeção, mude o tipo no mesmo commit.
- `useRecurso` (do `packages/core`) é o único jeito de buscar dado numa tela.

## Backend

Cada domínio em `backend/modules/<domínio>/`:

| Arquivo | Papel |
|---|---|
| `rotas.py` | Lê os parâmetros e chama regras, serviço e projeção. Sem lógica. |
| `regras.py` | Funções puras: validação (levanta `DadosInvalidos`), filtro, ordem, cálculos. |
| `servico.py` | Estado e acesso a dados externos (cache, brapi, CVM). |
| `projecao.py` | Monta a resposta da tela, com os textos formatados por `shared/formatacao`. |
| `tests/` | pytest de regras, projeções e rotas, sem rede. |

`shared/` tem o que é de todos os domínios (formatação pt-BR, erros, eixos
de gráfico, configuração) e `infra/` tem os clientes das fontes externas (CVM
e brapi). Módulo não importa `rotas.py` de outro módulo, exceto o helper
`ticker_valido`.

## Dados externos

- **brapi:** a conta está no plano gratuito (1 ticker por requisição, cota por
  ciclo de cobrança, sem dividendos nem módulos de indicadores, histórico de
  até 3 meses). Toda chamada nova à brapi gasta cota: antes de criar uma,
  pergunte. Erro de plano (`ErroBrapi.recusado`) nunca é repetido.
- **CVM:** os ZIPs de DFP são públicos e ficam em `backend/.cache/`.
- **Supabase:** só o resumo executivo, e é opcional (veja `PENDENCIAS.md`).

## Comandos

```bash
pnpm install          # front
pnpm dev:web          # front em http://localhost:5173
pnpm dev:api          # API em http://localhost:8000 (precisa do backend/.venv)
pnpm typecheck && pnpm lint && pnpm build
pnpm test:api         # pytest do backend
```
