import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./carousel.css";
import { useTheme } from "../../ThemeContext"; // Ajuste o caminho conforme a estrutura do projeto

// Defina uma interface para as props
interface CardhomeProps {
  isDarkMode: boolean;
}

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  pl: number;
  roe: number;
  dy: number;
  ps: number;
  variacao?: number;
}

const Cardhome: React.FC<CardhomeProps> = ({ isDarkMode }) => {
  const [empresas, setEmpresas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchEmpresas = async () => {
      try {
        const res = await axios.get("http://localhost:8000/api/empresas/recentes");
        setEmpresas(res.data);
      } catch (error) {
        console.error("Erro ao buscar empresas recentes:", error);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresas();
  }, []);

  if (carregando) return <p>Carregando dados...</p>;

  return (
    <section
      className={`w-full py-0 ${
        isDarkMode ? "bg-[#01221B] text-white " : "bg-[#f5f5f5] text-gray-800"
      }`}
    >
      <div className="max-w-8xl mx-auto px-2">
        <h2
          className={`text-2xl font-semibold mb-8 text-center md:text-left md:pl-35 ${
            isDarkMode ? "text-[#FFFFFF]" : "text-gray-800"
          }`}
        >
          Empresas recentes
        </h2>

        <div className="overflow-hidden group max-w-[1200px] mx-auto">
          <div className="flex gap-6 animate-carousel group-hover:paused ">
            {empresas.map((empresa, i) => (
              <div
                key={i}
                className={`flex-none w-[250px] h-[310px] flex flex-col justify-between rounded-lg p-8 text-center shadow-md ${
                  isDarkMode
                    ? "bg-[#27413c7f] border-[#EDFDFD] text-white border"
                    : "bg-white border border-gray-300 text-black"
                }`}
              >
                <div className="flex-grow">
                  <h3
                    className={`text-lg font-semibold leading-snug truncate ${
                      isDarkMode ? "text-[#EBEBEB]" : "text-gray-800"
                    }`}
                  >
                    {empresa.nome}
                  </h3>
                  <p
                    className={`mb-4 ${
                      isDarkMode ? "text-[#999494]" : "text-gray-600"
                    }`}
                  >
                    {empresa.ticker}
                  </p>

                  <div className="grid grid-cols-2 text-sm gap-y-4">
                    <div>
                      <p
                        className={`${
                          isDarkMode ? "text-[#FFFFFF]" : "text-gray-800"
                        }`}
                      >
                        P/L
                      </p>
                      <p
                        className={`font-semibold ${
                          isDarkMode ? "text-[#00FF51]" : "text-green-500"
                        }`}
                      >
                        {empresa.pl.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p
                        className={`${
                          isDarkMode ? "text-[#FFFFFF]" : "text-gray-800"
                        }`}
                      >
                        ROE
                      </p>
                      <p
                        className={`font-semibold ${
                          isDarkMode ? "text-[#00FF51]" : "text-green-500"
                        }`}
                      >
                        {empresa.roe.toFixed(2)}%
                      </p>
                    </div>
                    <div>
                      <p
                        className={`${
                          isDarkMode ? "text-[#FFFFFF]" : "text-gray-800"
                        }`}
                      >
                        DY
                      </p>
                      <p
                        className={`font-semibold ${
                          isDarkMode ? "text-[#00FF51]" : "text-green-500"
                        }`}
                      >
                        {empresa.dy.toFixed(2)}%
                      </p>
                    </div>
                    <div>
                      <p
                        className={`${
                          isDarkMode ? "text-[#FFFFFF]" : "text-gray-800"
                        }`}
                      >
                        PS
                      </p>
                      <p
                        className={`font-semibold ${
                          isDarkMode ? "text-[#00FF51]" : "text-green-500"
                        }`}
                      >
                        {empresa.ps.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => navigate(`/empresa/${empresa.ticker}`)}
                  className={`mt-6 text-sm px-3 py-1 rounded-md hover:transition-colors ${
                    isDarkMode
                      ? "bg-[#6ad152] text-white hover:bg-[#529437]"
                      : "bg-green-500 text-white hover:bg-green-600"
                  }`}
                >
                  Ver detalhes
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

// Wrapper para passar isDarkMode via ThemeContext
const CardhomeWithTheme: React.FC = () => {
  const { isDarkMode } = useTheme();
  return <Cardhome isDarkMode={isDarkMode} />;
};

export default Cardhome;