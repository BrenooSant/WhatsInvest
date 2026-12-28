import React from "react";
import { motion } from "framer-motion";
import { BarChart3, ShieldCheck, Sparkles } from "lucide-react";
import illustration from "/amico.svg";
import illustrationDark from "/darkmico.svg";
import { useTheme } from "../../ThemeContext";

const PILARES = [
  { icone: ShieldCheck, titulo: "Fontes oficiais", texto: "Demonstrativos baixados direto dos dados abertos da CVM, sem intermediários." },
  { icone: BarChart3, titulo: "Comparação fácil", texto: "Indicadores lado a lado, com filtros por setor e ordenação por qualquer métrica." },
  { icone: Sparkles, titulo: "Simples de usar", texto: "Em poucos cliques você vê o que importa, sem planilhas nem jargão desnecessário." },
];

const Sobre: React.FC = () => {
  const { isDarkMode } = useTheme();
  return (
    <section id="sobre" className="border-t border-line bg-surface">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="container-page grid gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:items-center"
      >
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-brand">Quem somos</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Informação de qualidade, sem complicação.</h2>
          <div className="mt-5 space-y-4 text-base leading-relaxed text-ink-soft">
            <p>
              Na WhatsInvest, acreditamos que o futuro financeiro de cada pessoa começa com uma escolha: acessar informações de
              qualidade de forma simples e eficiente.
            </p>
            <p>
              Seja no começo da sua jornada ou no aperfeiçoamento da sua estratégia, a WhatsInvest organiza os dados que realmente
              importam para você investir com mais confiança.
            </p>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            {PILARES.map(({ icone: Icone, titulo, texto }) => (
              <li key={titulo} className="rounded-card border border-line bg-canvas p-4">
                <Icone className="size-5 text-brand" aria-hidden />
                <p className="mt-3 font-semibold text-ink">{titulo}</p>
                <p className="mt-1 text-sm text-ink-soft">{texto}</p>
              </li>
            ))}
          </ul>
        </div>
        <img src={isDarkMode ? illustrationDark : illustration} alt="" className="mx-auto w-full max-w-md" />
      </motion.div>
    </section>
  );
};

export default Sobre;
