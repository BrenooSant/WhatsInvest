import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Link, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./layout";
import Home from "./pages/Home/home";
import Sobre from "./pages/Home/sobre";
import Contato from "./pages/Home/contato";
import Empresas from "./pages/Empresa/empresas";
import { AdminProvider } from "./pages/Empresa/loggedIn";
import { Estado, Skeleton, botao } from "@whatsinvest/ui-web";

// Páginas com gráficos e markdown ficam em arquivos separados, baixados só quando abertas.
const EmpresaDetalhe = lazy(() => import("./pages/Empresa/DescEmp"));
const Calculadora = lazy(() => import("./pages/calculadora"));
const Edit = lazy(() => import("./pages/Empresa/Edit"));

const carregando = (
  <div className="container-page space-y-4 py-10">
    <Skeleton className="h-10 w-64" />
    <Skeleton className="h-80 w-full rounded-card" />
  </div>
);

function NaoEncontrada() {
  return (
    <div className="container-page py-20">
      <Estado
        titulo="Página não encontrada"
        descricao="O endereço pode ter mudado ou não existe."
        acao={
          <Link to="/" className={botao.primario}>
            Voltar ao início
          </Link>
        }
      />
    </div>
  );
}

function App() {
  return (
    <AdminProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="sobre" element={<Sobre />} />
            <Route path="contato" element={<Contato />} />
            <Route path="empresas" element={<Empresas />} />
            <Route path="empresa" element={<Navigate to="/empresas" replace />} />
            <Route path="empresa/:ticker" element={<Suspense fallback={carregando}><EmpresaDetalhe /></Suspense>} />
            <Route path="calculadora" element={<Suspense fallback={carregando}><Calculadora /></Suspense>} />
            <Route path="akjdniuecni" element={<Suspense fallback={carregando}><Edit /></Suspense>} />
            <Route path="*" element={<NaoEncontrada />} />
          </Route>
        </Routes>
      </Router>
    </AdminProvider>
  );
}

export default App;
