import { useState } from "react";
import { Pencil } from "@phosphor-icons/react";
import { useTheme } from "../../ThemeContext";
import { useAdmin } from "./loggedIn";

type SectionKey =
  | "conclusao"
  | "pontosPositivos"
  | "pontosNegativos"
  | "pontosAtencao"
  | "previsao2026";

const Resumo_Exec = () => {
  const { isAdmin } = useAdmin();
  const { isDarkMode } = useTheme();

  const [editMode, setEditMode] = useState<Record<SectionKey, boolean>>({
    conclusao: false,
    pontosPositivos: false,
    pontosNegativos: false,
    pontosAtencao: false,
    previsao2026: false,
  });

  const [content, setContent] = useState<Record<SectionKey, string>>({
    conclusao: "Conclusão",
    pontosPositivos: "Pontos Positivos",
    pontosNegativos: "Pontos Negativos",
    pontosAtencao: "Pontos de Atenção",
    previsao2026: "Previsão para 2026",
  });

  const toggleEditMode = (section: SectionKey) => {
    if (!isAdmin) return; // Impede edição se não for admin
    setEditMode((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleContentChange = (section: SectionKey, value: string) => {
    setContent((prev) => ({ ...prev, [section]: value }));
  };

  const renderSection = (
    section: SectionKey,
    title: string,
    className: string
  ) => (
    <div className={`relative ${className} bg-[#f5f5f5] rounded-lg`}>
      {isAdmin && (
        <div className="absolute top-4 right-4">
          <button
            onClick={() => toggleEditMode(section)}
            className="text-gray-500 hover:text-black"
          >
            <Pencil size={18} />
          </button>
        </div>
      )}
      {isAdmin && editMode[section] ? (
        <textarea
          className="w-full h-full p-4 text-lg font-medium resize-none"
          value={content[section]}
          onChange={(e) => handleContentChange(section, e.target.value)}
          onBlur={() => toggleEditMode(section)}
          autoFocus
        />
      ) : (
        <h3 className="text-lg font-medium p-4">{content[section]}</h3>
      )}
    </div>
  );

  return (
    <>
      <h3
        className={`text-lg font-semibold mb-6 ${
          isDarkMode ? "text-[#D6EFCD]" : "text-black"
        }`}
      >
        Resultados Financeiros
      </h3>
      <div className="grid grid-cols-5 grid-rows-6 gap-4 rounded-lg shadow-md p-6 w-full max-w-6xl bg-[#ffffff]">
        {renderSection(
          "conclusao",
          "Conclusão",
          "col-span-3 row-span-4 h-80"
        )}
        {renderSection(
          "pontosPositivos",
          "Pontos Positivos",
          "col-span-2 row-span-2 col-start-4 h-40"
        )}
        {renderSection(
          "pontosNegativos",
          "Pontos Negativos",
          "col-span-2 row-span-2 col-start-4 row-start-3 h-40"
        )}
        {renderSection(
          "pontosAtencao",
          "Pontos de Atenção",
          "col-span-2 row-span-2 col-start-4 row-start-5 h-40"
        )}
        {renderSection(
          "previsao2026",
          "Previsão para 2026",
          "col-span-3 row-span-2 col-start-1 row-start-5"
        )}
      </div>
    </>
  );
};

export default Resumo_Exec;
