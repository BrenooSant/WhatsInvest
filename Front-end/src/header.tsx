import React from "react";
import logo from "/logo.svg";
import style from "./header.module.css";
import { useNavigate } from "react-router-dom";

const Header: React.FC = () => {
  const navigate = useNavigate();

  return (
    <header className={style.header}>
      <img src={logo} alt="Logo" className={style.logo} />

      <nav className={style.nav}>
        <button onClick={() => navigate("/")}>HOME</button>
        <button onClick={() => navigate("/empresas")}>EMPRESAS</button>
        <button onClick={() => navigate("/calculadora")}>CALCULADORA</button>
        <button onClick={() => navigate("/sobre")}>SOBRE</button>
        <button onClick={() => navigate("/contato")}>CONTATO</button>
      </nav>
    </header>
  );
};

export default Header;
