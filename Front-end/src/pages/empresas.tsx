import axios from 'axios';
import { useEffect, useState } from 'react';

interface EmpresaData {
  nome: string;
  ticker: string;
  preco: number;
  pl: number;
  roe: number;
  dy: number;
  ps: number;
}

export default function EmpresaCard() {
  const [empresa, setEmpresa] = useState<EmpresaData | null>(null);

  useEffect(() => {
    axios
    .get('https://brapi.dev/api/quote/PETR4?fundamental=true&token=kusK5T3X4wMjG52G3ibyJ1')
      .then((response) => {
        const data = response.data.results[0];

        setEmpresa({
          nome: data.longName,
          ticker: data.symbol,
          preco: data.regularMarketPrice,
          pl: data.priceEarnings || 0,
          roe: 0, // ROE não disponível na resposta atual
          dy: 0,  // DY não disponível
          ps: 0,  // PS não disponível
        });
      })
      .catch((error) => {
        console.error('Erro ao buscar dados da empresa:', error);
      });
  }, []);

  if (!empresa) return <p>Carregando...</p>;

  return (
    <div className="border rounded-xl p-6 w-full max-w-md shadow">
      <h2 className="text-2xl font-semibold">{empresa.nome}</h2>
      <p className="text-gray-500">{empresa.ticker}</p>
      <div className="text-3xl font-bold mt-2">{empresa.preco?.toFixed(2)}</div>
      <div className="grid grid-cols-4 mt-4 text-center text-sm">
        <div>
          <p className="font-semibold">P/L</p>
          <p className="text-green-700">{empresa.pl?.toFixed(2)}</p>
        </div>
        <div>
          <p className="font-semibold">ROE</p>
          <p className="text-green-700">{empresa.roe?.toFixed(2)}</p>
        </div>
        <div>
          <p className="font-semibold">DY</p>
          <p className="text-green-700">{empresa.dy?.toFixed(2)}</p>
        </div>
        <div>
          <p className="font-semibold">PS</p>
          <p className="text-green-700">{empresa.ps?.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
}
