import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Resultado = {
  valorFinal: string | null;
  valorInvestido: string | null;
  jurosAcumulado: string | null;
};

const Calculadora = () => {
  const [modo, setModo] = useState<"juros" | "aposentadoria">("juros");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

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

  const [genero, setGenero] = useState("");
  const [dataNasc, setDataNasc] = useState("");
  const [anosContrib, setAnosContrib] = useState("");
  const [mesesContrib, setMesesContrib] = useState("");

  const [resAposent, setResAposent] = useState<{ necessario: string; falta: string } | null>(null);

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

  const calcularAposentadoria = () => {
    if (!genero || !dataNasc) return;

    const dataNascimento = new Date(dataNasc);
    const hoje = new Date();

    const idade = hoje.getFullYear() - dataNascimento.getFullYear();
    const anosContribuicao = parseInt(anosContrib) || 0;
    const mesesContribuicao = parseInt(mesesContrib) || 0;

    const totalContribMeses = anosContribuicao * 12 + mesesContribuicao;

    const idadeMinima = genero === "masculino" ? 65 : 62;
    const contribuicaoMinimaMeses = (genero === "masculino" ? 20 : 15) * 12;

    const faltaContribuicaoMeses = Math.max(contribuicaoMinimaMeses - totalContribMeses, 0);

    const faltaContribAnos = Math.floor(faltaContribuicaoMeses / 12);
    const faltaContribMesesRestantes = faltaContribuicaoMeses % 12;

    const textoTempoFalta = faltaContribuicaoMeses === 0
      ? "Você já completou o tempo mínimo de contribuição."
      : `${faltaContribAnos} anos e ${faltaContribMesesRestantes} meses`;

    setResAposent({
      necessario: `${idadeMinima} anos de idade e ${contribuicaoMinimaMeses / 12} anos de contribuição`,
      falta: textoTempoFalta
    });
  };

  const renderFormularioAposentadoria = () => (
    <div className="flex flex-col gap-4">
      <select
        value={genero}
        onChange={(e) => setGenero(e.target.value)}
        className="border border-gray-600 rounded-md p-2 w-full focus:outline-none focus:border-[#10BC00]"
      >
        <option value="">Gênero</option>
        <option value="masculino">Masculino</option>
        <option value="feminino">Feminino</option>
      </select>

      <input
        type="date"
        value={dataNasc}
        onChange={(e) => setDataNasc(e.target.value)}
        className="border border-gray-600 rounded-md p-2 w-full focus:outline-none focus:border-[#10BC00]"
      />

      <div className="flex items-center gap-4">
        <p className="font-medium text-sm text-black border border-gray-600 rounded-md p-2 w-60">
          Tempo de contribuição
        </p>
        <input
          type="number"
          value={anosContrib}
          onChange={(e) => setAnosContrib(e.target.value)}
          className="w-20 border border-gray-600 rounded-md p-2 focus:outline-none focus:border-[#10BC00]"
          placeholder="Anos"
        />
        <input
          type="number"
          value={mesesContrib}
          onChange={(e) => setMesesContrib(e.target.value)}
          className="w-20 border border-gray-600 rounded-md p-2 focus:outline-none focus:border-[#10BC00]"
          placeholder="Meses"
        />
      </div>

      <button
        onClick={calcularAposentadoria}
        className="bg-black text-white font-bold py-2 rounded-full mt-6 w-full hover:bg-green-600 transition"
      >
        CALCULAR
      </button>

      <div className="mt-6 border-t pt-4 flex justify-around text-center text-12px font-semibold text-gray-700">
        <div>
          <p>Tempo necessário</p>
          <p className={`text-lg ${resAposent ? "text-black" : "text-gray-400 text-sm"}`}>
            {resAposent?.necessario ?? "—"}
          </p>
        </div>
        <div>
          <p>Tempo ainda preciso</p>
          <p className={`text-lg ${resAposent ? "text-black" : "text-gray-400"}`}>
            {resAposent?.falta ?? "—"}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <section className="bg-[#f5f5f5] min-h-screen flex flex-col items-center justify-start pt-4 pb-4 -mt-12">
      <h2 className="text-4xl font-extrabold text-center mb-4">
        Planeje seu futuro financeiro <br />
        <span className="text-green-600">com inteligência.</span>
      </h2>

      <motion.div
        className="bg-white px-6 py-8 md:p-10 rounded-xl shadow-2xl w-[500px] max-w-2xl border border-gray-300 relative"
        animate={{ rotateY: modo === "juros" ? 0 : 180 }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Botões dentro do card */}
        <div className="flex justify-center mb-6">
          <button
            onClick={() => setModo("juros")}
            className={`font-bold mr-2 ${modo === "juros" ? "text-green-600" : "text-black"} transition-colors duration-300`}
          >
            Juros compostos
          </button>
          <span className="text-gray-400 text-2xl">/</span>
          <button
            onClick={() => setModo("aposentadoria")}
            className={`font-bold ml-2 ${modo === "aposentadoria" ? "text-green-600" : "text-black"} transition-colors duration-300`}
          >
            Aposentadoria
          </button>
        </div>

        <AnimatePresence mode="wait">
          {modo === "juros" ? (
            <motion.div
              key="juros"
              className="flex flex-col gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{ backfaceVisibility: "hidden" }}
            >
              <input
                type="number"
                placeholder="Valor inicial (R$)"
                value={valInicial}
                onChange={(e) => setValInicial(e.target.value)}
                className="border border-gray-600 rounded-md p-2 w-full focus:outline-none focus:border-[#10BC00]"
              />
              <input
                type="number"
                placeholder="Aportes Mensais (R$)"
                value={aporte}
                onChange={(e) => setAporte(e.target.value)}
                className="border border-gray-600 rounded-md p-2 w-full focus:outline-none focus:border-[#10BC00]"
              />
              <input
                type="number"
                placeholder="Taxa de Juros (% ao mês)"
                value={taxa}
                onChange={(e) => setTaxa(e.target.value)}
                className="border border-gray-600 rounded-md p-2 w-full focus:outline-none focus:border-[#10BC00]"
              />
              <div className="flex gap-4">
                <input
                  type="number"
                  placeholder="Período"
                  value={tempo}
                  onChange={(e) => setTempo(e.target.value)}
                  className="border border-gray-600 rounded-md p-2 w-full focus:outline-none focus:border-[#10BC00]"
                />
                <select
                  className="border border-gray-600 rounded-md p-2 focus:outline-none focus:border-[#10BC00]"
                  value={periodo}
                  onChange={(e) => setPeriodo(e.target.value)}
                >
                  <option value="meses">Meses</option>
                  <option value="anos">Anos</option>
                </select>
              </div>
              <button
                onClick={calcularJuros}
                className="bg-black text-white font-bold py-2 rounded-full mt-6 w-full hover:bg-green-600 transition"
              >
                CALCULAR
              </button>
              <div className="mt-6 border-t pt-4 flex justify-around text-center text-sm font-semibold text-gray-700">
                <div>
                  <p>Valor Final</p>
                  <p className={`text-lg ${resultado.valorFinal ? "text-black" : "text-gray-400"}`}>
                    R$ {resultado.valorFinal ?? "0,00"}
                  </p>
                </div>
                <div>
                  <p>Valor Investido</p>
                  <p className={`text-lg ${resultado.valorInvestido ? "text-black" : "text-gray-400"}`}>
                    R$ {resultado.valorInvestido ?? "0,00"}
                  </p>
                </div>
                <div>
                  <p>Juros acumulado</p>
                  <p className={`text-lg ${resultado.jurosAcumulado ? "text-black" : "text-gray-400"}`}>
                    R$ {resultado.jurosAcumulado ?? "0,00"}
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="aposentadoria"
              className="flex flex-col gap-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              {renderFormularioAposentadoria()}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  );
};

export default Calculadora;
