# @whatsinvest/design-tokens

Fonte única de cores, raio e fonte do WhatsInvest. Sem build: `theme.css` é
importado uma vez pelo app web, depois do Tailwind:

```css
@import "tailwindcss";
@import "@whatsinvest/design-tokens/theme.css";
```

Os tokens viram utilitários do Tailwind v4 (`bg-surface`, `text-ink`,
`border-line`, `rounded-card`…). Cada cor é uma variável CSS com um valor no
`:root` (tema claro) e outro em `.dark` (tema escuro), então trocar a classe
`.dark` no `<html>` troca o tema inteiro, sem condicionais nos componentes.

## Categorias

- **Superfícies:** `canvas` (fundo da página), `surface` (cards), `surface-2`
  (fundos secundários), `line` e `line-strong` (bordas).
- **Texto:** `ink`, `ink-soft`, `ink-faint`.
- **Marca:** `brand`, `brand-strong`, `brand-soft`, `on-brand` (texto sobre a marca).
- **Tendência:** `up`/`up-soft` (alta) e `down`/`down-soft` (queda), mais `warn`.
- **Raio:** `rounded-card`.
- **Fonte:** `font-sans` (Inter).

Token novo entra nos três lugares: `@theme inline`, `:root` e `.dark`.
