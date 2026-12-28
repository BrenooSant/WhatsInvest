import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, Moon, Sun, X } from "lucide-react";
import logo from "/logo.svg";
import logoDark from "/LogoDark.svg";
import { useTheme } from "./ThemeContext";
import { cx } from "@whatsinvest/ui-web";

const LINKS = [
  { label: "Início", to: "/" },
  { label: "Empresas", to: "/empresas" },
  { label: "Calculadora", to: "/calculadora" },
  { label: "Sobre", to: "/#sobre" },
  { label: "Contato", to: "/#contato" },
];

const Header: React.FC = () => {
  const [aberto, setAberto] = useState(false);
  const { isDarkMode, toggleDarkMode } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setAberto(false), [location.pathname, location.hash]);

  const ir = (to: string) => (e: React.MouseEvent) => {
    if (!to.includes("#")) return;
    e.preventDefault();
    const id = to.split("#")[1];
    if (location.pathname === "/") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      setAberto(false);
    } else {
      navigate(to);
    }
  };

  const classeLink = (ativo: boolean) =>
    cx(
      "rounded-lg px-3 py-2 text-sm font-medium transition",
      ativo ? "bg-brand-soft text-brand-strong" : "text-ink-soft hover:bg-surface-2 hover:text-ink",
    );

  const Links = ({ mobile = false }: { mobile?: boolean }) => (
    <>
      {LINKS.map(({ label, to }) => (
        <NavLink
          key={label}
          to={to}
          end
          onClick={ir(to)}
          className={({ isActive }) => cx(classeLink(isActive && !to.includes("#")), mobile && "block w-full")}
        >
          {label}
        </NavLink>
      ))}
    </>
  );

  const BotaoTema = () => (
    <button
      type="button"
      onClick={toggleDarkMode}
      aria-label={isDarkMode ? "Usar tema claro" : "Usar tema escuro"}
      title={isDarkMode ? "Tema claro" : "Tema escuro"}
      className="grid size-9 place-items-center rounded-lg border border-line text-ink-soft transition hover:bg-surface-2 hover:text-ink"
    >
      {isDarkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link to="/" aria-label="WhatsInvest, página inicial" className="shrink-0">
          <img src={isDarkMode ? logoDark : logo} alt="WhatsInvest" className="h-8 w-auto sm:h-9" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          <Links />
        </nav>

        <div className="flex items-center gap-2">
          <BotaoTema />
          <button
            type="button"
            onClick={() => setAberto((v) => !v)}
            aria-label={aberto ? "Fechar menu" : "Abrir menu"}
            aria-expanded={aberto}
            className="grid size-9 place-items-center rounded-lg border border-line text-ink md:hidden"
          >
            {aberto ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {aberto && (
        <nav className="border-t border-line bg-canvas px-4 py-3 md:hidden" aria-label="Principal">
          <div className="flex flex-col gap-1">
            <Links mobile />
          </div>
        </nav>
      )}
    </header>
  );
};

export default Header;
