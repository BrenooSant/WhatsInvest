import axios from 'axios';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './carousel.css';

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

export default function Cardhome() {
  const [empresas, setEmpresas] = useState<EmpresaData[]>([]);
  const [carregando, setCarregando] = useState(true);
  const navigate = useNavigate(); // 👈 Hook para navegação

  useEffect(() => {
    const fetchEmpresas = async () => {
      try {
        const res = await axios.get('http://localhost:8000/api/empresas/recentes');
        setEmpresas(res.data);
      } catch (error) {
        console.error('Erro ao buscar empresas recentes:', error);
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
        <h2 className="text-2xl font-semibold text-gray-800 mb-8 text-center md:text-left md:pl-35">
        Empresas recentes
        </h2>


        <div className="overflow-hidden group max-w-[1200px] mx-auto">
          <div className="flex gap-6 animate-carousel group-hover:paused">
            {empresas.map((empresa, i) => (
              <div
                key={i}
                className="flex-none w-[250px] h-[310px] flex flex-col justify-between bg-white border border-gray-300 rounded-lg p-8 text-center shadow-md"
              >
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
                      <p className="text-green-500 font-semibold">{empresa.ps.toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                {/* Redirecionamento para página da empresa */}
                <button
                  onClick={() => navigate(`/empresa/${empresa.ticker}`)}
                  className="mt-6 text-sm px-3 py-1 bg-green-500 text-white rounded-md hover:bg-green-600"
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
}
