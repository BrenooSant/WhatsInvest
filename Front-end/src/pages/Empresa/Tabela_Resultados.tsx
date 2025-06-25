import React, { useEffect, useState } from "react";
import axios from "axios";
import { useTheme } from "../../ThemeContext";

interface DREDetalhado {
  ano: number;
  receita_liquida: string;
  custos: string;
  resultado_bruto: string;
  margem_bruta: string;
  despesas_operacionais: string;
  resultado_operacional: string;
  margem_operacional: string;
  resultado_financeiro: string;
  ir_csll: string;
  operacoes_descontinuadas: string;
  lucro_liquido: string;
  margem_liquida: string;
}

type Props = {
  cnpj: string;
};

const Tabela_Resultados: React.FC<Props> = ({ cnpj }) => {
  const { isDarkMode } = useTheme();
  const [data, setData] = useState<DREDetalhado[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      console.log(`Buscando DRE detalhado para CNPJ: ${cnpj}`);
      try {
        const res = await axios.get<DREDetalhado[]>(
          `http://localhost:8000/dre_detalhado/${cnpj}`
        );
        setData(res.data);
      } catch (err: any) {
        setErro("Erro ao carregar dados");
        console.error("Erro na requisição DRE:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [cnpj]);

  if (loading) return <p className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-500"}`}>Carregando...</p>;
  if (erro) return <p className="text-red-600">{erro}</p>;

  // Lista de métricas para as linhas
  const metricas = [
    { nome: "Receita Líquida", chave: "receita_liquida" },
    { nome: "Custos", chave: "custos" },
    { nome: "Resultado Bruto", chave: "resultado_bruto" },
    { nome: "Margem Bruta", chave: "margem_bruta" },
    { nome: "Despesas Operacionais", chave: "despesas_operacionais" },
    { nome: "Resultado Operacional", chave: "resultado_operacional" },
    { nome: "Margem Operacional", chave: "margem_operacional" },
    { nome: "Resultado Financeiro", chave: "resultado_financeiro" },
    { nome: "IR e CSLL", chave: "ir_csll" },
    { nome: "Op. Descontinuadas", chave: "operacoes_descontinuadas" },
    { nome: "Lucro Líquido", chave: "lucro_liquido" },
    { nome: "Margem Líquida", chave: "margem_liquida" },
  ];

  // Lista de anos únicos
  const anos = data.map(item => item.ano).sort();

  return (
    <div className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${isDarkMode ? "bg-[#27413c7f] border border-gray-300 text-white" : "bg-white border-gray-300 text-black"}`}>
      <h3 className={`text-lg font-semibold mb-6 ${isDarkMode ? "text-[#fff]" : "text-black"}`}>Resultados Financeiros Detalhados</h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-center text-sm">
          <thead className={`${isDarkMode ? "bg-[none]" : "bg-gray-100"}`}>
            <tr>
              <th className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>Métrica</th>
              {anos.map(ano => (
                <th key={ano} className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>{ano}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {metricas.map((metrica, index) => (
              <tr key={metrica.chave} className={`min-h-12 ${index % 2 === 0 ? (isDarkMode ? "bg-[none]" : "bg-white") : (isDarkMode ? "bg-[none]" : "bg-gray-50")}`}>
                <td className={`p-4 border font-semibold ${isDarkMode ? "border-[#525252] text-[#fff]" : "border-gray-300 text-black"}`}>{metrica.nome}</td>
                {anos.map(ano => {
                  const item = data.find(d => d.ano === ano);
                  const valor = item ? (item as any)[metrica.chave] : "N/A";
                  return (
                    <td key={`${metrica.chave}-${ano}`} className={`p-4 border ${isDarkMode ? "border-[#525252] text-[#fff]" : "border-gray-300 text-black"}`}>
                      {valor}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Tabela_Resultados;