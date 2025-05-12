import axios from 'axios';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  pl: number;
  roe: number;
  dy: number;
  ps: number;
  variacao: number;
}

export default function EmpresaLista() {
  const [empresas, setEmpresas] = useState<EmpresaData[]>([]);
  const [empresasFiltradas, setEmpresasFiltradas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const navigate = useNavigate();

  const token = 'nRWJbH5Bp5SGETJjtpSrNi';

  useEffect(() => {
    const fetchEmpresas = async () => {
      try {
        const listaResponse = await axios.get(`https://brapi.dev/api/quote/list?limit=500&token=${token}`);
        const tickers = listaResponse.data.stocks.map((stock: any) => stock.stock);

        const grupos = [];
        for (let i = 0; i < tickers.length; i += 10) {
          grupos.push(tickers.slice(i, i + 10));
        }

        const todasEmpresas: EmpresaData[] = [];

        for (const grupo of grupos) {
          const tickersString = grupo.join(',');
          try {
            const res = await axios.get(`https://brapi.dev/api/quote/${tickersString}?fundamental=true&token=${token}`);
            const dados = res.data.results;

            dados.forEach((data: any) => {
              todasEmpresas.push({
                nome: data.longName || data.shortName || data.symbol,
                ticker: data.symbol,
                preco: data.regularMarketPrice || 0,
                pl: data.priceEarnings ?? 0,
                roe: data.financialData?.returnOnEquity ?? 0,
                dy: data.summaryDetail?.dividendYield ?? 0,
                ps:
                  data.financialData?.totalRevenue && data.marketCap
                    ? data.marketCap / data.financialData.totalRevenue
                    : 0,
                variacao: data.regularMarketChangePercent || 0,
              });
            });
          } catch (err) {
            for (const ticker of grupo) {
              try {
                const res = await axios.get(`https://brapi.dev/api/quote/${ticker}?fundamental=true&token=${token}`);
                const data = res.data.results[0];

                todasEmpresas.push({
                  nome: data.longName || data.shortName || data.symbol,
                  ticker: data.symbol,
                  preco: data.regularMarketPrice || 0,
                  pl: data.priceEarnings ?? 0,
                  roe: data.financialData?.returnOnEquity ?? 0,
                  dy: data.summaryDetail?.dividendYield ?? 0,
                  ps:
                    data.financialData?.totalRevenue && data.marketCap
                      ? data.marketCap / data.financialData.totalRevenue
                      : 0,
                  variacao: data.regularMarketChangePercent || 0,
                });
              } catch (e) {
                console.warn(`Ticker inválido: ${ticker}`);
              }
            }
          }
        }

        setEmpresas(todasEmpresas);
        setEmpresasFiltradas(todasEmpresas);
      } catch (error) {
        console.error('Erro ao buscar dados:', error);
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

  if (carregando) return <p className="text-center mt-8">Carregando dados...</p>;

  return (
    <div className="bg-[#f5f5f5] min-h-screen pt-0">
      <div className="container mx-auto px-4 sm:px-8 lg:px-20">
        <div className="flex items-center justify-center mb-9">
          <input
            type="text"
            placeholder="Procurar Empresa"
            value={busca}
            onChange={handleInputChange}
            className="w-full max-w-5xl px-4 py-2 border rounded-full focus:outline-none"
          />
          <button
            onClick={() => handleBusca(busca)}
            className="ml-3 px-6 py-2 bg-green-500 text-white rounded-full hover:bg-green-600 transition"
          >
            BUSCAR
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-0 gap-y-6 justify-center place-items-center">
          {empresasFiltradas.map((empresa) => {
            const precoColor = empresa.variacao >= 0 ? 'text-green-700' : 'text-red-500';

            return (
              <div
                key={empresa.ticker}
                onClick={() => navigate(`/empresa/${empresa.ticker}`)}
                className="cursor-pointer border border-gray-400 rounded-2xl p-6 bg-white shadow-sm w-full max-w-[500px] h-[200px] hover:shadow-md transition"
              >
                <div className="flex justify-between items-start mb-2 ml-2">
                  <div>
                    <h2 className="text-xl font-medium text-black leading-tight">{empresa.nome}</h2>
                    <p className="text-sm text-gray-500 mt-0.5">{empresa.ticker}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xl font-semibold">
                    <span className={`${precoColor}`}>
                      {empresa.preco.toFixed(2).replace('.', ',')}
                    </span>
                    <ChevronDown size={20} className="text-red-500" />
                  </div>
                </div>

                <hr className="my-4 border-gray-200" />

                <div className="grid grid-cols-4 gap-y-2 text-center text-sm">
                  <div>
                    <p className="font-semibold text-gray-800">P/L</p>
                    <p className="text-green-700">{empresa.pl.toFixed(2).replace('.', ',')}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">ROE</p>
                    <p className="text-green-700">{(empresa.roe * 100).toFixed(2).replace('.', ',')}%</p>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">DY</p>
                    <p className="text-green-700">{(empresa.dy * 100).toFixed(2).replace('.', ',')}%</p>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">PS</p>
                    <p className="text-green-700">{empresa.ps.toFixed(2).replace('.', ',')}</p>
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
