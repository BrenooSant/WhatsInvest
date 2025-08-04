import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useTheme } from "../../ThemeContext";

interface FluxoCaixaAno {
  ano: number;
  fco: string;
  fci: string;
  fcf: string;
  fct: string;
  fcl: string;
  fci_ll: string;
  capex: string;
  capex_ll: string;
  capex_fco: string;
}

type Props = {
  cnpj: string;
};

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

const Tabela_FluxoCaixa: React.FC<Props> = ({ cnpj }) => {
  const { isDarkMode } = useTheme();
  const [data, setData] = useState<FluxoCaixaAno[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    console.log(`[DEBUG] Iniciando requisições para CNPJ: ${cnpj}`);

    try {
      const [fluxoResponse, capexResponse] = await Promise.all([
        axios.get(`${BACKEND_URL}/fluxo_caixa/${cnpj}`),
        axios.get(`${BACKEND_URL}/capex/${cnpj}`),
      ]);

      const anosDesejados = [2021, 2022, 2023, 2024];

      const fluxoData = fluxoResponse.data;
      const capexData = capexResponse.data;

      const formatado: FluxoCaixaAno[] = anosDesejados
        .map((ano) => {
          const fluxo = fluxoData.find((d: any) => d.ano === ano) || {};
          const capex = capexData.find((d: any) => d.ano === ano) || {};

          return {
            ano,
            fco: fluxo.fco || "N/D",
            fci: fluxo.fci || "N/D",
            fcf: fluxo.fcf || "N/D",
            fct: fluxo.fct || "N/D",
            fcl: fluxo.fcl || "N/D",
            fci_ll: fluxo.fci_ll || "N/D",
            capex: capex.capex || fluxo.capex || "N/D",
            capex_ll: fluxo.capex_ll || "N/D",
            capex_fco: fluxo.capex_fco || "N/D",
          };
        })
        .filter((item): item is FluxoCaixaAno => !!item);

      setData(formatado);
    } catch (err: any) {
      const errorMessage =
        err.response?.status === 404
          ? "CNPJ não encontrado na base de dados"
          : "Erro ao carregar dados do fluxo de caixa";
      setError(errorMessage);
      console.error("Erro:", err);
    } finally {
      setLoading(false);
    }
  }, [cnpj]);

  useEffect(() => {
    if (cnpj) {
      setLoading(true);
      fetchData();
    }
  }, [cnpj, fetchData]);

  const colunas = [
    { nome: "FCO", chave: "fco" },
    { nome: "FCI", chave: "fci" },
    { nome: "FCF", chave: "fcf" },
    { nome: "FCT", chave: "fct" },
    { nome: "FCL", chave: "fcl" },
    { nome: "FCI / LL", chave: "fci_ll" },
    { nome: "CAPEX", chave: "capex" },
    { nome: "CAPEX / LL", chave: "capex_ll" },
    { nome: "CAPEX / FCO", chave: "capex_fco" },
  ];

  const anos = data.map((item) => item.ano).sort();

  if (loading)
    return (
      <p className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-500"}`}>
        Carregando...
      </p>
    );
  if (error) return <p className="text-red-600">{error}</p>;
  if (data.length === 0)
    return (
      <p className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-500"}`}>
        Nenhum dado disponível para o CNPJ fornecido.
      </p>
    );

  return (
    <div
      className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${
        isDarkMode
          ? "bg-[#27413c7f] border border-gray-300 text-white"
          : "bg-white border-gray-300 text-black"
      }`}
    >
      <h3 className={`text-lg font-semibold mb-6 ${isDarkMode ? "text-white" : "text-black"}`}>
        Fluxo de Caixa
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-center text-sm">
          <thead className={`${isDarkMode ? "" : "bg-gray-100"}`}>
            <tr>
              <th className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>Indicador</th>
              {anos.map((ano) => (
                <th key={ano} className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}>{ano}</th>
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
                  const valor = item ? item[coluna.chave as keyof FluxoCaixaAno] : "N/D";
                  return (
                    <td key={`${coluna.chave}-${ano}`} className={`p-4 border ${isDarkMode ? "border-[#525252] text-white" : "border-gray-300 text-black"}`}>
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

export default Tabela_FluxoCaixa;
