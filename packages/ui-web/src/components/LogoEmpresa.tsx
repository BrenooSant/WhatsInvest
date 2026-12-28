import { useState } from "react";
import { cx } from "./classes";

const TAMANHOS = { sm: "size-8 rounded-lg text-[10px]", md: "size-10 rounded-xl text-xs", lg: "size-16 rounded-2xl text-sm" };

/** Logo da empresa; sem logo (ou se a imagem falhar), as iniciais que a API manda. */
export function LogoEmpresa({ src, iniciais, tamanho = "md" }: { src: string | null; iniciais: string; tamanho?: keyof typeof TAMANHOS }) {
  const [falhou, setFalhou] = useState(false);
  if (!src || falhou) {
    return (
      <div className={cx("grid shrink-0 place-items-center bg-brand-soft font-bold text-brand-strong", TAMANHOS[tamanho])} aria-hidden>
        {iniciais}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFalhou(true)}
      className={cx("shrink-0 border border-line bg-white object-contain p-1", TAMANHOS[tamanho])}
    />
  );
}
