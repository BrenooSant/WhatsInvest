import { FaEnvelope, FaWhatsapp, FaInstagram } from "react-icons/fa";
import { motion, useAnimation } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useEffect } from "react";
import { useTheme } from "../../ThemeContext"; // Ajuste o caminho conforme a estrutura do projeto

// Defina uma interface para as props
interface ContatosProps {
  isDarkMode: boolean;
}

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

const Contatos: React.FC<ContatosProps> = ({ isDarkMode }) => {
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
    <section
      className={`py-10 text-center ${
        isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"
      }`}
      id="contato"
      ref={ref}
    >
      <h2 className="text-3xl font-bold mb-10">Entre já em contatos conosco !</h2>

      <div className="flex gap-8 px-4 overflow-x-auto md:overflow-visible md:flex-wrap justify-center scroll-smooth">
        {contatos.map((contato, i) => (
          <motion.div
            key={i}
            custom={i}
            initial="hidden"
            animate={controls}
            variants={cardVariants}
            className={`flex-shrink-0 md:flex-shrink md:flex-grow-0 p-6 rounded-xl border shadow-md w-[245px] h-[315px] flex flex-col items-center ${
              isDarkMode
                ? "bg-[#27413C] border-[#EDFDFD] text-white border border-[#EDDFDF]"
                    : "bg-white border border-gray-300 text-black"
            }`}
          >
            <div
              className={`mb-6 ${isDarkMode ? "text-[#D6EFCD]" : "text-black"}`}
            >
              {contato.icon}
            </div>
            <h3 className="text-xl font-semibold mb-6">{contato.title}</h3>
            <p
              className={`text-1xl mb-4 ${
                isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
              }`}
            >
              {contato.description}
            </p>
            <button
              className={`${
                isDarkMode ? "bg-[#00FF51] hover:bg-[#529437]" : contato.bg
              } text-white font-bold py-2 px-3 rounded-full mt-8 transition-colors`}
            >
              {contato.button}
            </button>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

// Wrapper para passar isDarkMode via ThemeContext
const ContatosWithTheme: React.FC = () => {
  const { isDarkMode } = useTheme();
  return <Contatos isDarkMode={isDarkMode} />;
};

export default Contatos;