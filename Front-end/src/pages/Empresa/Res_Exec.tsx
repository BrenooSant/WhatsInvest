import { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import { Pencil, FloppyDisk } from "@phosphor-icons/react";
import { useTheme } from "../../ThemeContext";
import { useAdmin } from "./loggedIn";
import { useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

type SectionKey =
  | "conclusao"
  | "pontosPositivos"
  | "pontosNegativos"
  | "pontosAtencao"
  | "previsao2026";

type ResumoEntry = {
  Ticker: string;
  Section: SectionKey;
  Content: string;
};

const Resumo_Exec = () => {
  const { isAdmin } = useAdmin();
  const { isDarkMode } = useTheme();
  const { ticker } = useParams<{ ticker: string }>();

  const [content, setContent] = useState<Record<SectionKey, string>>({
    conclusao: "",
    pontosPositivos: "",
    pontosNegativos: "",
    pontosAtencao: "",
    previsao2026: "",
  });

  const [editMode, setEditMode] = useState<Record<SectionKey, boolean>>({
    conclusao: false,
    pontosPositivos: false,
    pontosNegativos: false,
    pontosAtencao: false,
    previsao2026: false,
  });

  const [alert, setAlert] = useState<{ message: string; visible: boolean }>({
    message: "",
    visible: false,
  });

  useEffect(() => {
    const fetchResumo = async () => {
      if (!ticker) {
        console.warn("Ticker não fornecido, carregando dados vazios.");
        return;
      }

      const { data, error } = await supabase
        .from("resumo_exec")
        .select("Section, Content, Ticker")
        .eq("Ticker", ticker);

      if (error) {
        console.error("Erro ao buscar resumo:", error.message, error.details);
        return;
      }

      const initial: Record<SectionKey, string> = {
        conclusao: "",
        pontosPositivos: "",
        pontosNegativos: "",
        pontosAtencao: "",
        previsao2026: "",
      };

      data.forEach((entry: ResumoEntry) => {
        initial[entry.Section] = entry.Content;
      });

      setContent(initial);
    };

    fetchResumo();
    testSupabase();
  }, [ticker]);

  const toggleEditMode = (section: SectionKey) => {
    setEditMode((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const saveContent = async (section: SectionKey) => {
    if (!ticker) {
      console.error("Ticker não fornecido, impossível salvar.");
      return;
    }

    const { error } = await supabase
      .from("resumo_exec")
      .upsert(
        { Ticker: ticker, Section: section, Content: content[section] },
        { onConflict: "Ticker,Section" }
      );

    if (error) {
      console.error(`Erro ao salvar ${section}:`, error.message, error.details);
      return;
    }

    console.log(`Seção ${section} salva com sucesso!`);
    setEditMode((prev) => ({ ...prev, [section]: false }));
  };

  const saveAll = async () => {
    if (!ticker) {
      console.error("Ticker não fornecido, impossível salvar tudo.");
      return;
    }

    const sections: SectionKey[] = [
      "conclusao",
      "pontosPositivos",
      "pontosNegativos",
      "pontosAtencao",
      "previsao2026",
    ];
    for (const section of sections) {
      const { error } = await supabase
        .from("resumo_exec")
        .upsert(
          { Ticker: ticker, Section: section, Content: content[section] },
          { onConflict: "Ticker,Section" }
        );
      if (error) {
        console.error(`Erro ao salvar ${section}:`, error.message, error.details);
        return;
      }
    }
    console.log("Todas as seções salvas com sucesso!");
    setEditMode({
      conclusao: false,
      pontosPositivos: false,
      pontosNegativos: false,
      pontosAtencao: false,
      previsao2026: false,
    });
  };

  const testSupabase = async () => {
    try {
      const { data, error } = await supabase.from("resumo_exec").select("*");
      if (error) throw error;
      console.log("Conexão bem-sucedida, dados:", data);
    } catch (error) {
      console.error("Erro ao conectar ao Supabase:", error);
    }
  };

  const renderSection = (section: SectionKey, title: string, className: string) => (
    <div
      key={section}
      className={`p-4 rounded border ${
        isDarkMode
          ? "border-gray-300 bg-[#27413c7f] text-white"
          : "border-gray-300 bg-white text-black"
      } ${className} transition-colors duration-300`}
    >
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-lg font-semibold">{title}</h4>
        {isAdmin && (
          <div className="flex gap-2">
            {!editMode[section] ? (
              <button
                onClick={() => toggleEditMode(section)}
                aria-label={`Editar ${title}`}
              >
                <Pencil size={20} />
              </button>
            ) : (
              <button
                onClick={() => saveContent(section)}
                aria-label={`Salvar ${title}`}
              >
                <FloppyDisk size={20} />
              </button>
            )}
          </div>
        )}
      </div>
      {editMode[section] ? (
        <textarea
          value={content[section]}
          onChange={(e) =>
            setContent((prev) => ({ ...prev, [section]: e.target.value }))
          }
          className={`w-full h-[calc(100%-2.5rem)] p-2 rounded border overflow-y-auto resize-none ${
            isDarkMode
              ? "border-gray-300 bg-gray-800 text-white"
              : "border-gray-300 bg-white text-black"
          } transition-colors duration-300`}
        />
      ) : (
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw]}
        >
          {content[section]}
        </ReactMarkdown>
      )}
    </div>
  );

  return (
    <>
      {isAdmin && (
        <button
          onClick={saveAll}
          className={`mb-4 px-4 py-2 rounded ${
            isDarkMode
              ? "bg-[#00FF51] hover:bg-[#10BC00] text-white"
              : "bg-green-500 hover:bg-green-600 text-white"
          } transition-colors duration-300`}
          aria-label="Salvar todas as seções"
        >
          Salvar Tudo
        </button>
      )}
      <div
        className={`grid grid-cols-1 sm:grid-cols-[60%_40%] gap-4 rounded-lg p-6 w-full max-w-6xl transition-colors duration-300 shadow-md ${
          isDarkMode
            ? "bg-[#27413c7f] border border-gray-300 text-white"
            : "bg-white border border-gray-300 text-black"
        }`}
      >
        <h3 className="text-lg font-bold mb-4 sm:col-span-2 col-span-1">
          Resultados Financeiros - {ticker || "N/A"}
        </h3>

        {/* Primeira coluna: Conclusão e Previsão para 2026 */}
        <div className="sm:col-span-1 sm:col-start-1 flex flex-col gap-4">
          {renderSection("conclusao", "Conclusão", "min-h-85")}
          {renderSection("previsao2026", "Previsão para 2026", "min-h-57")}
        </div>

        {/* Segunda coluna: Pontos Positivos, Negativos e de Atenção */}
        <div className="sm:col-span-1 sm:col-start-2 flex flex-col gap-4">
          {renderSection("pontosPositivos", "Pontos Positivos", "min-h-46")}
          {renderSection("pontosNegativos", "Pontos Negativos", "min-h-46")}
          {renderSection("pontosAtencao", "Pontos de Atenção", "min-h-46")}
        </div>
      </div>
    </>
  );
};

export default Resumo_Exec;