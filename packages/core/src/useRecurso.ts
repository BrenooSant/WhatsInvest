import { useCallback, useEffect, useRef, useState } from "react";

export type Recurso<T> = {
  data: T | null;
  loading: boolean;
  error: Error | null;
  /** Busca de novo, sem limpar o que já está na tela. */
  recarregar: () => void;
};

/**
 * Resolve um dado assíncrono e devolve como veio, junto com loading/erro.
 * Sem filtro, sem ordenação, sem cálculo: isso tudo é da API.
 *
 * Quando as deps mudam, o dado anterior continua na tela até o novo chegar
 * (a lista não pisca a cada letra digitada). Respostas que chegam fora de
 * ordem são descartadas.
 */
export function useRecurso<T>(carregar: () => Promise<T>, deps: unknown[] = []): Recurso<T> {
  const [estado, setEstado] = useState<Omit<Recurso<T>, "recarregar">>({ data: null, loading: true, error: null });
  const [versao, setVersao] = useState(0);
  const ultima = useRef(0);

  useEffect(() => {
    const chamada = ++ultima.current;
    setEstado((e) => ({ ...e, loading: true }));
    carregar()
      .then((data) => chamada === ultima.current && setEstado({ data, loading: false, error: null }))
      .catch((error) => chamada === ultima.current && setEstado((e) => ({ data: e.data, loading: false, error })));
    // `carregar` é recriada a cada render; as deps do domínio bastam.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, versao]);

  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { ...estado, recarregar };
}
