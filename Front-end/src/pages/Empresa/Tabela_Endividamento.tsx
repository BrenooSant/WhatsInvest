import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useTheme } from "../../ThemeContext";

interface EndividamentoAno {
  ano: number;
  patrimonio_liquido: string;
  disponibilidades: string;
  divida_bruta: string;
  divida_liquida: string;
  div_bruta_pl: string;
  div_liq_ebitda: string;
  exigivel_financeiro: string;
  exigivel_curto_prazo: string;
}

type Props = {
  cnpj: string;
};

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

const Tabela_Endividamento: React.FC<Props> = ({ cnpj }) => {
  const { isDarkMode } = useTheme();
  const [data, setData] = useState<EndividamentoAno[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/estrutura_capital/${cnpj}`);
      const rawData = response.data;

      const anosDesejados = [2021, 2022, 2023, 2024];
      const formatado: EndividamentoAno[] = [];

      anosDesejados.forEach((ano) => {
        const item = rawData.find((d: any) => d.ano === ano);
        if (item) {
          // Remove "R$", pontos e espaços para converter em número corretamente
          const parseCurrency = (value: string) =>
            parseFloat(value.replace(/[^\d,-]+/g, "").replace(",", ".") || "0");

          const pl = parseCurrency(item.patrimonio_liquido);
          const caixa = parseCurrency(item.disponibilidades);
          const dividaBruta = parseCurrency(item.divida_bruta);
          const ebitda = 1; // EBITDA não está neste endpoint, pode ajustar se tiver outro endpoint
          const ef = item.exigivel_financeiro;
          const ecp = item.exigivel_curto_prazo;

          const dividaLiquida = dividaBruta - caixa;

          formatado.push({
            ano,
            patrimonio_liquido: item.patrimonio_liquido,
            disponibilidades: item.disponibilidades,
            divida_bruta: item.divida_bruta,
            divida_liquida: `R$ ${dividaLiquida.toLocaleString("pt-BR")}`,
            div_bruta_pl: pl ? (dividaBruta / pl).toFixed(2) : "N/D",
            div_liq_ebitda: "N/D", // Sem dado de EBITDA aqui
            exigivel_financeiro: ef,
            exigivel_curto_prazo: ecp,
          });
        }
      });

      setData(formatado);
    } catch (err) {
      setError("Erro ao carregar dados de endividamento");
      console.error("Erro:", err);
    } finally {
      setLoading(false);
    }
  }, [cnpj]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const colunas = [
    { nome: "Patrimônio Líquido", chave: "patrimonio_liquido" },
    { nome: "Disponibilidades", chave: "disponibilidades" },
    { nome: "Dívida Bruta", chave: "divida_bruta" },
    { nome: "Dívida Líquida", chave: "divida_liquida" },
    { nome: "Dívida Bruta / PL", chave: "div_bruta_pl" },
    { nome: "Dívida Líquida / EBITDA", chave: "div_liq_ebitda" },
    { nome: "EF (Exigível Financeiro)", chave: "exigivel_financeiro" },
    { nome: "ECP (Curto Prazo)", chave: "exigivel_curto_prazo" },
  ];

  const anos = data.map((item) => item.ano).sort();

  if (loading) return <p className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-500"}`}>Carregando...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div
      className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${
        isDarkMode ? "bg-[#27413c7f] border border-gray-300 text-white" : "bg-white border-gray-300 text-black"
      }`}
    >
      <h3 className={`text-lg font-semibold mb-6 ${isDarkMode ? "text-white" : "text-black"}`}>
        Estrutura de Capital e Endividamento
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-center text-sm">
          <thead className={`${isDarkMode ? "" : "bg-gray-100"}`}>
            <tr>
              <th className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>
                Indicador
              </th>
              {anos.map((ano) => (
                <th
                  key={ano}
                  className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}
                >
                  {ano}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {colunas.map((coluna, index) => (
              <tr key={coluna.chave} className={`${index % 2 === 0 ? "" : isDarkMode ? "" : "bg-gray-50"}`}>
                <td className={`p-4 border font-semibold ${isDarkMode ? "border-[#525252] text-white" : "border-gray-300 text-black"}`}>
                  {coluna.nome}
                </td>
                {anos.map((ano) => {
                  const item = data.find((d) => d.ano === ano);
                  const valor = item ? (item as any)[coluna.chave] : "N/D";
                  return (
                    <td
                      key={`${coluna.chave}-${ano}`}
                      className={`p-4 border ${isDarkMode ? "border-[#525252] text-white" : "border-gray-300 text-black"}`}
                    >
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

export default Tabela_Endividamento;
