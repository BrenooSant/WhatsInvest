import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./layout"; 
import Home from "./pages/Home/home";
import Calc from "./pages/calculadora";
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
          <Route path="sobre" element={<Sob />} />
          <Route path="empresa" element={<Cardhome />} />
          <Route path="calculadora" element={<Calc />}/>
          <Route path="empresas" element={<Empres />} />
          <Route path="calculadora" element={<Calculadora />} />
          <Route path="contato" element={<Cont />} />
          <Route path="/empresa/:ticker" element={<EmpresaDetalhe />} />  
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
