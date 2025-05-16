import { FaEnvelope, FaWhatsapp, FaInstagram } from "react-icons/fa";
import { motion, useAnimation } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useEffect } from "react";

const contatos = [
  {
    icon: <FaEnvelope size={50} />,
    title: "Email",
    description: "Entre já em contato via Email",
    button: "whatsInvest@gmail.com",
    bg: "bg-green-400",
  },
  {
    icon: <FaWhatsapp size={50} />,
    title: "WhatsApp",
    description: "Entre já em contato via WhatsApp !",
    button: "WhatsApp",
    bg: "bg-green-400",
  },
  {
    icon: <FaInstagram size={50} />,
    title: "Instagram",
    description: "Nos acompanhe nas redes sociais !",
    button: "Instagram",
    bg: "bg-green-400",
  },
];

const Contatos = () => {
  const controls = useAnimation();
  const [ref, inView] = useInView({
    threshold: 0.15,
    triggerOnce: true,
  });

  useEffect(() => {
    if (inView) {
      controls.start("visible");
    }
  }, [inView, controls]);

  const cardVariants = {
    hidden: { opacity: 0, y: 60 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.3,
        duration: 0.9,
        ease: "easeOut",
      },
    }),
  };

  return (
    <section className="py-10 text-center bg-[#f5f5f5]" id="contato" ref={ref}>
      <h2 className="text-3xl font-bold mb-10">Entre já em contatos conosco !</h2>

      <div className="flex gap-8 px-4 overflow-x-auto md:overflow-visible md:flex-wrap justify-center scroll-smooth">
        {contatos.map((contato, i) => (
          <motion.div
            key={i}
            custom={i}
            initial="hidden"
            animate={controls}
            variants={cardVariants}
            className="flex-shrink-0 md:flex-shrink md:flex-grow-0 bg-neutral-50 p-6 rounded-xl border border-gray-700 shadow-md w-[245px] h-[315px] flex flex-col items-center"
          >
            <div className="mb-6 text-black">{contato.icon}</div>
            <h3 className="text-xl font-semibold mb-6">{contato.title}</h3>
            <p className="text-gray-600 mb-4 text-1xl">{contato.description}</p>
            <button className={`${contato.bg} text-white font-bold py-2 px-3 rounded-full mt-8`}>
              {contato.button}
            </button>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default Contatos;
