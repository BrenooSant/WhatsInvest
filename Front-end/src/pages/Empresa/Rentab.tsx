import React, { useState, useEffect } from 'react';
import axios from 'axios';


interface Empresa {
  ticker: string;
  nome: string;
}

interface Rentabilidades {
  [key: string]: string | null; // Permite indexação por string
}

const Rentabilidade = ({ empresa, isDarkMode }: { empresa: Empresa; isDarkMode: boolean }) => {
  const [rentabilidades, setRentabilidades] = useState<Rentabilidades>({
    '1 ano': null,
    '9 meses': null,
    '6 meses': null,
    '3 meses': null,
    '1 mês': null,
  });
  const [roe, setRoe] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const BRAPI_TOKEN = import.meta.env.VITE_BRAPI_TOKEN;

  useEffect(() => {
    const fetchRentabilidade = async () => {
      try {
        const response = await axios.get(
          `https://brapi.dev/api/quote/${empresa.ticker}?range=1y&interval=1mo&fundamental=true&token=${BRAPI_TOKEN}`
        );

        const data = response.data.results[0];
        const historicalData: { date: number; close: number }[] = data?.historicalDataPrice || [];
        const fundamentals = data?.fundamentals;

        // ROE atual
        if (fundamentals?.roe) {
          const roeValue = parseFloat(fundamentals.roe).toFixed(2);
          setRoe(roeValue);
        }

        const today = new Date();
        const periods: { [key: string]: number } = {
          '1 ano': 12,
          '9 meses': 9,
          '6 meses': 6,
          '3 meses': 3,
          '1 mês': 1,
        };

        const rentabilidadeData: Rentabilidades = {};

        Object.keys(periods).forEach((periodo) => {
          const months = periods[periodo];
          const pastDate = new Date(today);
          pastDate.setMonth(today.getMonth() - months);

          const closestData = historicalData.reduce(
            (prev: { date: number; close: number } | null, curr: { date: number; close: number }) => {
              const currDate = new Date(curr.date * 1000);
              const prevDate = prev ? new Date(prev.date * 1000) : null;
              return !prevDate || Math.abs(currDate.getTime() - pastDate.getTime()) < Math.abs(prevDate.getTime() - pastDate.getTime())
                ? curr
                : prev;
            },
            null
          );

          if (closestData && historicalData.length > 0) {
            const currentPrice = historicalData[historicalData.length - 1].close;
            const pastPrice = closestData.close;
            const rentabilidade = ((currentPrice - pastPrice) / pastPrice * 100).toFixed(2);
            rentabilidadeData[periodo] = rentabilidade;
          } else {
            rentabilidadeData[periodo] = 'N/D';
          }
        });

        setRentabilidades(rentabilidadeData);
        setLoading(false);
      } catch (err) {
        setError('Erro ao buscar dados de rentabilidade');
        setLoading(false);
      }
    };

    fetchRentabilidade();
  }, [empresa.ticker]);

  // Lista de períodos para o carrossel
  const periodos = ['1 ano', '9 meses', '6 meses', '3 meses', '1 mês'];

  return (
    <div
      className={`rounded-lg shadow-md p-4 sm:p-6 md:p-8 w-full max-w-6xl mx-auto ${
        isDarkMode ? 'bg-[#27413c7f] border border-gray-300 text-white' : 'bg-white text-black'
      }`}
    >
      <h3
        className={`text-base sm:text-lg md:text-xl font-semibold mb-4 sm:mb-6 md:mb-8 ${
          isDarkMode ? 'text-white' : 'text-black'
        }`}
      >
        Rentabilidade {empresa.nome}
      </h3>

      {loading && <p className="text-center">Carregando...</p>}
      {error && <p className="text-red-500 text-center">{error}</p>}

      {!loading && !error && (
        <div className="overflow-x-hidden group" role="region" aria-label="Carrossel de rentabilidades">
          <div className="flex animate-carousel group-hover:paused" role="list">
            {/* Renderiza os itens duas vezes para o efeito contínuo */}
            {[...periodos, ...periodos].map((periodo, index) => (
              <div
                key={`${periodo}-${index}`}
                className="flex-none w-[100px] sm:w-[120px] md:w-[150px] text-center mx-2 sm:mx-3 md:mx-4"
                role="listitem"
              >
                <span className="text-xs sm:text-sm md:text-base">{periodo}</span>
                <p
                  className={`mt-1 sm:mt-2 text-sm sm:text-base md:text-lg ${
                    rentabilidades[periodo] && Number(rentabilidades[periodo]) >= 0
                      ? 'text-green-500'
                      : 'text-red-500'
                  }`}
                >
                  {rentabilidades[periodo] && rentabilidades[periodo] !== 'N/D'
                    ? `${rentabilidades[periodo]}%`
                    : 'N/D'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Rentabilidade;
