import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./layout"; 
import Home from "./pages/Home/home";
import Sob from "./pages/Home/sobre";
import Empres from "./pages/Empresa/empresas";
import Cont from "./pages/Home/contato";
import Calculadora from "./pages/calculadora";
import Cardhome from "./pages/Home/cardhome";
import EmpresaDetalhe from "./pages/Empresa/DescEmp";
import Edit from "./pages/Empresa/Edit";
import { AdminProvider } from "./pages/Empresa/loggedIn";

function App() {
  return (
    <AdminProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="sobre" element={<Sob isDarkMode={false} />} />
            <Route path="empresa" element={<Cardhome />} />
            <Route path="empresas" element={<Empres />} />
            <Route path="calculadora" element={<Calculadora />} />
            <Route path="contato" element={<Cont isDarkMode={false} />} />
            <Route path="/akjdniuecni" element={<Edit />} />
            <Route path="/empresa/:ticker" element={<EmpresaDetalhe />} />
          </Route>
        </Routes>
      </Router>
    </AdminProvider>
  );
}

export default App;
