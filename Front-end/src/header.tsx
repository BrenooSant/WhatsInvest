// Header.tsx
import React, {  useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "/logo.svg";
import logoDark from "/LogoDark.svg";
import { Menu, X } from "lucide-react";
import { useTheme } from "./ThemeContext"; // Ajuste o caminho conforme necessário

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

  return (
    <header
      className={`px-8 py-8 shadow-sm ${
        isDarkMode ? "bg-[#27413C] text-white" : "bg-[#f5f5f5] text-[#1a1a1a]"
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

          {/* Botão de alternância de tema */}
          <button
            onClick={toggleDarkMode}
            className="relative w-12 h-6 bg-gray-300 rounded-full transition-colors focus:outline-none"
          >
            <span
              className={`absolute w-4 h-4 bg-white rounded-full transition-transform duration-300 ${
                isDarkMode ? "translate-x-6 bg-[#00FF51]" : "translate-x-0"
              }`}
            />
          </button>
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
              className={`w-full text-left px-2 py-1 hover:text-[#00FF51] text-sm ${
                isDarkMode ? "text-white" : "text-[#1a1a1a]"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
};

export default Header;