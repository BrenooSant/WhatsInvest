import axios from 'axios';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTheme } from '../ThemeContext'; // Importando o ThemeContext

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  pl: number | string | null;
  roe: number | string | null;
  dy: number | string | null;
  ps: number | string | null;
  variacao: number;
}

export default function EmpresaLista() {
  const [empresas, setEmpresas] = useState<EmpresaData[]>([]);
  const [empresasFiltradas, setEmpresasFiltradas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const navigate = useNavigate();
  const { isDarkMode } = useTheme(); // Usando o ThemeContext

  useEffect(() => {
    const fetchEmpresas = async () => {
      try {
        const response = await axios.get('http://localhost:8000/api/companies');
        const todasEmpresas: EmpresaData[] = response.data;
        setEmpresas(todasEmpresas);
        setEmpresasFiltradas(todasEmpresas);
      } catch (error) {
        console.error('Erro ao buscar dados do back-end:', error);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresas();
  }, []);

  const handleBusca = (termo: string) => {
    const filtro = termo.toLowerCase();
    const filtradas = empresas.filter(
      (empresa) =>
        empresa.nome.toLowerCase().includes(filtro) || empresa.ticker.toLowerCase().includes(filtro)
    );
    setEmpresasFiltradas(filtradas);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBusca(e.target.value);
    handleBusca(e.target.value);
  };

  const getColorClass = (valor: number | string | null, isPercent = false) => {
    if (valor === null || valor === 'N/A') return isDarkMode ;
    const numero = typeof valor === 'number' ? valor : parseFloat(valor.replace(',', '.')) || 0;

    // Critérios para definir cor
    if (isPercent) {
      // DY e ROE (percentuais)
      return numero > 0 ? 'text-[#00FF51]' : 'text-[#fc1717]';
    } else {
      // P/L e P/S (valores absolutos)
      return numero > 0 && numero < 50 ? 'text-[#00FF51]' : 'text-[#fc1717]'; // Exemplo: P/L e P/S < 50 são considerados positivos
    }
  };

  if (carregando) return (
    <p className={`text-center mt-8 ${isDarkMode ? "text-white" : "text-black"}`}>
      Carregando dados...
    </p>
  );

  const formatValor = (valor: number | string | null, isPercent = false) => {
    if (valor === null || valor === 'N/A') return 'N/A';
    const numero = typeof valor === 'number' ? valor : parseFloat(valor.replace(',', '.')) || 0;
    return isPercent
      ? `${numero.toFixed(2).replace('.', ',')}%`
      : numero.toFixed(2).replace('.', ',');
  };

  return (
    <div className={`min-h-screen pt-0 ${isDarkMode ? "bg-[#01221B]" : "bg-[#f5f5f5]"}`}>
      <div className="container mx-auto px-4 sm:px-8 lg:px-20">
        <div className="flex items-center justify-center mb-9">
          <input
            type="text"
            placeholder="Procurar Empresa"
            value={busca}
            onChange={handleInputChange}
            className={`w-full max-w-5xl px-4 py-2 border rounded-full focus:outline-none ${
              isDarkMode
                ? "bg-[#27413c7f] border-[#EDFDFD] text-white "
                : "border-gray-400 bg-white text-black "
            }`}
          />
          <button
            onClick={() => handleBusca(busca)}
            className={`ml-3 px-6 py-2 text-white rounded-full transition ${
              isDarkMode
                ? "bg-[#00FF51]"
                : "bg-green-500"
            }`}
          >
            BUSCAR
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-0 gap-y-6 justify-center place-items-center">
          {empresasFiltradas.map((empresa) => {
            const precoColor = empresa.variacao >= 0 ? 'text-[#48fd07]' : 'text-[#fc1717]';
            const chevronIcon =
              empresa.variacao >= 0 ? (
                <ChevronUp size={20} className={precoColor} />
              ) : (
                <ChevronDown size={20} className={precoColor} />
              );

            return (
              <div
                key={empresa.ticker}
                onClick={() => navigate(`/empresa/${empresa.ticker}`)}
                className={`cursor-pointer border rounded-2xl p-6 shadow-sm w-full max-w-[500px] h-[200px] hover:shadow-md transition ${
                  isDarkMode
                    ? "border-[#EDFDFD] bg-gradient-to-tl from-[#26a48b7f] to-[#27413cbd] text-white"
                    : "border-gray-400 bg-white text-black"
                }`}
              >
                <div className="flex justify-between items-start mb-2 ml-2">
                  <div>
                    <h2 className={`text-xl font-medium leading-tight ${
                      isDarkMode ? "text-[#D6EFCD]" : "text-black"
                    }`}>
                      {empresa.nome}
                    </h2>
                    <p className={`text-sm mt-0.5 ${
                      isDarkMode ? "text-[#D6EFCD]" : "text-gray-500"
                    }`}>
                      {empresa.ticker}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xl font-semibold">
                    <span className={precoColor}>
                      {empresa.preco.toFixed(2).replace('.', ',')}
                    </span>
                    {chevronIcon}
                  </div>
                </div>

                <hr className={`my-4 ${isDarkMode ? "border-[#EDFDFD]" : "border-gray-200"}`} />

                <div className="grid grid-cols-4 gap-y-2 text-center text-sm">
                  <div>
                    <p className={`font-semibold ${
                      isDarkMode ? "text-[#D6EFCD]" : "text-gray-800"
                    }`}>P/L</p>
                    <p className={`font-semibold ${getColorClass(empresa.pl)}`}>
                      {formatValor(empresa.pl)}
                    </p>
                  </div>
                  <div>
                    <p className={`font-semibold ${
                      isDarkMode ? "text-[#D6EFCD]" : "text-gray-800"
                    }`}>ROE</p>
                    <p className={`font-semibold ${getColorClass(empresa.roe, true)}`}>
                      {formatValor(empresa.roe, true)}
                    </p>
                  </div>
                  <div>
                    <p className={`font-semibold ${
                      isDarkMode ? "text-[#D6EFCD]" : "text-gray-800"
                    }`}>DY</p>
                    <p className={`font-semibold ${getColorClass(empresa.dy, true)}`}>
                      {formatValor(empresa.dy, true)}
                    </p>
                  </div>
                  <div>
                    <p className={`font-semibold ${
                      isDarkMode ? "text-[#D6EFCD]" : "text-gray-800"
                    }`}>P/S</p>
                    <p className={`font-semibold ${getColorClass(empresa.ps)}`}>
                      {formatValor(empresa.ps)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}