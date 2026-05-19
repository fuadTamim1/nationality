"use client";

import { useEffect, useState } from "react";

const THEME_KEY = "exam-portal-theme";

type ThemeName = "light" | "dark";

function applyTheme(theme: ThemeName): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export default function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<ThemeName>("light");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    const initialTheme: ThemeName = savedTheme === "dark" ? "dark" : "light";
    setTheme(initialTheme);
    applyTheme(initialTheme);
    setMounted(true);
  }, []);

  const onToggle = () => {
    const nextTheme: ThemeName = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    applyTheme(nextTheme);
    window.localStorage.setItem(THEME_KEY, nextTheme);
  };

  if (!mounted) {
    return (
      <button
        type="button"
        className="theme-btn"
        aria-label="تبديل السمة"
      >
        ...
      </button>
    );
  }

  return (
    <button
      type="button"
      className="theme-btn"
      onClick={onToggle}
      aria-label="تبديل السمة"
    >
      {theme === "light" ? "ليلي" : "نهاري"}
    </button>
  );
}
