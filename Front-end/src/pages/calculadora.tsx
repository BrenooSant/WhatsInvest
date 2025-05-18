import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "./../ThemeContext"; // Ajuste o caminho conforme a estrutura do projeto

type Resultado = {
  valorFinal: string | null;
  valorInvestido: string | null;
  jurosAcumulado: string | null;
};

interface CalculadoraProps {
  isDarkMode: boolean;
}

const Calculadora: React.FC<CalculadoraProps> = ({ isDarkMode }) => {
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
      falta: textoTempoFalta,
    });
  };

  const renderFormularioAposentadoria = () => (
    <div className="flex flex-col gap-4">
      <select
        value={genero}
        onChange={(e) => setGenero(e.target.value)}
        className={`border rounded-md p-2 w-full focus:outline-none ${
          isDarkMode ? "border-[#EDFDFD] bg-[#42772D] text-white" : "border-gray-600 bg-white text-black"
        } focus:border-[#10BC00]`}
      >
        <option value="">Gênero</option>
        <option value="masculino">Masculino</option>
        <option value="feminino">Feminino</option>
      </select>

      <input
        type="date"
        value={dataNasc}
        onChange={(e) => setDataNasc(e.target.value)}
        className={`border rounded-md p-2 w-full focus:outline-none ${
          isDarkMode ? "border-[#EDFDFD] bg-[#42772D] text-white" : "border-gray-600 bg-white text-black"
        } focus:border-[#10BC00]`}
      />

      <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
        <p
          className={`font-medium text-sm border rounded-md p-2 w-full sm:w-60 text-center sm:text-left ${
            isDarkMode ? "border-[#EDFDFD] bg-[#42772D] text-[#D6EFCD]" : "border-gray-600 bg-white text-black"
          }`}
        >
          Tempo de contribuição
        </p>
        <div className="flex gap-2 w-full sm:w-auto">
          <input
            type="number"
            value={anosContrib}
            onChange={(e) => setAnosContrib(e.target.value)}
            className={`w-1/2 sm:w-20 border rounded-md p-2 focus:outline-none ${
              isDarkMode ? "border-[#EDFDFD] bg-[#42772D] text-white" : "border-gray-600 bg-white text-black"
            } focus:border-[#10BC00]`}
            placeholder="Anos"
          />
          <input
            type="number"
            value={mesesContrib}
            onChange={(e) => setMesesContrib(e.target.value)}
            className={`w-1/2 sm:w-20 border rounded-md p-2 focus:outline-none ${
              isDarkMode ? "border-[#EDFDFD] bg-[#42772D] text-white" : "border-gray-600 bg-white text-black"
            } focus:border-[#10BC00]`}
            placeholder="Meses"
          />
        </div>
      </div>

      <button
        onClick={calcularAposentadoria}
        className={`bg-black text-white font-bold py-2 rounded-full mt-6 w-full hover:transition-colors ${
          isDarkMode ? "hover:bg-[#00FF51]" : "hover:bg-green-600"
        }`}
      >
        CALCULAR
      </button>

      <div
        className={`mt-6 border-t pt-4 flex flex-col sm:flex-row justify-around text-center text-xs sm:text-sm font-semibold ${
          isDarkMode ? "border-[#EDFDFD] text-[#D6EFCD]" : "border-gray-700 text-gray-700"
        }`}
      >
        <div className="mb-4 sm:mb-0">
          <p>Tempo necessário</p>
          <p
            className={`text-lg ${resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"}`}
          >
            {resAposent?.necessario ?? "—"}
          </p>
        </div>
        <div>
          <p>Tempo ainda preciso</p>
          <p
            className={`text-lg ${resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"}`}
          >
            {resAposent?.falta ?? "—"}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <section
      className={`bg-[#f5f5f5] min-h-screen flex flex-col items-center justify-start -mt-4 px-4 sm:px-0 ${
        isDarkMode ? "text-white" : "text-gray-800"
      }`}
    >
      <h2
        className={`text-2xl sm:text-4xl font-extrabold text-center mb-4 leading-snug sm:leading-tight ${
          isDarkMode ? "text-[#D6EFCD]" : ""
        }`}
      >
        Planeje seu futuro financeiro <br />
        <span
          className={`${
            isDarkMode ? "text-[#00FF51]" : "text-green-600"
          }`}
        >
          com inteligência.
        </span>
      </h2>

      <motion.div
        className={`bg-white p-6 sm:p-10 rounded-xl shadow-2xl w-full max-w-sm sm:max-w-[450px] border relative ${
          isDarkMode ? "bg-[#42772D] border-[#EDFDFD]" : "bg-white border-gray-300"
        }`}
        animate={{ rotateY: modo === "juros" ? 0 : 180 }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Botões dentro do card */}
        <div className="flex justify-center mb-6 text-sm sm:text-base">
          <button
            onClick={() => setModo("juros")}
            className={`font-bold mr-2 ${
              modo === "juros"
                ? isDarkMode
                  ? "text-[#00FF51]"
                  : "text-green-600"
                : isDarkMode
                ? "text-[#D6EFCD]"
                : "text-black"
            } transition-colors duration-300`}
          >
            Juros compostos
          </button>
          <span
            className={`text-2xl ${
              isDarkMode ? "text-[#D6EFCD]" : "text-gray-400"
            }`}
          >
            /
          </span>
          <button
            onClick={() => setModo("aposentadoria")}
            className={`font-bold ml-2 ${
              modo === "aposentadoria"
                ? isDarkMode
                  ? "text-[#00FF51]"
                  : "text-green-600"
                : isDarkMode
                ? "text-[#D6EFCD]"
                : "text-black"
            } transition-colors duration-300`}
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
                className={`border rounded-md p-2 w-full focus:outline-none ${
                  isDarkMode
                    ? "border-[#EDFDFD] bg-[#42772D] text-white"
                    : "border-gray-600 bg-white text-black"
                } focus:border-[#10BC00]`}
              />
              <input
                type="number"
                placeholder="Aportes Mensais (R$)"
                value={aporte}
                onChange={(e) => setAporte(e.target.value)}
                className={`border rounded-md p-2 w-full focus:outline-none ${
                  isDarkMode
                    ? "border-[#EDFDFD] bg-[#42772D] text-white"
                    : "border-gray-600 bg-white text-black"
                } focus:border-[#10BC00]`}
              />
              <input
                type="number"
                placeholder="Taxa de Juros (% ao mês)"
                value={taxa}
                onChange={(e) => setTaxa(e.target.value)}
                className={`border rounded-md p-2 w-full focus:outline-none ${
                  isDarkMode
                    ? "border-[#EDFDFD] bg-[#42772D] text-white"
                    : "border-gray-600 bg-white text-black"
                } focus:border-[#10BC00]`}
              />
              <div className="flex flex-col sm:flex-row gap-4">
                <input
                  type="number"
                  placeholder="Período"
                  value={tempo}
                  onChange={(e) => setTempo(e.target.value)}
                  className={`border rounded-md p-2 w-full focus:outline-none ${
                    isDarkMode
                      ? "border-[#EDFDFD] bg-[#42772D] text-white"
                      : "border-gray-600 bg-white text-black"
                    } focus:border-[#10BC00]`}
                />
                <select
                  className={`border rounded-md p-2 w-full sm:w-auto focus:outline-none ${
                    isDarkMode
                      ? "border-[#EDFDFD] bg-[#42772D] text-white"
                      : "border-gray-600 bg-white text-black"
                  } focus:border-[#10BC00]`}
                  value={periodo}
                  onChange={(e) => setPeriodo(e.target.value)}
                >
                  <option value="meses">Meses</option>
                  <option value="anos">Anos</option>
                </select>
              </div>
              <button
                onClick={calcularJuros}
                className={`bg-black text-white font-bold py-2 rounded-full mt-3 w-full hover:transition-colors ${
                  isDarkMode ? "hover:bg-[#00FF51]" : "hover:bg-green-600"
                }`}
              >
                CALCULAR
              </button>
              <div
                className={`mt-1 border-t pt-4 flex flex-col sm:flex-row justify-around text-center text-sm font-semibold ${
                  isDarkMode ? "border-[#EDFDFD] text-[#D6EFCD]" : "border-gray-700 text-gray-700"
                }`}
              >
                <div className="mb-4 sm:mb-0">
                  <p>Valor Final</p>
                  <p
                    className={`text-lg ${
                      resultado.valorFinal ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
                    }`}
                  >
                    R$ {resultado.valorFinal ?? "0,00"}
                  </p>
                </div>
                <div className="mb-4 sm:mb-0">
                  <p>Valor Investido</p>
                  <p
                    className={`text-lg ${
                      resultado.valorInvestido ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
                    }`}
                  >
                    R$ {resultado.valorInvestido ?? "0,00"}
                  </p>
                </div>
                <div>
                  <p>Juros acumulado</p>
                  <p
                    className={`text-lg ${
                      resultado.jurosAcumulado ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
                    }`}
                  >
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

// Wrapper para passar isDarkMode via ThemeContext
const CalculadoraWithTheme: React.FC = () => {
  const { isDarkMode } = useTheme();
  return <Calculadora isDarkMode={isDarkMode} />;
};

export default Calculadora;