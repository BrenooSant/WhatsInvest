import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./layout";
import Home from "./pages/home";
import Calc from "./pages/calculadora";
import Sob from "./pages/sobre";
import Empres from "./pages/empresas";
import Cont from "./pages/contato";
import CardHome from "./pages/cardhome";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="calculadora" element={<Calc />} />
          <Route path="sobre" element={<Sob />} />  {/* Corrigido */}
          <Route path="empresas" element={<Empres />} />
          <Route path="contato" element={<Cont />} />  {/* Corrigido */}
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
