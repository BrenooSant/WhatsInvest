import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useTheme } from "../../ThemeContext";

interface BalancoPatrimonialAno {
  ano: number;
  ativo_total: string;
  ativo_circulante: string;
  caixa: string;
  recebiveis: string;
  estoque: string;
  outros_ac: string;
  ativo_nao_circulante: string;
  imobilizado: string;
  intangivel: string;
  outros_anc: string;
  passivo_total: string;
  passivo_circulante: string;
  fornecedores: string;
  emprestimos_cp: string;
  outros_pc: string;
  passivo_nao_circulante: string;
  emprestimos_lp: string;
  outros_pnc: string;
  patrimonio_liquido: string;
}

type Props = {
  cnpj: string;
};

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

const Tabela_BalancoPatrimonial: React.FC<Props> = ({ cnpj }) => {
  const { isDarkMode } = useTheme();
  const [data, setData] = useState<BalancoPatrimonialAno[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    console.log(`[DEBUG] Iniciando requisição para CNPJ: ${cnpj}, URL: ${BACKEND_URL}/estrutura_capital/${cnpj}`);
    try {
      const response = await axios.get(`${BACKEND_URL}/estrutura_capital/${cnpj}`);
      console.log("[DEBUG] Resposta da API:", response.data);

      const rawData = response.data;
      if (!Array.isArray(rawData) || rawData.length === 0) {
        console.log("[DEBUG] Resposta vazia ou não é um array:", rawData);
        setData([]);
        setLoading(false);
        return;
      }

      const formatado: BalancoPatrimonialAno[] = rawData.map((item: any) => {
        const ano = parseInt(item.ano ?? item.Ano);
        const formattedItem = {
          ano,
          ativo_total: item.ativo_total ?? "N/D",
          ativo_circulante: item.ativo_circulante ?? "N/D",
          caixa: item.disponibilidades ?? "N/D", // Mapeado de 'disponibilidades'
          recebiveis: item.recebiveis ?? "N/D",
          estoque: item.estoque ?? "N/D",
          outros_ac: item.outros_ac ?? "N/D",
          ativo_nao_circulante: item.ativo_nao_circulante ?? "N/D",
          imobilizado: item.imobilizado ?? "N/D",
          intangivel: item.intangivel ?? "N/D",
          outros_anc: item.outros_anc ?? "N/D",
          passivo_total: item.passivo_total ?? "N/D",
          passivo_circulante: item.exigivel_curto_prazo ?? "N/D", // Mapeado de 'exigivel_curto_prazo'
          fornecedores: item.fornecedores ?? "N/D",
          emprestimos_cp: item.emprestimos_cp ?? "N/D",
          outros_pc: item.outros_pc ?? "N/D",
          passivo_nao_circulante: item.passivo_nao_circulante ?? "N/D",
          emprestimos_lp: item.divida_bruta ?? "N/D", // Mapeado de 'divida_bruta' (assumindo que inclui longo prazo)
          outros_pnc: item.outros_pnc ?? "N/D",
          patrimonio_liquido: item.patrimonio_liquido ?? "N/D",
        };
        console.log(`[DEBUG] Item formatado para ano ${ano}:`, formattedItem);
        return formattedItem;
      });

      console.log("[DEBUG] Dados formatados:", formatado);
      setData(formatado);
    } catch (err: any) {
      const errorMsg = `Erro ao carregar dados do balanço patrimonial: ${err.message}`;
      console.error("[ERROR] Erro na requisição:", err.response?.data || err);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [cnpj]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const colunas = [
    { nome: "Ativo Total", chave: "ativo_total" },
    { nome: "Ativo Circulante", chave: "ativo_circulante" },
    { nome: "Caixa", chave: "caixa" },
    { nome: "Recebíveis", chave: "recebiveis" },
    { nome: "Estoque", chave: "estoque" },
    { nome: "Outros AC", chave: "outros_ac" },
    { nome: "Ativo Não Circulante", chave: "ativo_nao_circulante" },
    { nome: "Imobilizado", chave: "imobilizado" },
    { nome: "Intangível", chave: "intangivel" },
    { nome: "Outros ANC", chave: "outros_anc" },
    { nome: "Passivo Total", chave: "passivo_total" },
    { nome: "Passivo Circulante", chave: "passivo_circulante" },
    { nome: "Fornecedores", chave: "fornecedores" },
    { nome: "Empréstimos CP", chave: "emprestimos_cp" },
    { nome: "Outros PC", chave: "outros_pc" },
    { nome: "Passivo Não Circulante", chave: "passivo_nao_circulante" },
    { nome: "Empréstimos LP", chave: "emprestimos_lp" },
    { nome: "Outros PNC", chave: "outros_pnc" },
    { nome: "Patrimônio Líquido", chave: "patrimonio_liquido" },
  ];

  const anos = data.map((item) => item.ano).sort();
  console.log("[DEBUG] Anos disponíveis:", anos);
  console.log("[DEBUG] Dados para renderização:", data);

  if (loading) return <p className={`text-sm ${isDarkMode ? "text-gray-300" : "text-gray-500"}`}>Carregando...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div
      className={`rounded-lg shadow-md p-6 w-full max-w-6xl ${
        isDarkMode ? "bg-[#27413c7f] border border-gray-300 text-white" : "bg-white border-gray-300 text-black"
      }`}
    >
      <h3 className={`text-lg font-semibold mb-6 ${isDarkMode ? "text-white" : "text-black"}`}>
        Balanço Patrimonial
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-center text-sm">
          <thead className={`${isDarkMode ? "" : "bg-gray-100"}`}>
            <tr>
              <th
                className={`p-4 border-b ${isDarkMode ? "border-gray-500 text-white" : "border-gray-300 text-black"}`}
              >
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
                <td
                  className={`p-4 border font-semibold ${
                    isDarkMode ? "border-[#525252] text-white" : "border-gray-300 text-black"
                  }`}
                >
                  {coluna.nome}
                </td>
                {anos.map((ano) => {
                  const item = data.find((d) => d.ano === ano);
                  const valor = item ? (item as any)[coluna.chave] : "N/D";
                  console.log(`[DEBUG] Renderizando ${coluna.chave} para ano ${ano}: ${valor}`);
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

export default Tabela_BalancoPatrimonial;