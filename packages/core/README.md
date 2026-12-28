# @whatsinvest/core

Código do front que não é visual. Sem build: o app importa o código-fonte.

- **`types.ts`**: o que cada tela exibe, no formato em que a API devolve.
  Espelha `backend/modules/*/projecao.py`; mudou a projeção, mude o tipo junto.
- **`useRecurso(carregar, deps)`**: busca um dado e devolve
  `{ data, loading, error, recarregar }`. Enquanto o novo chega, o anterior
  continua na tela, e respostas fora de ordem são descartadas. Não filtra,
  não ordena, não transforma.
