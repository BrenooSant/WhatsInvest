import { useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { useRecurso, type Sugestoes } from "@whatsinvest/core";
import { Delta, LogoEmpresa, cx } from "@whatsinvest/ui-web";
import { useAtrasado } from "../hooks/useAtrasado";
import { api } from "../services/api";

const SEM_SUGESTOES: Sugestoes = { itens: [], vazio: null };

/** Busca com autocompletar: quem procura e ordena é a API (/empresas/sugestoes). */
export default function BuscaEmpresa({ grande = false, autoFocus = false }: { grande?: boolean; autoFocus?: boolean }) {
  const navigate = useNavigate();
  const [termo, setTermo] = useState("");
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const listaId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const busca = useAtrasado(termo.trim(), 200);
  const { data, loading, error } = useRecurso(() => (busca ? api.sugestoes(busca) : Promise.resolve(SEM_SUGESTOES)), [busca]);
  const itens = busca ? (data?.itens ?? []) : [];

  const abrir = (ticker: string) => {
    setTermo("");
    setAberto(false);
    inputRef.current?.blur();
    navigate(`/empresa/${ticker}`);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAtivo((i) => Math.min(i + 1, itens.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAtivo((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (itens[ativo]) abrir(itens[ativo].ticker);
    } else if (e.key === "Escape") {
      setAberto(false);
    }
  };

  const mostrar = aberto && termo.trim().length > 0;
  // Enquanto o atraso não passou, a resposta na tela é de outro termo.
  const esperando = loading || busca !== termo.trim();

  return (
    <div className="relative w-full">
      <div
        className={cx(
          "flex items-center gap-3 rounded-2xl border border-line bg-surface shadow-sm transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15",
          grande ? "px-5 py-4" : "px-4 py-2.5",
        )}
      >
        <Search className={cx("shrink-0 text-ink-faint", grande ? "size-5" : "size-4")} aria-hidden />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={mostrar}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-label="Buscar empresa por nome ou ticker"
          autoFocus={autoFocus}
          placeholder="Busque por nome ou ticker: Petrobras, WEGE3, Itaú…"
          value={termo}
          onChange={(e) => {
            setTermo(e.target.value);
            setAtivo(0);
            setAberto(true);
          }}
          onFocus={() => setAberto(true)}
          onBlur={() => setTimeout(() => setAberto(false), 150)}
          onKeyDown={onKeyDown}
          className={cx("w-full bg-transparent text-ink placeholder:text-ink-faint focus:outline-none", grande ? "text-base" : "text-sm")}
        />
        {grande && <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 text-[11px] text-ink-faint sm:block">Enter</kbd>}
      </div>

      {mostrar && (
        <ul
          id={listaId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-xl"
        >
          {error && <li className="px-3 py-3 text-sm text-ink-faint">{error.message}</li>}
          {!error && itens.length === 0 && (
            <li className="px-3 py-3 text-sm text-ink-faint">{esperando ? "Buscando…" : data?.vazio}</li>
          )}
          {itens.map((e, i) => (
            <li
              key={e.ticker}
              role="option"
              aria-selected={i === ativo}
              onMouseDown={(ev) => ev.preventDefault()}
              onMouseEnter={() => setAtivo(i)}
              onClick={() => abrir(e.ticker)}
              className={cx("flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2", i === ativo && "bg-surface-2")}
            >
              <LogoEmpresa src={e.logo} iniciais={e.iniciais} tamanho="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{e.ticker}</p>
                <p className="truncate text-xs text-ink-faint">{e.nome}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-ink tabular">{e.preco}</p>
                <Delta variacao={e.destaque} className="text-xs" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
