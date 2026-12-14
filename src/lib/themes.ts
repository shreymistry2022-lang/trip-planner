export interface ColorTheme {
  id: string;
  name: string;
  description: string;
  bgPrimary: string;
  surface: string;
  sidebarBg: string;
  textPrimary: string;
  textSecondary: string;
  accentPrimary: string;
  accentHover: string;
  accentSecondary: string;
  accentSoft: string;
  border: string;
}

export const COLOR_THEMES: ColorTheme[] = [
  {
    id: "indigo-horizon",
    name: "Indigo Horizon",
    description: "Crisp violet-indigo & soft lavender",
    bgPrimary: "#F4F5FA",
    surface: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    textPrimary: "#18182B",
    textSecondary: "#5E6278",
    accentPrimary: "#5E4BDB",
    accentHover: "#4A38C2",
    accentSecondary: "#E07A5F",
    accentSoft: "#ECEAFD",
    border: "#E2E4F0",
  },
  {
    id: "coastal-teal",
    name: "Coastal Teal",
    description: "Deep teal & warm terracotta",
    bgPrimary: "#EEF2F1",
    surface: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    textPrimary: "#111827",
    textSecondary: "#4B5563",
    accentPrimary: "#1D5E61",
    accentHover: "#15474A",
    accentSecondary: "#C86D51",
    accentSoft: "#DCECEB",
    border: "#D1DBD9",
  },
  {
    id: "sunset-amalfi",
    name: "Sunset Amalfi",
    description: "Coral terracotta & ocean blue",
    bgPrimary: "#F8F1EC",
    surface: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    textPrimary: "#1F1614",
    textSecondary: "#574843",
    accentPrimary: "#B8472D",
    accentHover: "#963721",
    accentSecondary: "#1E607A",
    accentSoft: "#F9E2DA",
    border: "#E3D3CB",
  },
  {
    id: "nordic-midnight",
    name: "Nordic Fjord",
    description: "Deep indigo & warm amber",
    bgPrimary: "#EDF1F7",
    surface: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    textPrimary: "#111827",
    textSecondary: "#475569",
    accentPrimary: "#244073",
    accentHover: "#1A3059",
    accentSecondary: "#C97A2B",
    accentSoft: "#DCE6F5",
    border: "#CBD5E1",
  },
  {
    id: "botanical-sage",
    name: "Botanical Sage",
    description: "Forest emerald & golden ochre",
    bgPrimary: "#EDF2EC",
    surface: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    textPrimary: "#132017",
    textSecondary: "#435749",
    accentPrimary: "#225B42",
    accentHover: "#184431",
    accentSecondary: "#B87735",
    accentSoft: "#D9ECE1",
    border: "#CBD8CE",
  },
  {
    id: "royal-lavender",
    name: "Evening Plum",
    description: "Rich plum & rose coral",
    bgPrimary: "#F2EDF6",
    surface: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    textPrimary: "#1C1324",
    textSecondary: "#52465C",
    accentPrimary: "#58356E",
    accentHover: "#432654",
    accentSecondary: "#C25268",
    accentSoft: "#E7DCF0",
    border: "#D8CCE2",
  },
  {
    id: "espresso-sand",
    name: "Espresso & Sand",
    description: "Warm bronze & sage teal",
    bgPrimary: "#F4EFE9",
    surface: "#FFFFFF",
    sidebarBg: "#FFFFFF",
    textPrimary: "#1F1712",
    textSecondary: "#594C43",
    accentPrimary: "#6B4228",
    accentHover: "#52311D",
    accentSecondary: "#23635A",
    accentSoft: "#ECE0D4",
    border: "#DDD0C4",
  },
];

export const THEME_STORAGE_KEY = "trip_planner_theme_v1";

export function getThemeById(id: string | null | undefined): ColorTheme {
  return COLOR_THEMES.find((t) => t.id === id) || COLOR_THEMES[0];
}
