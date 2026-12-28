import React, { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import Header from "./header";

const Layout: React.FC = () => {
  const { pathname, hash } = useLocation();

  // Ao trocar de página, volta ao topo; com âncora (/#sobre), rola até a seção.
  useEffect(() => {
    if (hash) {
      const alvo = document.getElementById(hash.slice(1));
      if (alvo) {
        requestAnimationFrame(() => alvo.scrollIntoView({ behavior: "smooth" }));
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <div className="container-page flex flex-col gap-3 py-8 text-sm text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} WhatsInvest. Dados da{" "}
            <a href="https://dados.cvm.gov.br" target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-ink hover:underline">
              CVM
            </a>{" "}
            e da{" "}
            <a href="https://brapi.dev" target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-ink hover:underline">
              brapi
            </a>
            .
          </p>
          <p>Conteúdo informativo, não é recomendação de investimento.</p>
          <nav className="flex gap-4">
            <Link to="/empresas" className="hover:text-ink">Empresas</Link>
            <Link to="/calculadora" className="hover:text-ink">Calculadora</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
