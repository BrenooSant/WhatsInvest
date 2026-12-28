import React from "react";
import { motion } from "framer-motion";
import { FaEnvelope, FaInstagram, FaWhatsapp } from "react-icons/fa";

const CONTATOS = [
  {
    icone: FaWhatsapp,
    titulo: "WhatsApp",
    descricao: "Fale com a gente pelo WhatsApp.",
    acao: "Abrir conversa",
    link: "https://wa.me/<SEU_NUMERO_WHATSAPP>",
  },
  {
    icone: FaInstagram,
    titulo: "Instagram",
    descricao: "Acompanhe as novidades nas redes.",
    acao: "Seguir perfil",
    link: "https://www.instagram.com/<SEU_PERFIL_INSTAGRAM>",
  },
  {
    icone: FaEnvelope,
    titulo: "E-mail",
    descricao: "whatsInvest@gmail.com",
    acao: "Enviar e-mail",
    link: "mailto:whatsInvest@gmail.com",
  },
];

const Contato: React.FC = () => (
  <section id="contato" className="border-t border-line">
    <div className="container-page py-16 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand">Contato</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Fale com a gente</h2>
        <p className="mt-3 text-ink-soft">Dúvidas, sugestões ou parcerias: escolha o canal que preferir.</p>
      </div>
      <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
        {CONTATOS.map(({ icone: Icone, titulo, descricao, acao, link }, i) => (
          <motion.a
            key={titulo}
            href={link}
            target={link.startsWith("http") ? "_blank" : undefined}
            rel="noreferrer"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, delay: i * 0.1, ease: "easeOut" }}
            className="group flex flex-col items-center rounded-card border border-line bg-surface p-6 text-center transition hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-lg hover:shadow-brand/5"
          >
            <div className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
              <Icone className="size-6" aria-hidden />
            </div>
            <p className="mt-4 font-semibold text-ink">{titulo}</p>
            <p className="mt-1 text-sm text-ink-soft">{descricao}</p>
            <span className="mt-5 text-sm font-semibold text-brand group-hover:underline">{acao} →</span>
          </motion.a>
        ))}
      </div>
    </div>
  </section>
);

export default Contato;
