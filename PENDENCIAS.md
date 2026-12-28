# Pendências

O que ainda não segue as regras do `CLAUDE.md`, e por quê.

## Fontes de dados

- **Plano gratuito da brapi.** As 100 requisições de teste do plano Pro
  acabaram. No gratuito não vêm dividendos, P/VP, ROE, margem, dívida/EBITDA,
  EV/EBITDA nem setor, e o histórico vai até 3 meses. A lista em cache ainda
  tem esses dados da última atualização boa, mas o DY está zerado e não há
  como atualizar as 287 empresas sem estourar a cota. Decidir entre assinar
  um plano pago ou trocar a fonte (por exemplo, o arquivo diário COTAHIST da
  B3 para preços e a CVM para indicadores).
- **Tickers sem cotação.** 38 tickers do `tickers.py` não têm cotação na brapi
  (AZUL4, BRFS3, GOLL4, ZAMP3…). Provavelmente saíram da bolsa; revisar a lista.

## Front que ainda trata dado

- **Resumo executivo (`apps/web/src/pages/Empresa/Res_Exec.tsx`).** Lê e grava
  direto no Supabase (tabela `resumo_exec`), sem passar pela API. Fica guardado
  e só aparece com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no `.env`.
  Quando voltar, a leitura e a gravação vão para rotas do `backend/`.
- **Login de admin (`apps/web/src/pages/Empresa/Edit.tsx`).** Compara o que foi
  digitado com `VITE_REAL_ID` e `VITE_REAL_PASSWORD` no próprio navegador. As
  variáveis `VITE_*` vão no JavaScript publicado, então qualquer pessoa pode
  ler a senha. Precisa de autenticação de verdade no backend.

## Conteúdo

- **Contato (`apps/web/src/pages/Home/contato.tsx`).** Os links de WhatsApp e
  Instagram ainda têm `<SEU_NUMERO_WHATSAPP>` e `<SEU_PERFIL_INSTAGRAM>`.

## Lint

- `pnpm lint` dá 7 avisos do oxlint em `header.tsx`, `layout.tsx`,
  `loggedIn.tsx` e `Res_Exec.tsx` (componentes criados no render, `setState`
  em efeito). Nenhum é erro.
