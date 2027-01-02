import { THEMES } from "@/utils/utils";

export const FONT = {
  note: "Kalam_400Regular",
  body: "Nunito_400Regular",
  bold: "Nunito_700Bold",
  heavy: "Nunito_800ExtraBold",
};

export const BRAND = "#6F9891"; // sage: used when no theme is known (same as the logo and sign-in screen)
export const BG = "#F4F0EA";
export const INK = "#2D3436";
export const MUTED = "#8A8F93";
export const MAX_NOTE = 70;

export type Theme = (typeof THEMES)[number];
export const getTheme = (id?: string | null): Theme | null => THEMES.find((t) => t.id === id) ?? null;

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export const dayLabel = (d: Date) => {
  const now = new Date();
  if (sameDay(d, now)) return "Today";
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};

export const clockTime = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// "Saturday, 2 January, 9:50 pm": 12 or 24 hour follows the phone.
export const fullWhen = (d: Date) =>
  `${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, ${clockTime(d)}`;

// Display form of a stored sender ("— Name"): a round mark instead of the dash. Only for display: the stored string stays as is.
export const signature = (s?: string | null) => (s ? `• ${s.replace(/^—\s*/, "")}` : "");

// D-23: a post sent with no theme keeps the current one, but history never stored it. Give each such entry the theme of the nearest older themed entry (list is newest first).
export const carryThemes = <T extends { theme?: string | null }>(newestFirst: T[]): T[] => {
  let cur: string | null | undefined;
  return newestFirst
    .slice()
    .reverse()
    .map((i) => {
      if (i.theme) cur = i.theme;
      return i.theme || !cur ? i : { ...i, theme: cur };
    })
    .reverse();
};

// Older notes fade by age tier, never below a floor so they stay readable.
export const ageFade = (d: Date) => {
  const days = (Date.now() - d.getTime()) / 86400000;
  const t = days < 1.5 ? 0 : days < 4 ? 1 / 3 : days < 14 ? 2 / 3 : 1;
  return { thumb: 1 - 0.45 * t, text: 1 - 0.25 * t };
};
