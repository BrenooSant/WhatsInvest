import { useState } from "react";
import { Pencil } from "@phosphor-icons/react";
import { useTheme } from "../../ThemeContext";

type SectionKey =
  | "conclusao"
  | "pontosPositivos"
  | "pontosNegativos"
  | "pontosAtencao"
  | "previsao2026";

const Resumo_Exec = () => {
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
    setEditMode((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleContentChange = (section: SectionKey, value: string) => {
    setContent((prev) => ({ ...prev, [section]: value }));
  };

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
        {/* Conclusão */}
        <div className="col-span-3 row-span-4 bg-[#f5f5f5] h-80 rounded-lg relative">
          <div className="absolute top-4 right-4">
            <button
              onClick={() => toggleEditMode("conclusao")}
              className="text-gray-500 hover:text-black"
            >
              <Pencil size={18} />
            </button>
          </div>
          {editMode.conclusao ? (
            <textarea
              className="w-full h-full p-4 text-lg font-medium resize-none"
              value={content.conclusao}
              onChange={(e) =>
                handleContentChange("conclusao", e.target.value)
              }
              onBlur={() => toggleEditMode("conclusao")}
              autoFocus
            />
          ) : (
            <h3 className="text-lg font-medium p-4">{content.conclusao}</h3>
          )}
        </div>

        {/* Pontos Positivos */}
        <div className="col-span-2 row-span-2 col-start-4 bg-[#f5f5f5] h-40 rounded-lg relative">
          <div className="absolute top-4 right-4">
            <button
              onClick={() => toggleEditMode("pontosPositivos")}
              className="text-gray-500 hover:text-black"
            >
              <Pencil size={18} />
            </button>
          </div>
          {editMode.pontosPositivos ? (
            <textarea
              className="w-full h-full p-4 text-lg font-medium resize-none"
              value={content.pontosPositivos}
              onChange={(e) =>
                handleContentChange("pontosPositivos", e.target.value)
              }
              onBlur={() => toggleEditMode("pontosPositivos")}
              autoFocus
            />
          ) : (
            <h3 className="text-lg font-medium p-4">
              {content.pontosPositivos}
            </h3>
          )}
        </div>

        {/* Pontos Negativos */}
        <div className="col-span-2 row-span-2 col-start-4 row-start-3 bg-[#f5f5f5] h-40 rounded-lg relative">
          <div className="absolute top-4 right-4">
            <button
              onClick={() => toggleEditMode("pontosNegativos")}
              className="text-gray-500 hover:text-black"
            >
              <Pencil size={18} />
            </button>
          </div>
          {editMode.pontosNegativos ? (
            <textarea
              className="w-full h-full p-4 text-lg font-medium resize-none"
              value={content.pontosNegativos}
              onChange={(e) =>
                handleContentChange("pontosNegativos", e.target.value)
              }
              onBlur={() => toggleEditMode("pontosNegativos")}
              autoFocus
            />
          ) : (
            <h3 className="text-lg font-medium p-4">
              {content.pontosNegativos}
            </h3>
          )}
        </div>

        {/* Pontos de Atenção */}
        <div className="col-span-2 row-span-2 col-start-4 row-start-5 bg-[#f5f5f5] h-40 rounded-lg relative">
          <div className="absolute top-4 right-4">
            <button
              onClick={() => toggleEditMode("pontosAtencao")}
              className="text-gray-500 hover:text-black"
            >
              <Pencil size={18} />
            </button>
          </div>
          {editMode.pontosAtencao ? (
            <textarea
              className="w-full h-full p-4 text-lg font-medium resize-none"
              value={content.pontosAtencao}
              onChange={(e) =>
                handleContentChange("pontosAtencao", e.target.value)
              }
              onBlur={() => toggleEditMode("pontosAtencao")}
              autoFocus
            />
          ) : (
            <h3 className="text-lg font-medium p-4">
              {content.pontosAtencao}
            </h3>
          )}
        </div>

        {/* Previsão para 2026 */}
        <div className="col-span-3 row-span-2 col-start-1 row-start-5 bg-[#f5f5f5] rounded-lg relative">
          <div className="absolute top-4 right-4">
            <button
              onClick={() => toggleEditMode("previsao2026")}
              className="text-gray-500 hover:text-black"
            >
              <Pencil size={18} />
            </button>
          </div>
          {editMode.previsao2026 ? (
            <textarea
              className="w-full h-full p-4 text-lg font-medium resize-none"
              value={content.previsao2026}
              onChange={(e) =>
                handleContentChange("previsao2026", e.target.value)
              }
              onBlur={() => toggleEditMode("previsao2026")}
              autoFocus
            />
          ) : (
            <h3 className="text-lg font-medium p-4">
              {content.previsao2026}
            </h3>
          )}
        </div>
      </div>
    </>
  );
};

export default Resumo_Exec;
