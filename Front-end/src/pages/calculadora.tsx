import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../ThemeContext";
import Chart from "chart.js/auto";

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
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    document.body.classList.toggle("dark-mode", isDarkMode);
    return () => {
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

  const calcularJuros = (customTempo?: number) => {
    const P = parseFloat(valInicial) || 0;
    const PMT = parseFloat(aporte) || 0;
    const i = (parseFloat(taxa) || 0) / 100;
    const n = customTempo !== undefined ? customTempo : parseInt(tempo) * (periodo === "anos" ? 12 : 1);

    const montante = P * Math.pow(1 + i, n) + (PMT * (Math.pow(1 + i, n) - 1)) / i;
    const investido = P + PMT * n;
    const juros = montante - investido;

    return {
      valorFinal: montante.toFixed(2),
      valorInvestido: investido.toFixed(2),
      jurosAcumulado: juros.toFixed(2),
    };
  };

  const updateChart = () => {
    if (!chartRef.current) return;

    const periodos = [12, 24, 36, 48, 60, 120, 240, 360];
    const resultados = periodos.map((p) => calcularJuros(p));

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const ajustarValor = (val: number) => (val > 0 ? val : 1);

    chartInstanceRef.current = new Chart(chartRef.current, {
      type: "bar",
      data: {
        labels: ["1 ano", "2 anos", "3 anos", "4 anos", "5 anos", "10 anos", "20 anos", "30 anos"],
        datasets: [
          {
            label: "Valor Final (R$)",
            data: resultados.map((r) => ajustarValor(parseFloat(r.valorFinal || "0"))),
            backgroundColor: isDarkMode ? "rgba(0, 255, 81, 0.6)" : "rgba(34, 197, 94, 0.6)",
            borderColor: isDarkMode ? "gray-300" : "rgba(34, 197, 94, 1)",
            borderWidth: 1,
          },
          {
            label: "Valor Investido (R$)",
            data: resultados.map((r) => ajustarValor(parseFloat(r.valorInvestido || "0"))),
            backgroundColor: isDarkMode ? "rgba(59, 130, 246, 0.6)" : "rgba(37, 99, 235, 0.6)",
            borderColor: isDarkMode ? "rgba(59, 130, 246, 1)" : "rgba(37, 99, 235, 1)",
            borderWidth: 1,
          },
          {
            label: "Juros Acumulados (R$)",
            data: resultados.map((r) => ajustarValor(parseFloat(r.jurosAcumulado || "0"))),
            backgroundColor: isDarkMode ? "rgba(255, 255, 255, 0.6)" : "rgba(107, 114, 128, 0.6)",
            borderColor: isDarkMode ? "rgba(255, 255, 255, 1)" : "rgba(107, 114, 128, 1)",
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            type: "logarithmic",
            min: 1,
            title: {
              display: true,
              text: "Valor (R$)",
              color: isDarkMode ? "#FFFFFF" : "#000000",
              font: { size: window.innerWidth < 640 ? 12 : 16 },
            },
            ticks: {
              color: isDarkMode ? "#FFFFFF" : "#000000",
              font: { size: window.innerWidth < 640 ? 10 : 12 },
              maxTicksLimit: 5,
              callback: (value) => {
                const num = Number(value);
                return num >= 1000 ? num.toLocaleString() : num.toString();
              },
            },
            grid: {
              color: isDarkMode ? "#ffffff" : "rgba(0, 0, 0, 0.1)",
            },
          },
          x: {
            title: {
              display: true,
              text: "Período",
              color: isDarkMode ? "#FFFFFF" : "#000000",
              font: { size: window.innerWidth < 640 ? 12 : 16 },
            },
            ticks: {
              color: isDarkMode ? "#FFFFFF" : "#000000",
              font: { size: window.innerWidth < 640 ? 10 : 12 },
            },
            grid: {
              display: false,
            },
          },
        },
        plugins: {
          legend: {
            labels: {
              color: isDarkMode ? "#FFFFFF" : "#000000",
              font: { size: window.innerWidth < 640 ? 10 : 12 },
            },
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const value = context.parsed.y;
                return `${context.dataset.label}: R$${value.toFixed(2).replace(".", ",")}`;
              },
            },
          },
        },
      },
    });
  };

  const handleCalcularJuros = () => {
    const result = calcularJuros();
    setResultado(result);
    updateChart();
  };

  const calcularAposentadoria = () => {
    if (!genero || !dataNasc) return;

    const dataNascimento = new Date(dataNasc);
    const hoje = new Date();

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

    const mesesFaltantesIdade = (idadeMinima - idade) * 12;
    const anosFaltantesIdade = Math.floor(mesesFaltantesIdade / 12);
    const mesesRestantesIdade = mesesFaltantesIdade % 12;

    const textoIdadeFaltante =
      mesesFaltantesIdade <= 0
        ? "Você já atingiu a idade mínima."
        : `${anosFaltantesIdade} anos e ${mesesRestantesIdade} meses`;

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
    <div className="flex flex-col gap-3">
      <select
        value={genero}
        onChange={(e) => setGenero(e.target.value)}
        className={`border rounded-md p-2 w-full max-w-full focus:outline-none text-xs xs:text-sm sm:text-base ${
          isDarkMode ? "border-[#EDFDFD] bg-[#27413C] text-white" : "border-gray-600 bg-white text-black"
        } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
        aria-label="Selecionar gênero"
      >
        <option value="">Gênero</option>
        <option value="masculino">Masculino</option>
        <option value="feminino">Feminino</option>
      </select>

      <input
        type="date"
        value={dataNasc}
        onChange={(e) => setDataNasc(e.target.value)}
        className={`border rounded-md p-2 w-full max-w-full focus:outline-none text-sm xs:text-sm sm:text-base ${
          isDarkMode ? "border-[#EDFDFD] bg-[#27413C] text-white" : "border-gray-600 bg-white text-black"
        } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
        aria-label="Data de nascimento"
      />

      <div className="flex flex-col sm:flex-row items-center gap-2 w-full overflow-x-hidden">
        <p
          className={`sm:basis-1/2 w-full font-medium text-xs xs:text-sm sm:text-base border rounded-md p-2 text-center sm:text-left ${
            isDarkMode
              ? "border-[#EDFDFD] bg-[#27413C] text-[#D6EFCD]"
              : "border-gray-600 bg-white text-black"
          }`}
        >
          Tempo de contribuição
        </p>
        <div className="sm:basis-1/2 flex gap-2 w-full min-w-0">
          <input
            type="number"
            value={anosContrib}
            onChange={(e) => setAnosContrib(e.target.value)}
            className={`w-1/2 min-w-0 border rounded-md p-2 focus:outline-none text-xs xs:text-sm sm:text-base ${
              isDarkMode
                ? "border-[#EDFDFD] bg-[#27413C] text-white"
                : "border-gray-600 bg-white textddagger"
            } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
            placeholder="Anos"
            aria-label="Anos de contribuição"
          />
          <input
            type="number"
            value={mesesContrib}
            onChange={(e) => setMesesContrib(e.target.value)}
            className={`w-1/2 min-w-0 border rounded-md p-2 focus:outline-none text-xs xs

:text-sm sm:text-base ${
              isDarkMode
                ? "border-[#EDFDFD] bg-[#27413C] text-white"
                : "border-gray-600 bg-white text-black"
            } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
            placeholder="Meses"
            aria-label="Meses de contribuição"
          />
        </div>
      </div>
      <button
        onClick={calcularAposentadoria}
        className={`bg-[#16a844] text-white font-bold py-3 mt-3 rounded-full w-full max-w-full min-h-[48px] hover:transition-colors ${
          isDarkMode ? "hover:bg-[#00FF51]" : "hover:bg-green-600"
        } focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
        aria-label="Calcular aposentadoria"
      >
        CALCULAR
      </button>

      <div
        className={`border-t pt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-center text-xs xs:text-sm sm:text-base font-semibold ${
          isDarkMode ? "border-[#EDFDFD] text-[#D6EFCD]" : "border-gray-700 text-gray-700"
        }`}
      >
        <div className="border rounded-md p-3">
          <p>Idade necessária</p>
          <p
            className={`text-xs xs:text-sm sm:text-base ${
              resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
            }`}
          >
            {resAposent?.idadeNecessaria ?? "—"}
          </p>
        </div>
        <div className="border rounded-md p-3">
          <p>Idade faltante</p>
          <p
            className={`text-xs xs:text-sm sm:text-base ${
              resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
            }`}
          >
            {resAposent?.idadeFaltante ?? "—"}
          </p>
        </div>
        <div className="border rounded-md p-3">
          <p>Contribuição necessária</p>
          <p
            className={`text-xs xs:text-sm sm:text-base ${
              resAposent ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
            }`}
          >
            {resAposent?.contribuicaoNecessaria ?? "—"}
          </p>
        </div>
        <div className="border rounded-md p-3">
          <p>Contribuição faltante</p>
          <p
            className={`text-xs xs:text-sm sm:text-base ${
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
      className={`calculadora-section px-2 xs:px-4 sm:px-6 py-6 w-full min-h-screen overflow-x-hidden ${
        isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5]"
      }`}
    >
      <div className="flex justify-center mb-3">
        <h2
          className={`calculadora-title text-2xl -mt-7 xs:text-2xl sm:text-4xl md:text-4xl font-extrabold text-center leading-tight ${
            isDarkMode ? "text-[#D6EFCD]" : ""
          }`}
        >
          Planeje seu futuro financeiro <br />
          <span className={isDarkMode ? "text-[#1af961]" : "text-green-600"}>com inteligência.</span>
        </h2>
      </div>

      <div className="flex flex-col items-center gap-4 xs:gap-6 px-2 xs:px-4 sm:px-6 h-auto">
        {/* Formulário da Calculadora */}
        <motion.div
          className={`p-3 xs:p-4 sm:p-5 rounded-xl shadow-lg w-full max-w-2xl border relative overflow-auto ${
            isDarkMode ? "bg-[#27413cfe] border-[#EDFDFD]" : "bg-white border-gray-300"
          }`}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex justify-center mb-3 text-sm xs:text-sm sm:text-base">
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
              aria-label="Modo juros compostos"
            >
              Juros compostos
            </button>
            <span className={`text-xl ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-400"}`}>/</span>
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
              aria-label="Modo aposentadoria"
            >
              Aposentadoria
            </button>
          </div>

          <AnimatePresence mode="wait">
            {modo === "juros" ? (
              <motion.div
                key="juros"
                className="flex flex-col gap-3"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <input
                  type="number"
                  placeholder="Valor inicial (R$)"
                  value={valInicial}
                  onChange={(e) => setValInicial(e.target.value)}
                  className={`border rounded-md p-2 w-full max-w-full focus:outline-none text-xs xs:text-sm sm:text-base ${
                    isDarkMode
                      ? "border-[#EDFDFD] bg-[#27413C] text-[#ffffff]"
                      : "border-gray-600 bg-white text-black"
                  } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
                  aria-label="Valor inicial em reais"
                />
                <input
                  type="number"
                  placeholder="Aportes Mensais (R$)"
                  value={aporte}
                  onChange={(e) => setAporte(e.target.value)}
                  className={`border rounded-md p-2 w-full max-w-full focus:outline-none text-xs xs:text-sm sm:text-base ${
                    isDarkMode
                      ? "border-[#EDFDFD] bg-[#27413C] text-white"
                      : "border-gray-600 bg-white text-black"
                  } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
                  aria-label="Aportes mensais em reais"
                />
                <input
                  type="number"
                  placeholder="Taxa de Juros (% ao mês)"
                  value={taxa}
                  onChange={(e) => setTaxa(e.target.value)}
                  className={`border rounded-md p-2 w-full max-w-full focus:outline-none text-xs xs:text-sm sm:text-base ${
                    isDarkMode
                      ? "border-[#EDFDFD] bg-[#27413C] text-white"
                      : "border-gray-600 bg-white text-black"
                  } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
                  aria-label="Taxa de juros ao mês"
                />
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="number"
                    placeholder="Período"
                    value={tempo}
                    onChange={(e) => setTempo(e.target.value)}
                    className={`border rounded-md p-2 w-full max-w-full focus:outline-none text-xs xs:text-sm sm:text-base ${
                      isDarkMode
                        ? "border-[#EDFDFD] bg-[#27413C] text-white"
                        : "border-gray-600 bg-white text-black"
                    } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
                    aria-label="Período de investimento"
                  />
                  <select
                    className={`border rounded-md p-2 w-full max-w-full focus:outline-none text-xs xs:text-sm sm:text-base ${
                      isDarkMode
                        ? "border-[#EDFDFD] bg-[#27413C] text-white"
                        : "border-gray-600 bg-white text-black"
                    } focus:border-[#10BC00] focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
                    value={periodo}
                    onChange={(e) => setPeriodo(e.target.value)}
                    aria-label="Unidade de período"
                  >
                    <option value="meses">Meses</option>
                    <option value="anos">Anos</option>
                  </select>
                </div>
                <button
                  onClick={handleCalcularJuros}
                  className={`bg-[#16a844] text-white font-bold py-3 mt-3 rounded-full w-full max-w-full min-h-[48px] hover:transition-colors ${
                    isDarkMode ? "hover:bg-[#00FF51]" : "hover:bg-green-600"
                  } focus-visible:ring-2 focus-visible:ring-[#10BC00]`}
                  aria-label="Calcular juros compostos"
                >
                  CALCULAR
                </button>
                <div
                  className={`mt-3 border-t pt-2 flex flex-col sm:flex-row justify-around text-center text-xs xs:text-sm sm:text-base font-semibold ${
                    isDarkMode ? "border-[#EDFDFD] text-[#D6EFCD]" : "border-gray-700 text-gray-700"
                  }`}
                >
                  <div className="mb-1 sm:mb-0 text-sm">
                    <p>Valor Final</p>
                    <p
                      className={`text-sm xs:text-sm sm:text-base ${
                        resultado.valorFinal ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
                      }`}
                    >
                      R$ {resultado.valorFinal ?? "0,00"}
                    </p>
                  </div>
                  <div className="mb-1 sm:mb-0 text-sm">
                    <p>Valor Investido</p>
                    <p
                      className={`text-sm xs:text-sm sm:text-base ${
                        resultado.valorInvestido ? (isDarkMode ? "text-[#FFFFFF]" : "text-black") : "text-gray-400"
                      }`}
                    >
                      R$ {resultado.valorInvestido ?? "0,00"}
                    </p>
                  </div>
                  <div className="text-sm">
                    <p>Juros acumulado</p>
                    <p
                      className={`text-sm xs:text-sm sm:text-base ${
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
                className="flex flex-col gap-3"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                {renderFormularioAposentadoria()}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Gráfico */}
        {modo === "juros" && (
          <div className="w-full max-w-2xl mt-10">
            <h2
              className={`calculadora-title text-lg -mt-5 mb-5 xs:text-xl sm:text-2xl md:text-2xl font-extrabold text-center leading-tight ${
            isDarkMode ? "text-[#D6EFCD]" : ""
          }`}
            >
              Projeção de Investimento
            </h2>
            <div
              className={`chart-container border rounded-lg p-3 ${
                isDarkMode ? "border-[#EDFDFD]" : "border-gray-300"
              }`}
              style={{ height: "100%", minHeight: "400px", maxHeight: "80vh" }}
            >
              <canvas ref={chartRef}></canvas>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Calculadora;