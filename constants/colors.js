import { isDarkMode } from "./theme";

const LIGHT = {
  primary: "#173746",
  primaryLight: "#245066",
  primaryDark: "#0F2630",
  orange: "#F7652A",
  // White text needs a darker orange than the brand one: 5.2 to 1 instead of 3.1.
  action: "#C2410C",
  actionHover: "#A3360A",
  // Orange words on a page or card.
  orangeText: "#C2410C",
  orangeSoft: "#FDE8DC",
  cream: "#FFF4E8",
  creamBorder: "#FBE3CC",
  gold: "#F7652A",
  goldLight: "#FB8C5A",
  white: "#FFFFFF",
  black: "#000000",
  background: "#F8F9FB",
  surface: "#FFFFFF",
  textPrimary: "#172B36",
  textSecondary: "#5A6B7B",
  textMuted: "#6F7F90",
  success: "#20A779",
  error: "#EF4444",
  warning: "#F59E0B",
  info: "#3B82F6",
  border: "#E9EDF1",
  hover: "#F3F5F8",
  track: "#EEF1F5",
  tint: "#F3F7F9",
};

// In the dark palette "white" means "card surface". Text that must stay white
// on colored buttons is written as "#FFFFFF" in the screens.
const DARK = {
  ...LIGHT,
  primary: "#4A87A4",
  primaryLight: "#5E98B3",
  primaryDark: "#0B1A22",
  orangeText: "#FB8C5A",
  orangeSoft: "#3A2A20",
  cream: "#2A2119",
  creamBorder: "#4A3626",
  white: "#14262F",
  surface: "#14262F",
  background: "#0C181F",
  textPrimary: "#EAF0F3",
  textSecondary: "#A3B4BE",
  textMuted: "#6F8793",
  success: "#2BC28F",
  error: "#F06A6A",
  warning: "#F2A93B",
  info: "#5B9DF5",
  border: "#243845",
  hover: "#1B3340",
  track: "#223743",
  tint: "#18303A",
};

const PALETTE = isDarkMode() ? DARK : LIGHT;

export const Colors = {
  ...PALETTE,
  accents: {
    blue: "#3B82F6",
    green: "#20A779",
    indigo: "#6366F1",
    orange: "#F7652A",
    purple: "#8B5CF6",
    red: "#EF4444",
    gold: "#F7652A",
    pink: "#EC4899",
  },
  dark: {
    background: "#0A0F1E",
    surface: "#111A2E",
    surfaceAlt: "#0F1830",
    textPrimary: "#F1F5F9",
    textSecondary: "#94A3B8",
    textMuted: "#64748B",
    border: "#1E2A44",
  },
  gradientBlue: ["#173746", "#245066"],
  gradientGold: ["#F7652A", "#FB8C5A"],
  gradientDarkHeader: ["#0F2630", "#173746"],
};