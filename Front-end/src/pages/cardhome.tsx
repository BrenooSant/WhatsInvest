import axios from 'axios';
import { useEffect, useState } from 'react';
import './carousel.css';

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  pl: number;
  roe: number;
  dy: number;
  ps: number;
}

export default function Cardhome() {
  const [empresas, setEmpresas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);

  const token = 'kusK5T3X4wMjG52G3ibyJ1';

  useEffect(() => {
    const fetchEmpresas = async () => {
      try {
        const listaResponse = await axios.get(`https://brapi.dev/api/quote/list?limit=8&token=${token}`);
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
                pl: data.priceEarnings || 0,
                roe: data.returnOnEquity || 0,
                dy: data.dividendYield || 0,
                ps: data.priceToSales || 0,
              });
            });
          } catch (err) {
            console.warn(`Grupo falhou: ${tickersString}. Tentando individualmente.`);

            for (const ticker of grupo) {
              try {
                const res = await axios.get(`https://brapi.dev/api/quote/${ticker}?fundamental=true&token=${token}`);
                const data = res.data.results[0];

                todasEmpresas.push({
                  nome: data.longName || data.shortName || data.symbol,
                  ticker: data.symbol,
                  preco: data.regularMarketPrice || 0,
                  pl: data.priceEarnings || 0,
                  roe: data.returnOnEquity || 0,
                  dy: data.dividendYield || 0,
                  ps: data.priceToSales || 0,
                });
              } catch (e) {
                console.warn(`Ticker inválido ou indisponível: ${ticker}`);
              }
            }
          }
        }

        setEmpresas(todasEmpresas);
      } catch (error) {
        console.error('Erro geral ao buscar dados:', error);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresas();
  }, []);

  if (carregando) return <p>Carregando dados...</p>;

  return (
    <section className="w-full bg-[#f5f5f5] py-0">
      <div className="max-w-8xl mx-auto px-2">
        <h2 className="text-2xl font-semibold text-gray-800 mb-8 text-left ml-30">
          Empresas recentes
        </h2>

        <div className="overflow-hidden group max-w-[1200px] mx-auto">
          <div className="flex gap-6 animate-carousel group-hover:paused">
            {empresas.map((empresa, i) => (
              <div
                key={i}
                className="flex-none w-[250px] h-[310px] flex flex-col justify-between bg-white border border-gray-300 rounded-lg p-8 text-center shadow-md"
              >
                {/* Bloco de conteúdo */}
                <div className="flex-grow">
                  <h3 className="text-lg font-semibold text-gray-800 leading-snug truncate">{empresa.nome}</h3>
                  <p className="text-gray-600 mb-4">{empresa.ticker}</p>

                  <div className="grid grid-cols-2 text-sm gap-y-4">
                    <div>
                      <p className="text-gray-800">P/L</p>
                      <p className="text-green-500 font-semibold">{empresa.pl.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-gray-800">ROE</p>
                      <p className="text-green-500 font-semibold">{empresa.roe.toFixed(2)}%</p>
                    </div>
                    <div>
                      <p className="text-gray-800">DY</p>
                      <p className="text-green-500 font-semibold">{empresa.dy.toFixed(2)}%</p>
                    </div>
                    <div>
                      <p className="text-gray-800">PS</p>
                      <p className="text-green-500 font-semibold">{empresa.ps.toFixed(2)}%</p>
                    </div>
                  </div>
                </div>

                {/* Botão fixo no final */}
                <button className="mt-6 text-sm px-3 py-1 bg-green-500 text-white rounded-md hover:bg-green-600">
                  Ver detalhes
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
