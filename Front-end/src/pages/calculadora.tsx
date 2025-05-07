import React, { useState } from "react";

const Calculadora = () => {
  const [modo, setModo] = useState<"juros" | "aposentadoria">("juros");

  const [valInicial, setValInicial] = useState("");
  const [aporte, setAporte] = useState("");
  const [taxa, setTaxa] = useState("");
  const [tempo, setTempo] = useState("");
  const [periodo, setPeriodo] = useState("meses");

  const [resultado, setResultado] = useState<Resultado>({
    valorFinal: null,
    valorInvestido: null,
    jurosAcumulado: null,
  });
  
  type Resultado = {
    valorFinal: string | null;
    valorInvestido: string | null;
    jurosAcumulado: string | null;
  };

  
  const calcularJuros = () => {
    const P = parseFloat(valInicial) || 0;
    const PMT = parseFloat(aporte) || 0;
    const i = (parseFloat(taxa) || 0) / 100;
    const n = parseInt(tempo) * (periodo === "anos" ? 12 : 1);

    const montante = P * Math.pow(1 + i, n) + PMT * ((Math.pow(1 + i, n) - 1) / i);
    const investido = P + PMT * n;
    const juros = montante - investido;

    setResultado({
      valorFinal: montante.toFixed(2),
      valorInvestido: investido.toFixed(2),
      jurosAcumulado: juros.toFixed(2),
    });
  };

  const renderFormulario = () => {
    return (
      <>
        <input
          type="number"
          placeholder="Valor inicial (R$)"
          value={valInicial}
          onChange={(e) => setValInicial(e.target.value)}
          className="input-style"
        />
        <input
          type="number"
          placeholder="Aportes Mensais (R$)"
          value={aporte}
          onChange={(e) => setAporte(e.target.value)}
          className="input-style"
        />
        <input
          type="number"
          placeholder="Taxa de Juros (% ao mês)"
          value={taxa}
          onChange={(e) => setTaxa(e.target.value)}
          className="input-style"
        />
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Período"
            value={tempo}
            onChange={(e) => setTempo(e.target.value)}
            className="input-style flex-1"
          />
          <select
            className="input-style w-28"
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
          >
            <option value="meses">Meses</option>
            <option value="anos">Anos</option>
          </select>
        </div>
        <button
          onClick={calcularJuros}
          className="bg-black text-white font-bold py-2 rounded-full mt-4 w-full hover:bg-green-600 transition">
          CALCULAR
        </button>
      </>
    );
  };

  return (
    <section className="bg-[#f5f5f5] min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <h2 className="text-3xl font-bold text-center mb-8">
        Planeje seu futuro financeiro <br />
        <span className="text-green-600">com inteligência.</span>
      </h2>

      <div className="bg-white p-6 md:p-8 rounded-xl shadow-lg w-full max-w-md border border-gray-300">
        <div className="flex justify-center mb-6">
          <button
            onClick={() => setModo("juros")}
            className={`font-bold mr-2 ${
              modo === "juros" ? "text-green-600" : "text-black"
            }`}
          >
            Juros compostos
          </button>
          <span className="text-gray-400">/</span>
          <button
            onClick={() => setModo("aposentadoria")}
            className={`font-bold ml-2 ${
              modo === "aposentadoria" ? "text-green-600" : "text-black"
            }`}
          >
            Aposentadoria
          </button>
        </div>

        {modo === "juros" ? (
          renderFormulario()
        ) : (
          <div className="text-center text-gray-500">
            <p className="mb-4">Modo de Aposentadoria ainda em desenvolvimento 💼</p>
          </div>
        )}

        {resultado.valorFinal && (
          <div className="mt-6 border-t pt-4 flex justify-around text-center text-sm font-semibold text-gray-700">
            <div>
              <p>Valor Final</p>
              <p className="text-black text-lg">R$ {resultado.valorFinal}</p>
            </div>
            <div>
              <p>Valor Investido</p>
              <p className="text-black text-lg">R$ {resultado.valorInvestido}</p>
            </div>
            <div>
              <p>Juros acumulado</p>
              <p className="text-black text-lg">R$ {resultado.jurosAcumulado}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Calculadora;
