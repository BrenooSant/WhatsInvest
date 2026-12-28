import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface ThemeContextType {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);
const CHAVE = "whatsinvest:tema";

const aplicar = (escuro: boolean) => document.documentElement.classList.toggle("dark", escuro);

function temaInicial(): boolean {
  const salvo = localStorage.getItem(CHAVE);
  if (salvo) return salvo === "escuro";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
}

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const escuro = temaInicial();
    aplicar(escuro);
    return escuro;
  });

  useEffect(() => {
    localStorage.setItem(CHAVE, isDarkMode ? "escuro" : "claro");
  }, [isDarkMode]);

  // A classe muda antes do próximo render, para quem lê as cores do CSS (gráficos) já ver o tema novo.
  const toggleDarkMode = () => {
    aplicar(!isDarkMode);
    setIsDarkMode(!isDarkMode);
  };

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
