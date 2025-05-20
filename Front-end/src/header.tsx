import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "/logo.svg";
import logoDark from "/LogoDark.svg";
import { Menu, X } from "lucide-react";
import { useTheme } from "./ThemeContext"; // ajuste o caminho conforme necessário

const Header: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const { isDarkMode, toggleDarkMode } = useTheme();

  const handleScrollToContato = () => {
    const section = document.getElementById("contato");
    if (window.location.pathname === "/") {
      section?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/#contato");
    }
    setIsOpen(false);
  };

  const handleScrollToSobre = () => {
    const section = document.getElementById("sobre");
    if (window.location.pathname === "/") {
      section?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/#sobre");
    }
    setIsOpen(false);
  };

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  // Componente do toggle de tema com ícones dentro do botão
  const ThemeToggle = () => {
    return (
      <button
        onClick={toggleDarkMode}
        aria-label="Alternar modo claro/escuro"
        role="switch"
        aria-checked={isDarkMode}
        className={`relative w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none ${
          isDarkMode ? "bg-[#00FF51]" : "bg-gray-300"
        }`}
        type="button"
      >
        {/* Ícone do Sol (lado esquerdo) */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="absolute left-1 top-1/2 transform -translate-y-1/2"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke={isDarkMode ? "#888" : "#facc15"} // cinza no dark, amarelo no light
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="5" />
          <path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
        </svg>

        {/* Ícone da Lua (lado direito) */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="absolute right-1 top-1/2 transform -translate-y-1/2"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke={isDarkMode ? "#f0fdfa" : "#888"} // branco claro no dark, cinza no light
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>

        {/* Bolinha deslizante */}
        <span
          className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow-md transition-transform duration-300 ${
            isDarkMode ? "translate-x-7" : "translate-x-0"
          }`}
        />
      </button>
    );
  };

  return (
    <header
      className={`px-8 py-8 shadow-sm ${
        isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-[#1a1a1a]"
      }`}
    >
      <div className="flex items-center justify-between max-w-8xl mx-auto w-full">
        {/* Logo à esquerda com troca de imagem */}
        <div>
          <img
            src={isDarkMode ? logoDark : logo}
            alt="Logo"
            className="w-[250px] max-w-[250px] h-auto"
          />
        </div>

        {/* Botão do menu hambúrguer (mobile) */}
        <div className="md:hidden">
          <button
            onClick={toggleMenu}
            className={`focus:outline-none ${isDarkMode ? "text-white" : "text-[#1a1a1a]"}`}
          >
            {isOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* Navegação (desktop) com botão de dark mode */}
        <div className="hidden md:flex items-center gap-6">
          <nav className="flex items-center gap-6">
            {[
              { label: "HOME", path: "/" },
              { label: "EMPRESAS", path: "/empresas" },
              { label: "CALCULADORA", path: "/calculadora" },
              { label: "SOBRE", path: "/sobre" },
              { label: "CONTATO", path: "/contato" },
            ].map(({ label, path }) => (
              <button
                key={label}
                onClick={() =>
                  label === "CONTATO"
                    ? handleScrollToContato()
                    : label === "SOBRE"
                    ? handleScrollToSobre()
                    : navigate(path)
                }
                className={`px-4 py-2 hover:text-[#00FF51] transition-colors text-base font-medium ${
                  isDarkMode ? "text-white" : "text-[#1a1a1a]"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Botão de alternância de tema (desktop) */}
          <ThemeToggle />
        </div>
      </div>

      {/* Menu mobile dropdown */}
      {isOpen && (
        <nav
          className={`md:hidden mt-2 rounded-lg shadow-md px-4 py-3 space-y-3 ${
            isDarkMode ? "bg-[#42772D] text-white" : "bg-white text-[#1a1a1a]"
          }`}
        >
          {[
            { label: "HOME", path: "/" },
            { label: "EMPRESAS", path: "/empresas" },
            { label: "CALCULADORA", path: "/calculadora" },
            { label: "SOBRE", path: "/sobre" },
            { label: "CONTATO", path: "/contato" },
          ].map(({ label, path }) => (
            <button
              key={label}
              onClick={() =>
                label === "CONTATO"
                  ? handleScrollToContato()
                  : label === "SOBRE"
                  ? handleScrollToSobre()
                  : navigate(path)
              }
              className={`w-full text-left px-2 py-1 hover:text-[#fbff00] text-sm ${
                isDarkMode ? "text-white" : "text-[#1a1a1a]"
              }`}
            >
              {label}
            </button>
          ))}
          {/* Botão de alternância de tema (mobile) */}
          <ThemeToggle />
        </nav>
      )}
    </header>
  );
};

export default Header;
