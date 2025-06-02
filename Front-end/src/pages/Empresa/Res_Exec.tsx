import { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import { Pencil, FloppyDisk } from "@phosphor-icons/react";
import { useTheme } from "../../ThemeContext";
import { useAdmin } from "./loggedIn";

type SectionKey =
  | "conclusao"
  | "pontosPositivos"
  | "pontosNegativos"
  | "pontosAtencao"
  | "previsao2026";

type ResumoEntry = {
  section: SectionKey;
  content: string;
};

const Resumo_Exec = () => {
  const { isAdmin } = useAdmin();
  const { isDarkMode } = useTheme();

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

  useEffect(() => {
    const fetchResumo = async () => {
      const { data, error } = await supabase
        .from("resumo_exec")
        .select("section, content");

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
        initial[entry.section] = entry.content;
      });

      setContent(initial);
    };

    fetchResumo();
  }, []);

  const toggleEditMode = (section: SectionKey) => {
    setEditMode((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const saveContent = async (section: SectionKey) => {
    const { error } = await supabase
      .from("resumo_exec")
      .upsert({ section: section, content: content[section] }, { onConflict: "section" });

    if (error) {
      console.error(`Erro ao salvar ${section}:`, error.message, error.details);
      return;
    }

    console.log(`Seção ${section} salva com sucesso!`);
    setEditMode((prev) => ({ ...prev, [section]: false }));
  };

  const saveAll = async () => {
    const sections: SectionKey[] = ["conclusao", "pontosPositivos", "pontosNegativos", "pontosAtencao", "previsao2026"];
    for (const section of sections) {
      const { error } = await supabase
        .from("resumo_exec")
        .upsert({ section, content: content[section] }, { onConflict: "section" });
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

testSupabase();

  const renderSection = (
    section: SectionKey,
    title: string,
    className: string
  ) => (
    <div key={section} className={`p-4 rounded border border-gray-300 ${className} ${isDarkMode ? "bg-[#f5f5f5ee]text-black" : "bg-zinc-100 text-black"}`}>
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-lg font-semibold">{title}</h4>
        {isAdmin && (
          <div className="flex gap-2">
            {!editMode[section] ? (
              <button onClick={() => toggleEditMode(section)} aria-label={`Editar ${title}`}>
                <Pencil size={20} />
              </button>
            ) : (
              <button onClick={() => saveContent(section)} aria-label={`Salvar ${title}`}>
                <FloppyDisk size={20} />
              </button>
            )}
          </div>
        )}
      </div>
      {editMode[section] ? (
        <textarea
          value={content[section]}
          onChange={(e) => setContent((prev) => ({ ...prev, [section]: e.target.value }))}
          className="w-full h-full p-2"
        />
      ) : (
        <p className="whitespace-pre-wrap">{content[section]}</p>
      )}
    </div>
  );

  return (
    <>
      <h3 className="text-2xl font-bold mb-4">Resultados Financeiros</h3>
      {isAdmin && (
        <button
          onClick={saveAll}
          className="mb-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          aria-label="Salvar todas as seções"
        >
          Salvar Tudo
        </button>
      )}
      <div className="grid grid-cols-5 grid-rows-6 gap-4 rounded-lg shadow-md p-6 w-full max-w-6xl bg-[#f5f5f5ee] dark:bg-[#f5f5f5]">
        {renderSection("conclusao", "Conclusão", "col-span-3 row-span-4 h-80 text-black")}
        {renderSection("pontosPositivos", "Pontos Positivos", "col-span-2 row-span-2 col-start-4 h-40 text-black")}
        {renderSection("pontosNegativos", "Pontos Negativos", "col-span-2 row-span-2 col-start-4 row-start-3 h-40 text-black")}
        {renderSection("pontosAtencao", "Pontos de Atenção", "col-span-2 row-span-2 col-start-4 row-start-5 h-40 text-black")}
        {renderSection("previsao2026", "Previsão para 2026", "col-span-3 row-span-2 col-start-1 row-start-5 text-black")}
      </div>
    </>
  );
};

export default Resumo_Exec;