import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface EmpresaDetalheData {
  nome: string;
  ticker: string;
  preco: number;
  pl: number;
  roe: number;
  dy: number;
  ps: number;
  variacao: number;
  setor?: string;
  segmento?: string;
  website?: string;
}

interface HistoricoData {
  date: string;
  close: number;
}

export default function EmpresaDetalhe() {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();

  const [empresa, setEmpresa] = useState<EmpresaDetalheData | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [historico, setHistorico] = useState<HistoricoData[]>([]);

  const token = 'kusK5T3X4wMjG52G3ibyJ1';

  useEffect(() => {
    const fetchEmpresa = async () => {
      try {
        const [resDetalhes, resHistorico] = await Promise.all([
          axios.get(`https://brapi.dev/api/quote/${ticker}?fundamental=true&token=${token}`),
          axios.get(`https://brapi.dev/api/quote/${ticker}/history?range=1mo&interval=1d&token=${token}`)
        ]);

        const data = resDetalhes.data.results[0];
        const hist = resHistorico.data.results[0].historicalData;

        setEmpresa({
          nome: data.longName || data.shortName || data.symbol,
          ticker: data.symbol,
          preco: data.regularMarketPrice || 0,
          pl: data.priceEarnings || 0,
          roe: data.returnOnEquity || 0,
          dy: data.dividendYield || 0,
          ps: data.priceToSales || 0,
          variacao: data.regularMarketChangePercent || 0,
          setor: data.sector,
          segmento: data.industry,
          website: data.website,
        });

        const historicoFormatado = hist.map((item: any) => ({
          date: item.date,
          close: item.close
        }));

        setHistorico(historicoFormatado);
      } catch (error) {
        console.error('Erro ao buscar dados da empresa:', error);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresa();
  }, [ticker]);

  if (carregando) return <p className="text-center mt-10">Carregando dados...</p>;
  if (!empresa) return <p className="text-center mt-10">Empresa não encontrada.</p>;

  const precoColor = empresa.variacao >= 0 ? 'text-green-700' : 'text-red-500';

  return (
    <div className="bg-[#f5f5f5] min-h-screen py-10 px-4">
      <div className="max-w-4xl mx-auto bg-white border border-gray-300 rounded-2xl shadow-lg p-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-6 px-4 py-2 bg-gray-200 text-gray-800 rounded-full hover:bg-gray-300 transition"
        >
          ← Voltar
        </button>

        <h1 className="text-3xl font-bold text-gray-900 mb-1">{empresa.nome}</h1>
        <p className="text-sm text-gray-500 mb-4">{empresa.ticker}</p>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
          <p className="text-xl font-semibold">
            Preço atual: <span className={precoColor}>{empresa.preco.toFixed(2).replace('.', ',')}</span>
          </p>
          <p className={`text-sm ${precoColor}`}>
            Variação: {empresa.variacao.toFixed(2).replace('.', ',')}%
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center text-sm mb-6">
          <div>
            <p className="font-medium text-gray-700">P/L</p>
            <p className="text-green-700">{empresa.pl.toFixed(2).replace('.', ',')}</p>
          </div>
          <div>
            <p className="font-medium text-gray-700">ROE</p>
            <p className="text-green-700">{empresa.roe.toFixed(2).replace('.', ',')}%</p>
          </div>
          <div>
            <p className="font-medium text-gray-700">DY</p>
            <p className="text-green-700">{empresa.dy.toFixed(2).replace('.', ',')}%</p>
          </div>
          <div>
            <p className="font-medium text-gray-700">PS</p>
            <p className="text-green-700">{empresa.ps.toFixed(2).replace('.', ',')}</p>
          </div>
        </div>

        {empresa.setor || empresa.segmento || empresa.website ? (
          <div className="text-sm text-gray-600 space-y-2 mb-8">
            {empresa.setor && <p><strong>Setor:</strong> {empresa.setor}</p>}
            {empresa.segmento && <p><strong>Segmento:</strong> {empresa.segmento}</p>}
            {empresa.website && (
              <p>
                <strong>Site:</strong>{' '}
                <a href={empresa.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
                  {empresa.website}
                </a>
              </p>
            )}
          </div>
        ) : null}

        <div className="mt-6">
          <h2 className="text-lg font-bold mb-2">Histórico de Preço (30 dias)</h2>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={historico}>
              <XAxis dataKey="date" hide />
              <YAxis domain={['auto', 'auto']} tickFormatter={(v) => `R$ ${v.toFixed(2)}`} />
              <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2)}`} labelFormatter={() => ''} />
              <Line type="monotone" dataKey="close" stroke="#10b981" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
