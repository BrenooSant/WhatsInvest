import React from "react";
import { useNavigate } from "react-router-dom";
import { HiOutlineSearch } from "react-icons/hi"; // Ícone minimalista
import illustration from "/amico.svg";
import CardHome from "../CardHome/cardhome";
import styles from "./hom.module.css";

const Home: React.FC = () => {
  const navigate = useNavigate();

  return (
    <section className={styles.homeSection}>
      <div className={styles.homeLeft}>
        <h1 className={styles.homeTitle}>
          Descubra oportunidades na bolsa com inteligência.
        </h1>

        <h4 className={styles.homeSubtitle}>
          Dados financeiros claros, atualizados <br /> e com análise automatizada
        </h4>

        <button onClick={() => navigate("/empresas")} className={styles.homeButton}>
          Explorar empresas
        </button>

        <div className={styles.searchBar}>
          <div className={styles.searchInputContainer}>
            <HiOutlineSearch className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Procurar Empresa"
              className={styles.searchInput}
            />
          </div>
          <button onClick={() => navigate("/empresas")} className={styles.searchButton}>
            BUSCAR
          </button>
        </div>
      </div>

      <div className={styles.homeRight}>
        <img src={illustration} alt="Ilustração" className={styles.homeImage} />
      </div>

     <CardHome />
    </section>
  );
};

export default Home;
