// Layout.tsx
import React from "react";
import Header from "./header";
import { Outlet } from "react-router-dom";
import { useTheme } from "./ThemeContext"; // Ajuste o caminho conforme necessário

const Layout: React.FC = () => {
  const { isDarkMode } = useTheme();

  return (
    <>
      <Header />
      <main
        className={`min-h-screen ${
          isDarkMode ? "bg-[#27413C] text-white" : "bg-[#f5f5f5] text-[#2d2d2d]"
        }`}
      >
        <Outlet />
      </main>
    </>
  );
};

export default Layout;