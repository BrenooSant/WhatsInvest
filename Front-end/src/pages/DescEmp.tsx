import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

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
        console.error("Erro ao buscar dados da empresa:",);
        setEmpresa(null);
      } finally {
        setCarregando(false);
      }
    };

    fetchEmpresa();
  }, [ticker]);

  if (carregando) return <p className="p-6 text-center">Carregando dados...</p>;
  if (!empresa) return <p className="p-6 text-center">Empresa não encontrada.</p>;

  const precoColor = empresa.variacao >= 0 ? "text-green-600" : "text-red-600";
  const Icon = empresa.variacao >= 0 ? ArrowUpRight : ArrowDownRight;

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Botão Voltar */}
      <button
        onClick={() => navigate(-1)}
        className="mb-6 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
      >
        voltar
      </button>

      {/* Cabeçalho da empresa */}
      <div className="bg-white rounded-lg shadow-md flex flex-col md:flex-row justify-between items-center p-6">
        <div className="flex items-center space-x-4">
          {empresa.logoUrl ? (
            <img src={empresa.logoUrl} alt="Logo" className="w-20 h-20 object-contain" />
          ) : (
            <div className="w-20 h-20 bg-gray-200 rounded flex items-center justify-center">Logo</div>
          )}
          <div>
            <h2 className="text-lg font-semibold">{empresa.nome}</h2>
            <p className="text-gray-500">{empresa.ticker}</p>
          </div>
        </div>
        <div className="text-right">
          <p className={`text-2xl font-bold ${precoColor}`}>
            R${empresa.preco.toFixed(2)}
            <span className="ml-1">{empresa.variacao >= 0 ? "↑" : "↓"}</span>
          </p>
          <p className={`text-sm ${precoColor}`}>
            {empresa.variacao.toFixed(2)}% <span className="text-gray-500">hoje</span>
          </p>
        </div>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { nome: "ROE", valor: empresa.roe, unit: "%" },
          { nome: "DY", valor: empresa.dy, unit: "%" },
          { nome: "P/L", valor: empresa.pl, unit: "" },
          { nome: "P/S", valor: empresa.ps, unit: "" },
        ].map(({ nome, valor, unit }) => (
          <div
            key={nome}
            className="bg-white rounded-lg shadow-md text-center p-4"
          >
            <p className="uppercase text-sm text-gray-500">{nome}</p>
            <p className="text-lg font-bold text-green-600">
              {valor.toFixed(2)}
              {unit}
            </p>
          </div>
        ))}
      </div>

      {/* Rentabilidade */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Rentabilidade {empresa.nome}</h3>
        <div className="flex justify-between text-gray-500 text-sm">
          {["1 ano", "9 meses", "6 meses", "3 meses", "1 mês", "Hoje"].map((periodo) => (
            <span key={periodo}>{periodo}</span>
          ))}
        </div>
      </div>

      {/* Resultados Financeiros (Placeholder para gráfico) */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold mb-4">Resultados Financeiros</h3>
        <div className="h-40 bg-gray-200 mt-4"></div>
      </div>

      {/* Resumo Executivo */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Resumo Executivo {empresa.nome}</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow-md p-4">
            <p className="font-semibold mb-1">Conclusão</p>
            <p className="text-gray-600">
              Análise detalhada da empresa baseada nos dados financeiros disponíveis...
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-4">
            <p className="font-semibold mb-1">Pontos Positivos</p>
            <p className="text-gray-600">Crescimento consistente, boa gestão...</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-4">
            <p className="font-semibold mb-1">Pontos Negativos</p>
            <p className="text-gray-600">Volatilidade no mercado, dívidas...</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-4">
            <p className="font-semibold mb-1">Pontos de Atenção</p>
            <p className="text-gray-600">Riscos regulatórios, competição...</p>
          </div>
          <div className="bg-white rounded-lg shadow-md p-4 md:col-span-2 lg:col-span-1">
            <p className="font-semibold mb-1">Previsão para 2026</p>
            <p className="text-gray-600">Projeção de crescimento de X%...</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmpresaDetalhesPage;