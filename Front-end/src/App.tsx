import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./layout"; 
import Home from "./pages/Home/home";
import Sob from "./pages/Home/sobre";
import Empres from "./pages/empresas";
import Cont from "./pages/Home/contato";
import Calculadora from "./pages/calculadora";
import Cardhome from "./pages/Home/cardhome";
import EmpresaDetalhe from "./pages/DescEmp";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="sobre" element={<Sob isDarkMode={false}  />} />
          <Route path="empresa" element={<Cardhome isDarkMode={false}  />} />
          <Route path="empresas" element={<Empres />} />
          <Route path="calculadora" element={<Calculadora isDarkMode={false} />} />
          <Route path="contato" element={<Cont isDarkMode={false}  />} />
          <Route path="/empresa/:ticker" element={<EmpresaDetalhe />} />  
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
