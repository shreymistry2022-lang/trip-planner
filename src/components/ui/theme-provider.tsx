"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  COLOR_THEMES,
  THEME_STORAGE_KEY,
  getThemeById,
  type ColorTheme,
} from "@/lib/themes";

interface ThemeContextValue {
  theme: ColorTheme;
  setThemeId: (id: string) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: COLOR_THEMES[0],
  setThemeId: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<string>(COLOR_THEMES[0].id);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved) setThemeIdState(saved);
    } catch {
      // ignore
    }
  }, []);

  const theme = getThemeById(themeId);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--bg-primary", theme.bgPrimary);
    root.style.setProperty("--surface", theme.surface);
    root.style.setProperty("--sidebar-bg", theme.sidebarBg);
    root.style.setProperty("--text-primary", theme.textPrimary);
    root.style.setProperty("--text-secondary", theme.textSecondary);
    root.style.setProperty("--accent-primary", theme.accentPrimary);
    root.style.setProperty("--accent-primary-hover", theme.accentHover);
    root.style.setProperty("--accent-secondary", theme.accentSecondary);
    root.style.setProperty("--accent-soft", theme.accentSoft);
    root.style.setProperty("--border-subtle", theme.border);
  }, [theme]);

  function setThemeId(id: string) {
    setThemeIdState(id);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      // ignore
    }
  }

  return (
    <ThemeContext.Provider value={{ theme, setThemeId }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useColorTheme() {
  return useContext(ThemeContext);
}
