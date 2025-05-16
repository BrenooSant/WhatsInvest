import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "/logo.svg";
import { Menu, X } from "lucide-react";

const Header: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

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
    <header className="bg-[#f5f5f5] px-8 py-8 shadow-sm">
      <div className="flex items-center justify-between max-w-8xl mx-auto w-full">
        {/* Logo à esquerda */}
        <div>
          <img
            src={logo}
            alt="Logo"
            className="w-[250px] max-w-[250px] h-auto "
          />
        </div>

        {/* Botão do menu hambúrguer (mobile) */}
        <div className="md:hidden">
          <button
            onClick={toggleMenu}
            className="text-[#1a1a1a] focus:outline-none"
          >
            {isOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>

        {/* Navegação (desktop) */}
        <nav className="hidden md:flex items-center gap-6 ml-30">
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
              className="px-4 py-2 text-[#1a1a1a] hover:text-[#10BC00] transition-colors text-base font-medium"
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Menu mobile dropdown */}
      {isOpen && (
        <nav className="md:hidden mt-2 bg-white rounded-lg shadow-md px-4 py-3 space-y-3">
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
              className="w-full text-left px-2 py-1 text-[#1a1a1a] hover:text-[#10BC00] text-sm"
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
