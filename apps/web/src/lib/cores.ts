import { useMemo } from "react";
import { useTheme } from "../ThemeContext";

import type { CorSerie } from "@whatsinvest/core";

/** Cores do tema em valores concretos, para bibliotecas de gráfico que não leem var(). */
export function useCores() {
  const { isDarkMode } = useTheme();
  return useMemo(() => {
    const estilo = getComputedStyle(document.documentElement);
    const ler = (nome: string) => estilo.getPropertyValue(nome).trim();
    return {
      brand: ler("--brand"),
      brandSoft: ler("--brand-soft"),
      up: ler("--up"),
      down: ler("--down"),
      ink: ler("--ink"),
      inkSoft: ler("--ink-soft"),
      inkFaint: ler("--ink-faint"),
      line: ler("--line"),
      surface: ler("--surface"),
      warn: ler("--warn"),
      azul: isDarkMode ? "#6aa8ff" : "#2f6fd6",
    };
  }, [isDarkMode]);
}

/** A cor de uma série, pelo nome que a API manda. */
export function useCorSerie() {
  const cores = useCores();
  return (cor: CorSerie) => ({ marca: cores.brand, azul: cores.azul, alerta: cores.warn })[cor];
}


