"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  COLOR_THEMES,
  THEME_STORAGE_KEY,
  getThemeById,
  type ColorTheme,
} from "@/lib/themes";

const DARK_MODE_STORAGE_KEY = "trip_planner_dark_mode_v1";

interface ThemeContextValue {
  theme: ColorTheme;
  setThemeId: (id: string) => void;
  isDark: boolean;
  setDark: (dark: boolean) => void;
  toggleDark: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: COLOR_THEMES[0],
  setThemeId: () => {},
  isDark: false,
  setDark: () => {},
  toggleDark: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeId, setThemeIdState] = useState<string>(COLOR_THEMES[0].id);
  const [isDark, setIsDarkState] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved) setThemeIdState(saved);
      const savedDark = window.localStorage.getItem(DARK_MODE_STORAGE_KEY);
      if (savedDark === "true") setIsDarkState(true);
    } catch {
      // ignore
    }
  }, []);

  const theme = getThemeById(themeId);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
      root.style.setProperty("--bg-primary", "#0F1419");
      root.style.setProperty("--surface", "#182028");
      root.style.setProperty("--sidebar-bg", "#131920");
      root.style.setProperty("--text-primary", "#F1F5F9");
      root.style.setProperty("--text-secondary", "#94A3B8");
      root.style.setProperty("--accent-primary", theme.accentPrimary);
      root.style.setProperty("--accent-primary-hover", theme.accentHover);
      root.style.setProperty("--accent-secondary", theme.accentSecondary);
      root.style.setProperty(
        "--accent-soft",
        `color-mix(in srgb, ${theme.accentPrimary} 22%, #182028)`
      );
      root.style.setProperty("--border-subtle", "#283442");
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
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
    }
  }, [theme, isDark]);

  function setThemeId(id: string) {
    setThemeIdState(id);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      // ignore
    }
  }

  function setDark(dark: boolean) {
    setIsDarkState(dark);
    try {
      window.localStorage.setItem(DARK_MODE_STORAGE_KEY, String(dark));
    } catch {
      // ignore
    }
  }

  function toggleDark() {
    setDark(!isDark);
  }

  return (
    <ThemeContext.Provider
      value={{ theme, setThemeId, isDark, setDark, toggleDark }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useColorTheme() {
  return useContext(ThemeContext);
}
