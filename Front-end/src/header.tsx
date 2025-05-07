import React from "react";
import { useNavigate } from "react-router-dom";
import logo from "/logo.svg"; // Certifique-se que o caminho do logo está correto

const Header: React.FC = () => {
  const navigate = useNavigate();

  const handleScrollToContato = () => {
    const section = document.getElementById("contato");
    if (window.location.pathname === "/") {
      section?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/#contato");  
    }
  };

  const handleScrollToSobre = () => {
    const section = document.getElementById("sobre");
    if (window.location.pathname === "/") {
      section?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/#sobre"); 
    }
  };

  return (
    <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 md:gap-0 px-10 py-4 bg-[#f5f5f5]">
      <img src={logo} alt="Logo" className="w-[245px] h-auto" />

      <nav className="flex flex-col md:flex-row gap-12 md:mb-12 md:mr-11 w-full md:w-auto">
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
              label === "CONTATO" ? handleScrollToContato() :
              label === "SOBRE" ? handleScrollToSobre() : navigate(path)
            }
            className="bg-none border-none text-sm font-normal text-[#1a1a1a] hover:text-[#10BC00] transition-colors text-left w-full md:w-auto"
          >
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
};

export default Header;
