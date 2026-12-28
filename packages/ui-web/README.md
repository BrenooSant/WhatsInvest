# @whatsinvest/ui-web

Componentes React (Tailwind v4) do WhatsInvest, usados por `apps/web`. Sem
build: o app importa o código-fonte direto e o Vite compila.

Os componentes **só exibem**: recebem os textos prontos da API (preço,
variação, indicadores) e decidem aparência. A `tendencia` que vem junto de
uma variação (`alta`, `queda`, `neutra`) escolhe só a cor e a seta.

| Componente | Para quê |
|---|---|
| `Card`, `CardHeader` | Caixa com borda e cabeçalho com título, descrição e ação |
| `Delta` | Variação com seta e cor; `pill` para o fundo colorido |
| `Metrica` | Rótulo e valor de um indicador |
| `LogoEmpresa` | Logo ou, sem ele, as iniciais |
| `Skeleton` | Bloco de carregamento |
| `Estado` | Vazio ou erro, com ação |
| `Badge` | Etiqueta pequena (setor, tipo de provento) |
| `TituloPagina` | Título e descrição do topo da página |
| `ErroCampo` | Mensagem de validação da API embaixo do campo |
| `botao`, `campo`, `cx` | Classes de botão e de input, e o `clsx` |

O app precisa incluir esta pasta na varredura do Tailwind
(`@source "../../../packages/ui-web/src";` no CSS) para as classes daqui
existirem no CSS final.
