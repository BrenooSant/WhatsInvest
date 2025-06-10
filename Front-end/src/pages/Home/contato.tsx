import { FaEnvelope, FaWhatsapp, FaInstagram } from "react-icons/fa";
import { motion, useAnimation } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { useEffect } from "react";
import { useTheme } from "../../ThemeContext"; 

interface ContatosProps {
  isDarkMode: boolean;
}

const contatos = [
  {
    icon: <FaWhatsapp className="w-10 h-10 sm:w-12 sm:h-12" />,
    title: "WhatsApp",
    description: "Entre já em contato via WhatsApp !",
    button: "WhatsApp",
    link: "https://wa.me/<SEU_NUMERO_WHATSAPP>",
    bg: "bg-green-400",
  },
  {
    icon: <FaInstagram className="w-10 h-10 sm:w-12 sm:h-12" />,
    title: "Instagram",
    description: "Nos acompanhe nas redes sociais !",
    link: "https://www.instagram.com/<SEU_PERFIL_INSTAGRAM>",
    button: "Instagram",
    bg: "bg-green-400",
  },
  {
    icon: <FaEnvelope className="w-10 h-10 sm:w-12 sm:h-12" />,
    title: "Email",
    description: "Entre já em contato via Email",
    button: "whatsInvest@gmail.com",
    link: "mailto:whatsInvest@gmail.com",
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
      className={`py-8 xs:py-10 sm:py-12 text-center ${
        isDarkMode ? "bg-[#01221B] text-white" : "bg-[#f5f5f5] text-gray-800"
      }`}
      id="contato"
      ref={ref}
    >
      <h2 className="text-xl xs:text-2xl sm:text-3xl font-bold mb-6 xs:mb-8 sm:mb-10">Entre já em contatos conosco!</h2>

      <div className="flex flex-wrap gap-4 xs:gap-6 sm:gap-8 px-2 xs:px-4 sm:px-6 max-w-7xl mx-auto justify-center">
        {contatos.map((contato, i) => (
          <motion.div
            key={i}
            custom={i}
            initial="hidden"
            animate={controls}
            variants={cardVariants}
            className={`p-4 xs:p-5 sm:p-6 rounded-xl border shadow-md w-full max-w-[280px] flex flex-col items-center ${
              isDarkMode
                ? "bg-[#27413C] text-white border-[#EDDFDF]"
                : "bg-white border-gray-300 text-black"
            }`}
          >
            <div
              className={`mb-4 xs:mb-5 sm:mb-6 ${isDarkMode ? "text-[#D6EFCD]" : "text-black"}`}
            >
              {contato.icon}
            </div>
            <h3 className="text-lg xs:text-xl sm:text-2xl font-semibold mb-4 xs:mb-5 sm:mb-6">{contato.title}</h3>
            <p
              className={`text-sm xs:text-base sm:text-lg mb-3 xs:mb-4 sm:mb-5 ${
                isDarkMode ? "text-[#D6EFCD]" : "text-gray-600"
              }`}
            >
              {contato.description}
            </p>
            <button
              className={`${
                isDarkMode ? "bg-[#00FF51] hover:bg-[#529437]" : contato.bg
              } text-white font-bold py-2 px-3 rounded-full mt-4 xs:mt-5 sm:mt-6 text-sm xs:text-base transition-colors`}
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