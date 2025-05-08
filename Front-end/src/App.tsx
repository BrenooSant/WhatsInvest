import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "./layout"; 
import Home from "./pages/home";
import Calc from "./pages/calculadora";
import Sob from "./pages/sobre";
import Empres from "./pages/empresas";
import Cont from "./pages/contato";
import Calculadora from "./pages/calculadora";
import Cardhome from "./pages/cardhome";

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
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
