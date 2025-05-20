import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { useTheme } from "../ThemeContext"; // Importando o ThemeContext

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  variacao: number;
  roe: number;
  dy: number;
  pl: number;
  ps: number;
  logoUrl?: string;
}

const EmpresaDetalhesPage = () => {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();
  const { isDarkMode } = useTheme(); // Usando o ThemeContext

  const [empresa, setEmpresa] = useState<EmpresaData | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const fetchEmpresa = async () => {
      try {
        const response = await axios.get(`http://localhost:8000/api/company/${ticker}`);
        const data = response.data;
        const empresaData: EmpresaData = {
          nome: data.nome,
          ticker: data.ticker,
          preco: data.preco,
          variacao: data.variacao,
          roe: data.roe,
          dy: data.dy,
          pl: data.pl,
          ps: data.ps,
          logoUrl: data.logoUrl || undefined,
        };
        setEmpresa(empresaData);
      } catch (error) {
        console.error("Erro ao buscar dados da empresa:", error);
        setEmpresa(null);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresa();
  }, [ticker]);

  if (carregando) return <p className={`p-6 text-center ${isDarkMode ? "text-white" : "text-black"}`}>Carregando dados...</p>;
  if (!empresa) return <p className={`p-6 text-center ${isDarkMode ? "text-white" : "text-black"}`}>Empresa não encontrada.</p>;

  const precoColor = empresa.variacao >= 0 ? "text-green-600" : "text-red-600";
  const Icon = empresa.variacao >= 0 ? ArrowUpRight : ArrowDownRight;

  // Dados fictícios para a tabela e o gráfico
  const financialData = [
    { metrica: "Receita Líquida", "2018": "15,8 T", "2020": "16,8 T", "2021": "15,2 T", "2022": "15,6 T" },
    { metrica: "Lucro Líquido", "2018": "24,8 mil", "2020": "22,5 mil", "2021": "21,5 mil", "2022": "22,7 mil" },
    { metrica: "ROE", "2018": "6,23x", "2020": "6,02x", "2021": "6,73x", "2022": "6,73x" },
  ];

  const chartData = [
    { ano: "2018", lucro: 24.8, roe: 40 },
    { ano: "2020", lucro: 22.5, roe: 60 },
    { ano: "2021", lucro: 21.5, roe: 80 },
    { ano: "2022", lucro: 22.7, roe: 120 },
  ];

  return (
    <div className={`p-6 space-y-3 flex flex-col items-center min-h-screen ${isDarkMode ? "bg-[#01221B]" : "bg-[#f5f5f5]"}`}>
      {/* Botão Voltar */}
      <div className="w-full max-w-6xl">
        <button
          onClick={() => navigate(-1)}
          className={`px-4 py-2 rounded ${
            isDarkMode
              ? "bg-[#00FF51] hover:bg-[#10BC00] text-white"
              : "bg-green-500 hover:bg-green-600 text-white"
          }`}
        >
          Voltar
        </button>
      </div>

      {/* Cabeçalho da empresa com indicadores */}
      <div className={`rounded-lg shadow-md p-6 w-full max-w-6xl flex flex-col space-y-6 ${
        isDarkMode ? "bg-[#e7e4e4] text-white" : "bg-white text-black"
      }`}>
        <div className="flex flex-col md:flex-row justify-between items-center mb-18">
          <div className="flex items-center space-x-4">
            {empresa.logoUrl ? (
              <img src={empresa.logoUrl} alt="Logo" className="w-20 h-20 rounded-lg object-contain" />
            ) : (
              <div className={`w-20 h-20 rounded flex items-center justify-center ${
                isDarkMode ? "bg-[#2a2a2a]" : "bg-gray-200"
              }`}>Logo</div>
            )}
            <div>
              <h2 className={`text-lg font-semibold ${isDarkMode ? "text-[#000000]" : "text-black"}`}>{empresa.nome}</h2>
              <p className={` ${isDarkMode ? "text-[#5b5959]" : "text-gray-500"}`}>{empresa.ticker}</p>
            </div>
          </div>
          <div className="text-right">
            <p className={`text-2xl font-bold ${precoColor}`}>
              R${empresa.preco.toFixed(2)}
              <span className="ml-1">{empresa.variacao >= 0 ? "↑" : "↓"}</span>
            </p>
            <p className={`text-sm ${precoColor}`}>
              {empresa.variacao.toFixed(2)}% <span className={isDarkMode ? "text-[#D6EFCD]" : "text-gray-500"}>hoje</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { nome: "ROE", valor: empresa.roe, unit: "%" },
            { nome: "DY", valor: empresa.dy, unit: "%" },
            { nome: "P/L", valor: empresa.pl, unit: "" },
            { nome: "P/S", valor: empresa.ps, unit: "" },
          ].map(({ nome, valor, unit }) => (
            <div key={nome} className="flex flex-col items-center">
              <p className={`uppercase text-lg mb-1 ${isDarkMode ? "text-[#323131]" : "text-black"}`}>{nome}</p>
              <div className={`bg-white border rounded-lg shadow-sm p-4 w-full text-center ${
                isDarkMode ? "border-[#EDFDFD] bg-[#42772D] text-white" : "border-gray-300 bg-white text-black"
              }`}>
                <p className="text-lg font-bold text-green-600">
                  {valor.toFixed(2)}
                  {unit}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Rentabilidade */}
      <div className={`rounded-lg shadow-md p-10 w-full max-w-6xl ${
        isDarkMode ? "bg-[#e7e4e4] text-[#323131]" : "bg-white text-black"
      }`}>
        <h3 className={`text-lg font-semibold mb-8 ${isDarkMode ? "text-[#0a0a0a]" : "text-black"}`}>Rentabilidade {empresa.nome}</h3>
        <div className={`flex justify-between text-sm border-b ${
          isDarkMode ? "text-[#323131] border-[#1d2020]" : "text-gray-700 border-gray-500"
        }`}>
          {["1 ano ","|", "9 meses","|", "6 meses","|", "3 meses","|", "1 mês","|", "Hoje"].map((periodo) => (
            <span key={periodo}>{periodo}</span>
          ))}
        </div>
      </div>

      {/* Resultados Financeiros */}
      <div className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${
        isDarkMode ? "bg-[#e7e4e4] text-[#323131]" : "bg-white text-black"
      }`}>
        <h3 className={`text-lg font-semibold mb-6 ${isDarkMode ? "text-[#323131]" : "text-black"}`}>Resultados Financeiros</h3>
        <div className="flex flex-col md:flex-row gap-6">
          {/* Tabela à esquerda */}
          <div className="w-full md:w-1/2 overflow-x-auto mt-6">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr className={`min-h-16 ${isDarkMode ? "bg-[#2a2a2a]" : "bg-gray-100"}`}>
                  <th className={`p-4 border-b ${isDarkMode ? "bg-[none] border-[#EDFDFD] text-white" : "bg-[#ffffff] border-b-gray-300 text-black"} text-sm font-semibold`}></th>
                  <th className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} text-sm font-semibold`}>2018</th>
                  <th className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} text-sm font-semibold`}>2020</th>
                  <th className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} text-sm font-semibold`}>2021</th>
                  <th className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} text-sm font-semibold`}>2022</th>
                </tr>
              </thead>
              <tbody>
                {financialData.map((row, index) => (
                  <tr key={index} className={`${index % 2 === 0 ? (isDarkMode ? "bg-[#2a2a2a]" : "bg-white") : (isDarkMode ? "bg-[#333333]" : "bg-gray-50")} min-h-12`}>
                    <td className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} font-semibold text-sm`}>{row.metrica}</td>
                    <td className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} text-sm`}>{row["2018"]}</td>
                    <td className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} text-sm`}>{row["2020"]}</td>
                    <td className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} text-sm`}>{row["2021"]}</td>
                    <td className={`p-4 border ${isDarkMode ? "border-[#EDFDFD] text-white" : "border-gray-300 text-black"} text-sm`}>{row["2022"]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Gráfico à direita */}
          <div className="w-full md:w-1/2">
            <ComposedChart width={500} height={350} data={chartData} className="mx-auto">
              <CartesianGrid stroke={isDarkMode ? "#344" : "#e5e7eb"} strokeDasharray="3 3" />
              <XAxis dataKey="ano" stroke={isDarkMode ? "#D6EFCD" : "#000000"} />
              <YAxis domain={[0, 120]} stroke={isDarkMode ? "#D6EFCD" : "#000000"} />
              <Tooltip contentStyle={{ backgroundColor: isDarkMode ? "#2a2a2a" : "#fff", color: isDarkMode ? "#D6EFCD" : "#000" }} />
              <Legend wrapperStyle={{ color: isDarkMode ? "#D6EFCD" : "#000" }} />
              <Bar dataKey="lucro" fill={isDarkMode ? "#4b5e5a" : "#4b5e5a"} name="Lucro Líquido" />
              <Line type="monotone" dataKey="roe" stroke={isDarkMode ? "#D6EFCD" : "#000000"} strokeWidth={2} name="ROE" />
            </ComposedChart>
          </div>
        </div>
      </div>

      {/* Resumo Executivo */}
      <div className={`rounded-lg shadow-md p-10 w-full max-w-6xl ${
        isDarkMode ? "bg-[#e7e4e4] text-[#323131]" : "bg-white text-black"
      }`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? "text-[#323131]" : "text-black"}`}>Resumo Executivo {empresa.nome}</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className={`bg-white rounded-lg shadow-md p-4 flex flex-col min-h-40 ${
            isDarkMode ? "bg-[#42772D] text-white" : "bg-white text-black"
          }`}>
            <p className={`font-semibold mb-1 text-sm ${isDarkMode ? "text-[#323131]" : "text-black"}`}>Conclusão</p>
            <p className={`text-gray-600 text-sm flex-1 ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}>
              Análise detalhada da empresa baseada nos dados financeiros disponíveis...
            </p>
          </div>
          <div className={`bg-white rounded-lg shadow-md p-4 flex flex-col min-h-40 ${
            isDarkMode ? "bg-[#42772D] text-white" : "bg-white text-black"
          }`}>
            <p className={`font-semibold mb-1 text-sm ${isDarkMode ? "text-[#323131]" : "text-black"}`}>Pontos Positivos</p>
            <p className={`text-gray-600 text-sm flex-1 ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}>Crescimento consistente, boa gestão...</p>
          </div>
          <div className={`bg-white rounded-lg shadow-md p-4 flex flex-col min-h-40 ${
            isDarkMode ? "bg-[#42772D] text-white" : "bg-white text-black"
          }`}>
            <p className={`font-semibold mb-1 text-sm ${isDarkMode ? "text-[#323131]" : "text-black"}`}>Pontos Negativos</p>
            <p className={`text-gray-600 text-sm flex-1 ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}>Volatilidade no mercado, dívidas...</p>
          </div>
          <div className={`bg-white rounded-lg shadow-md p-4 flex flex-col min-h-40 ${
            isDarkMode ? "bg-[#42772D] text-white" : "bg-white text-black"
          }`}>
            <p className={`font-semibold mb-1 text-sm ${isDarkMode ? "text-[#323131]" : "text-black"}`}>Pontos de Atenção</p>
            <p className={`text-gray-600 text-sm flex-1 ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}>Riscos regulatórios, competição...</p>
          </div>
          <div className={`bg-white rounded-lg shadow-md p-4 flex flex-col min-h-40 ${
            isDarkMode ? "bg-[#42772D] text-white" : "bg-white text-black"
          }`}>
            <p className={`font-semibold mb-1 text-sm ${isDarkMode ? "text-[#323131]" : "text-black"}`}>Previsão para 2026</p>
            <p className={`text-gray-600 text-sm flex-1 ${isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"}`}>Projeção de crescimento de X%...</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmpresaDetalhesPage;