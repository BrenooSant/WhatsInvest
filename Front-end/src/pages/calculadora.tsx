import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../ThemeContext";

type Resultado = {
  valorFinal: string | null;
  valorInvestido: string | null;
  jurosAcumulado: string | null;
};

type ResultadoAposentadoria = {
  idadeNecessaria: string;
  idadeFaltante: string;
  contribuicaoNecessaria: string;
  contribuicaoFaltante: string;
};

const Calculadora: React.FC = () => {
  const [modo, setModo] = useState<"juros" | "aposentadoria">("juros");
  const { isDarkMode } = useTheme();

  useEffect(() => {
    document.body.style.overflow = "hidden";
    document.body.classList.toggle("dark-mode", isDarkMode);
    return () => {
      document.body.style.overflow = "";
      document.body.classList.remove("dark-mode");
    };
  }, [isDarkMode]);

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

  const [resAposent, setResAposent] = useState<ResultadoAposentadoria | null>(null);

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

    // Calcular a idade atual considerando o mês e o dia
    let idade = hoje.getFullYear() - dataNascimento.getFullYear();
    const mesAtual = hoje.getMonth();
    const mesNasc = dataNascimento.getMonth();
    const diaAtual = hoje.getDate();
    const diaNasc = dataNascimento.getDate();

    if (mesAtual < mesNasc || (mesAtual === mesNasc && diaAtual < diaNasc)) {
      idade--;
    }

    const anosContribuicao = parseInt(anosContrib) || 0;
    const mesesContribuicao = parseInt(mesesContrib) || 0;
    const totalContribMeses = anosContribuicao * 12 + mesesContribuicao;

    const idadeMinima = genero === "masculino" ? 65 : 62;
    const contribuicaoMinimaMeses = (genero === "masculino" ? 20 : 15) * 12;

    // Calcular idade faltante
    const mesesFaltantesIdade = (idadeMinima - idade) * 12;
    const anosFaltantesIdade = Math.floor(mesesFaltantesIdade / 12);
    const mesesRestantesIdade = mesesFaltantesIdade % 12;

    const textoIdadeFaltante =
      mesesFaltantesIdade <= 0
        ? "Você já atingiu a idade mínima."
        : `${anosFaltantesIdade} anos e ${mesesRestantesIdade} meses`;

    // Calcular contribuição faltante
    const faltaContribuicaoMeses = Math.max(contribuicaoMinimaMeses - totalContribMeses, 0);
    const faltaContribAnos = Math.floor(faltaContribuicaoMeses / 12);
    const faltaContribMesesRestantes = faltaContribuicaoMeses % 12;

    const textoContribuicaoFaltante =
      faltaContribuicaoMeses === 0
        ? "Você já completou o tempo mínimo de contribuição."
        : `${faltaContribAnos} anos e ${faltaContribMesesRestantes} mes${faltaContribMesesRestantes === 1 ? "" : "es"}`;

    setResAposent({
      idadeNecessaria: `${idadeMinima} anos`,
      idadeFaltante: textoIdadeFaltante,
      contribuicaoNecessaria: `${contribuicaoMinimaMeses / 12} anos`,
      contribuicaoFaltante: textoContribuicaoFaltante,
    });
  };

  const renderFormularioAposentadoria = () => (
    <div className="flex flex-col gap-4">
      <select
        value={genero}
        onChange={(e) => setGenero(e.target.value)}
        className={`border rounded-md p-2 w-full focus:outline-none ${
          isDarkMode ? "border-[#EDFDFD] bg-[#27413C] text-white" : "border-gray-600 bg-white text-black"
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
          isDarkMode ? "border-[#EDFDFD] bg-[#27413C] text-white" : "border-gray-600 bg-white text-black"
        } focus:border-[#10BC00]`}
      />

      <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
        <p
          className={`font-medium text-sm border rounded-md p-2 w-full sm:w-60 text-center sm:text-left ${
            isDarkMode ? "border-[#EDFDFD] bg-[#27413C] text-[#D6EFCD]" : "border-gray-600 bg-white text-black"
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
              isDarkMode ? "border-[#EDFDFD] bg-[#27413C] text-white" : "border-gray-600 bg-white text-black"
            } focus:border-[#10BC00]`}
            placeholder="Anos"
          />
          <input
            type="number"
            value={mesesContrib}
            onChange={(e) => setMesesContrib(e.target.value)}
            className={`w-1/2 sm:w-20 border rounded-md p-2 focus:outline-none ${
              isDarkMode ? "border-[#EDFDFD] bg-[#27413C] text-white" : "border-gray-600 bg-white text-black"
            } focus:border-[#10BC00]`}
            placeholder="Meses"
          />
        </div>
      </div>

      <button
        onClick={calcularAposentadoria}
        className={`bg-[#27413C] text-white font-bold py-2 rounded-full mt-2 w-full hover:transition-colors ${
          isDarkMode ? "hover:bg-[#00FF51] border" : "hover:bg-green-600"
        }`}
      >
        CALCULAR
      </button>

      <div
        className={`border-t pt-4 grid grid-cols-2 gap-4 text-center text-xs sm:text-sm font-semibold ${
          isDarkMode ? "border-[#EDFDFD] text-[#D6EFCD]" : "border-gray-700 text-gray-700"
        }`}
      >
        <div className="border rounded-md p-2">
          <p>Idade necessária</p>
          <p
            className={`text-lg ${
              resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
            }`}
          >
            {resAposent?.idadeNecessaria ?? "—"}
          </p>
        </div>
        <div className="border rounded-md p-2">
          <p>Idade faltante</p>
          <p
            className={`text-lg ${
              resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
            }`}
          >
            {resAposent?.idadeFaltante ?? "—"}
          </p>
        </div>
        <div className="border rounded-md p-2">
          <p>Contribuição necessária</p>
          <p
            className={`text-lg ${
              resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
            }`}
          >
            {resAposent?.contribuicaoNecessaria ?? "—"}
          </p>
        </div>
        <div className="border rounded-md p-2">
          <p>Contribuição faltante</p>
          <p
            className={`text-lg ${
              resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
            }`}
          >
            {resAposent?.contribuicaoFaltante ?? "—"}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <section
      className={`min-h-screen flex flex-col items-center justify-start -mt-4 px-4 sm:px-0 ${
        isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5]"
      }`}
    >
      <h2
        className={`text-2xl sm:text-4xl font-extrabold text-center mb-4 leading-snug sm:leading-tight ${
          isDarkMode ? "text-[#D6EFCD]" : ""
        }`}
      >
        Planeje seu futuro financeiro <br />
        <span className={isDarkMode ? "text-[#1af961]" : "text-green-600"}>com inteligência.</span>
      </h2>

      <motion.div
        className={`p-3 sm:p-7 rounded-xl shadow-2xl w-full max-w-sm sm:max-w-[450px] border relative ${
          isDarkMode ? "bg-[#27413cfe] border-[#EDFDFD]" : "bg-white border-gray-300"
        }`}
        animate={{ rotateY: modo === "juros" ? 0 : 180 }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        style={{ transformStyle: "preserve-3d" }}
      >
        <div className="flex justify-center mb-4 text-sm sm:text-base">
          <motion.button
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
            animate={{ rotateY: modo === "juros" ? 0 : -180 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            style={{ transformStyle: "preserve-3d", backfaceVisibility: "visible" }}
          >
            Juros compostos
          </motion.button>
          <motion.span
            className={`text-2xl ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-400"}`}
            animate={{ rotateY: modo === "juros" ? 0 : -180 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            style={{ transformStyle: "preserve-3d", backfaceVisibility: "visible" }}
          >
            /
          </motion.span>
          <motion.button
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
            animate={{ rotateY: modo === "juros" ? 0 : -180 }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
            style={{ transformStyle: "preserve-3d", backfaceVisibility: "visible" }}
          >
            Aposentadoria
          </motion.button>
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
                    ? "border-[#EDFDFD] bg-[#27413c] text-[#ffffff]"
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
                    ? "border-[#EDFDFD] bg-[#27413C] text-white"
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
                    ? "border-[#EDFDFD] bg-[#27413C] text-white"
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
                      ? "border-[#EDFDFD] bg-[#27413C] text-white"
                      : "border-gray-600 bg-white text-black"
                  } focus:border-[#10BC00]`}
                />
                <select
                  className={`border rounded-md p-2 w-full sm:w-auto focus:outline-none ${
                    isDarkMode
                      ? "border-[#EDFDFD] bg-[#27413C] text-white"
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
                className={`bg-[#27413C] text-white font-bold py-2 rounded-full mt-1 w-full hover:transition-colors ${
                  isDarkMode ? "hover:bg-[#00FF51] border" : "hover:bg-green-600"
                }`}
              >
                CALCULAR
              </button>
              <div
                className={`mt-1 border-t pt-3 flex flex-col sm:flex-row justify-around text-center text-sm font-semibold ${
                  isDarkMode ? "border-[#EDFDFD] text-[#D6EFCD]" : "border-gray-700 text-gray-700"
                }`}
              >
                <div className="mb-2 sm:mb-0">
                  <p>Valor Final</p>
                  <p
                    className={`text-lg ${
                      resultado.valorFinal ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
                    }`}
                  >
                    R$ {resultado.valorFinal ?? "0,00"}
                  </p>
                </div>
                <div className="mb-2 sm:mb-0">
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

const CalculadoraWithTheme: React.FC = () => {
  const { isDarkMode } = useTheme();
  return <Calculadora />;
};

export default Calculadora;