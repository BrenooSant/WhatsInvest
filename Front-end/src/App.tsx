import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./layout";
import Home from "./pages/Home/home"; 
import Calc from "./pages/Calculadora/calculadora";
import Sob from "./pages/Sobre/sobre";
import Empres from "./pages/Empresas/empresas";
import Cont from "./pages/Contato/contato";
import CardHome from "./pages/CardHome/cardhome";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="calculadora" element={<Calc />} />
          <Route path="sobre" element={<Home />} />
          <Route path="empresas" element={<Empres />} />
          <Route path="contato" element={<Home />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
