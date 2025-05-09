import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  Bar,
  ComposedChart,
} from 'recharts';
import { format, subMonths, isAfter, parseISO } from 'date-fns';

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
  logoUrl?: string;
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
  const [periodoSelecionado, setPeriodoSelecionado] = useState<'1ano' | '9meses' | '6meses' | '3meses' | 'hoje'>('1ano');

  const token = 'kusK5T3X4wMjG52G3ibyJ1';

  useEffect(() => {
    const fetchEmpresa = async () => {
      try {
        const [resDetalhes, resHistorico] = await Promise.all([
          axios.get(`https://brapi.dev/api/quote/${ticker}?fundamental=true&token=${token}`),
          axios.get(`https://brapi.dev/api/quote/${ticker}/history?range=1y&interval=1d&token=${token}`),
        ]);

        const detalhesArray = resDetalhes.data?.results;
        const historicoArray = resHistorico.data?.results;

        if (!Array.isArray(detalhesArray) || detalhesArray.length === 0) {
          console.warn('Dados de detalhes não encontrados para:', ticker);
          setEmpresa(null);
          return;
        }

        if (!Array.isArray(historicoArray) || historicoArray.length === 0 || !historicoArray[0].historicalData) {
          console.warn('Dados históricos não encontrados para:', ticker);
          setHistorico([]);
        } else {
          const hist = historicoArray[0].historicalData;
          const historicoFormatado = hist.map((item: any) => ({
            date: item.date,
            close: item.close,
          }));
          setHistorico(historicoFormatado);
        }

        const data = detalhesArray[0];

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
          logoUrl: data.logourl,
        });
      } catch (error) {
        console.error('Erro ao buscar dados da empresa:', error);
        setEmpresa(null);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresa();
  }, [ticker]);

  const filtrarPorPeriodo = (periodo: typeof periodoSelecionado) => {
    const hoje = new Date();
    let dataInicio;

    switch (periodo) {
      case '1ano':
        dataInicio = subMonths(hoje, 12);
        break;
      case '9meses':
        dataInicio = subMonths(hoje, 9);
        break;
      case '6meses':
        dataInicio = subMonths(hoje, 6);
        break;
      case '3meses':
        dataInicio = subMonths(hoje, 3);
        break;
      case 'hoje':
        dataInicio = hoje;
        break;
      default:
        dataInicio = subMonths(hoje, 12);
    }

    return historico.filter((item) => isAfter(parseISO(item.date), dataInicio));
  };

  const historicoFiltrado = filtrarPorPeriodo(periodoSelecionado);

  if (carregando) return <p className="text-center mt-10">Carregando dados...</p>;
  if (!empresa) return <p className="text-center mt-10">Empresa não encontrada.</p>;

  const precoColor = empresa.variacao >= 0
    ? 'text-[color:var(--color-positive)]'
    : 'text-[color:var(--color-negative)]';

  const dadosFinanceiros = [
    { ano: '2021', receita: 500, gastos: 380, lucro: 120 },
    { ano: '2022', receita: 600, gastos: 450, lucro: 150 },
    { ano: '2023', receita: 700, gastos: 500, lucro: 200 },
  ];

  return (
    <div className="bg-[color:var(--color-background)] min-h-screen py-10 px-4 text-[color:var(--color-text)]">
      <div className="max-w-6xl mx-auto p-8">
        <button
          onClick={() => navigate(-1)}
          className="mb-6 px-4 py-2 bg-[color:var(--color-button)] text-white rounded-full hover:opacity-90 transition"
        >
          ← Voltar
        </button>

        <div className="flex items-center gap-4 mb-6">
          {empresa.logoUrl && (
            <img src={empresa.logoUrl} alt="Logo da empresa" className="w-14 h-14 object-contain" />
          )}
          <div>
            <h1 className="text-3xl font-bold text-[color:var(--color-title)]">{empresa.nome}</h1>
            <p className="text-sm text-[color:var(--color-secondary-text)]">{empresa.ticker}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-2xl font-bold text-[color:var(--color-line-lucro)]">
              R$ {empresa.preco.toFixed(2).replace('.', ',')}
            </p>
            <p className={`${precoColor} text-sm`}>
              {empresa.variacao.toFixed(2).replace('.', ',')}%
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center text-sm mb-6">
          <div>
            <p className="font-medium text-[color:var(--color-secondary-text)]">P/L</p>
            <p className="text-[color:var(--color-positive)]">{empresa.pl.toFixed(2).replace('.', ',')}</p>
          </div>
          <div>
            <p className="font-medium text-[color:var(--color-secondary-text)]">ROE</p>
            <p className="text-[color:var(--color-positive)]">{empresa.roe.toFixed(2).replace('.', ',')}%</p>
          </div>
          <div>
            <p className="font-medium text-[color:var(--color-secondary-text)]">DY</p>
            <p className="text-[color:var(--color-positive)]">{empresa.dy.toFixed(2).replace('.', ',')}%</p>
          </div>
          <div>
            <p className="font-medium text-[color:var(--color-secondary-text)]">PS</p>
            <p className="text-[color:var(--color-positive)]">{empresa.ps.toFixed(2).replace('.', ',')}</p>
          </div>
        </div>

        {empresa.setor || empresa.segmento || empresa.website ? (
          <div className="text-sm text-[color:var(--color-secondary-text)] space-y-2 mb-8">
            {empresa.setor && <p><strong>Setor:</strong> {empresa.setor}</p>}
            {empresa.segmento && <p><strong>Segmento:</strong> {empresa.segmento}</p>}
            {empresa.website && (
              <p>
                <strong>Site:</strong>{' '}
                <a
                  href={empresa.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline"
                >
                  {empresa.website}
                </a>
              </p>
            )}
          </div>
        ) : null}

        <div className="mt-6">
          <h2 className="text-lg font-bold mb-4 text-[color:var(--color-title)]">Histórico de Preço</h2>

          <div className="flex gap-2 mb-4 flex-wrap">
            {['1ano', '9meses', '6meses', '3meses', 'hoje'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriodoSelecionado(p as typeof periodoSelecionado)}
                className={`px-3 py-1 rounded-full text-sm border ${
                  periodoSelecionado === p
                    ? 'bg-[color:var(--color-line-lucro)] text-white'
                    : 'text-[color:var(--color-title)] border-[color:var(--color-line-lucro)]'
                }`}
              >
                {{
                  '1ano': '1 ano',
                  '9meses': '9 meses',
                  '6meses': '6 meses',
                  '3meses': '3 meses',
                  'hoje': 'Hoje',
                }[p]}
              </button>
            ))}
          </div>

          <div className="flex flex-col md:flex-row gap-6">
            <div className="md:w-1/2 overflow-x-auto">
              <table className="min-w-full text-sm text-left border border-[color:var(--border)] rounded-lg overflow-hidden">
                <thead className="bg-[color:var(--color-card)] text-[color:var(--color-title)]">
                  <tr>
                    <th className="px-4 py-2 border-b border-[color:var(--border)]">Data</th>
                    <th className="px-4 py-2 border-b border-[color:var(--border)]">Fechamento (R$)</th>
                  </tr>
                </thead>
                <tbody>
                  {historicoFiltrado
                    .slice()
                    .reverse()
                    .map((item, index) => (
                      <tr key={index} className="even:bg-[color:var(--color-background)]">
                        <td className="px-4 py-2 border-b border-[color:var(--border)]">
                          {format(parseISO(item.date), 'dd/MM/yyyy')}
                        </td>
                        <td className="px-4 py-2 border-b border-[color:var(--border)]">
                          R$ {item.close.toFixed(2).replace('.', ',')}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            <div className="md:w-1/2 h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historicoFiltrado}>
                  <XAxis dataKey="date" hide />
                  <YAxis domain={['auto', 'auto']} tickFormatter={(v) => `R$ ${v.toFixed(2)}`} />
                  <Tooltip
                    formatter={(value: number) => `R$ ${value.toFixed(2)}`}
                    labelFormatter={() => ''}
                    contentStyle={{
                      backgroundColor: 'var(--color-card)',
                      color: 'var(--color-foreground)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="close"
                    stroke="var(--color-line-lucro)"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="mt-12">
          <h2 className="text-xl font-bold mb-4 text-[color:var(--color-title)]">Resultado Financeiro</h2>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={dadosFinanceiros} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="ano" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="receita" fill="var(--color-bar-chart)" name="Receita (R$ milhões)" />
              <Bar dataKey="gastos" fill="#FF6B6B" name="Gastos (R$ milhões)" />
              <Line type="monotone" dataKey="lucro" stroke="var(--color-line-lucro)" strokeWidth={2} name="Lucro (R$ milhões)" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-12">
          <h2 className="text-xl font-bold mb-4 text-[color:var(--color-title)]">Resumo Executivo – {empresa.nome}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-[color:var(--color-background)] p-4 rounded-[var(--radius-md)]">
              <h3 className="font-semibold mb-2">Conclusão</h3>
              <p>O desempenho recente indica estabilidade nos fundamentos e resiliência frente a desafios econômicos.</p>
            </div>
            <div className="bg-[color:var(--color-background)] p-4 rounded-[var(--radius-md)]">
              <h3 className="font-semibold mb-2">Destaques Positivos</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>Crescimento de receita contínuo</li>
                <li>Margens operacionais saudáveis</li>
                <li>Boa distribuição de dividendos</li>
              </ul>
            </div>
            <div className="bg-[color:var(--color-background)] p-4 rounded-[var(--radius-md)]">
              <h3 className="font-semibold mb-2">Riscos</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>Exposição a oscilações macroeconômicas</li>
                <li>Concorrência crescente no setor</li>
                <li>Riscos regulatórios e cambiais</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
