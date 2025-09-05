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
  ativo_nao_circulante: string;
  imobilizado: string;
  intangivel: string;
  passivo_total: string;
  passivo_circulante: string;
  fornecedores: string;
  emprestimos_cp: string;
  passivo_nao_circulante: string;
  emprestimos_lp: string;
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
    try {
      // Busca dados dos dois endpoints em paralelo
      const [ativosResponse, passivoResponse, patrimonioResponse] = await Promise.all([
        axios.get(`${BACKEND_URL}/ativos_personalizados/${cnpj}`),
        axios.get(`${BACKEND_URL}/passivo/${cnpj}`),
        axios.get(`${BACKEND_URL}/patrimonio_liquido/${cnpj}`)
      ]);

      const ativosData = ativosResponse.data;
      const passivoData = passivoResponse.data;
      const patrimonioData = patrimonioResponse.data

      // Verifica se os dados são arrays válidos
      if (!Array.isArray(ativosData) || !Array.isArray(passivoData)) {
        setData([]);
        setLoading(false);
        return;
      }

      // Combina os anos disponíveis de ambos os endpoints
      const anos = [...new Set([...ativosData.map((d: any) => d.ano), ...passivoData.map((d: any) => d.ano)])].sort();

      // Mapeia os dados para o formato esperado
      const formatado: BalancoPatrimonialAno[] = anos.map((ano) => {
      const ativoItem = ativosData.find((d: any) => d.ano === ano) || {};
      const passivoItem = passivoData.find((d: any) => d.ano === ano) || {};
      const patrimonioItem = patrimonioData.find((d: any) => d.ano === ano) || {};

      return {
        ano,
        ativo_total: ativoItem["ativov total"] ?? "N/D",
        ativo_circulante: ativoItem["ativo circulante"] ?? "N/D",
        caixa: ativoItem["caixa e equivalentes de caixa"] ?? "N/D",
        recebiveis: ativoItem["securitizacao de recebiveis"] ?? "N/D", // se existir no backend
        estoque: ativoItem["estoques"] ?? "N/D",
        ativo_nao_circulante: ativoItem["ativo nao circulante"] ?? "N/D",
        imobilizado: ativoItem["imobilizado"] ?? "N/D",
        intangivel: ativoItem["intangivel"] ?? "N/D",
        fornecedores: ativoItem["adiantamento a fornecedores"] ?? "N/D", // se existir
        emprestimos_cp: ativoItem["deposito judicial"] ?? "N/D",
        passivo_total: passivoItem.passivo_total ?? "N/D",
        passivo_circulante: passivoItem.passivo_circulante ?? "N/D",
        passivo_nao_circulante: passivoItem.passivo_nao_circulante ?? "N/D",
        emprestimos_lp: "N/D",
        patrimonio_liquido: patrimonioItem.valor ?? "N/D",
      };

      });

      setData(formatado);
    } catch (err: any) {
      setError(`Erro ao carregar dados do balanço patrimonial: ${err.message}`);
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
    { nome: "Ativo Não Circulante", chave: "ativo_nao_circulante" },
    { nome: "Imobilizado", chave: "imobilizado" },
    { nome: "Intangível", chave: "intangivel" },
    { nome: "Passivo Total", chave: "passivo_total" },
    { nome: "Passivo Circulante", chave: "passivo_circulante" },
    { nome: "Fornecedores", chave: "fornecedores" },
    { nome: "Empréstimos CP", chave: "emprestimos_cp" },
    { nome: "Passivo Não Circulante", chave: "passivo_nao_circulante" },
    { nome: "Empréstimos LP", chave: "emprestimos_lp" },
    { nome: "Patrimônio Líquido", chave: "patrimonio_liquido" },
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