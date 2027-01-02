// Themes. art = picture background, panel/text = note panel colours, accent = buttons and dots.
// Ids with art must match design/theme-art and the widget banner drawables (theme_<id>_banner).
const THEMES = [
  { id: "duck_rain", name: "Rain", label: "🦆", color: "#D6DEE8", art: "#D6DEE8", panel: "#F3F5F8", text: "#2F3A4A", accent: "#4F6B8F" },
  { id: "bunny", name: "Bunnies", label: "🐰", color: "#F6D8CC", art: "#F6D8CC", panel: "#FFF4EF", text: "#4A2F2A", accent: "#A8464C" },
  { id: "duck_wink", name: "Wink", label: "🐣", color: "#FBEDC4", art: "#FBEDC4", panel: "#FFF9E8", text: "#473718", accent: "#8F5410" },
  { id: "duck_clueless", name: "Huh", label: "🦢", color: "#FFD9DE", art: "#FFD9DE", panel: "#FFF3F4", text: "#4A2A33", accent: "#A23F64" },
  { id: "mm_hug", name: "Hug", label: "🐻", color: "#E6CCB5", art: "#E6CCB5", panel: "#FBF3EB", text: "#46301F", accent: "#8C5236" },
  { id: "beach", name: "Beach", label: "🌊", color: "#BFE6DA", art: "#BFE6DA", panel: "#FCF1DF", text: "#24433E", accent: "#1F6B63" },
  { id: "mountain", name: "Mountain", label: "⛰️", color: "#B9DADD", art: "#B9DADD", panel: "#EFF5F7", text: "#2C3E5C", accent: "#39657D" },
  { id: "cozy", name: "Cozy", label: "🛋️", color: "#E9D3DC", art: "#E9D3DC", panel: "#FBF0F3", text: "#45283A", accent: "#8A4767" },
  { id: "coffee", name: "Coffee", label: "☕", color: "#E9DCC9", art: "#E9DCC9", panel: "#FAF5EC", text: "#3F2E20", accent: "#7D5634" },
  { id: "snow", name: "Snow", label: "⛄", color: "#DCEAF6", art: "#DCEAF6", panel: "#FFFFFF", text: "#2B4058", accent: "#376692" },
  { id: "bloom", name: "Bloom", label: "🌷", color: "#E4DCF2", art: "#E4DCF2", panel: "#F8F5FD", text: "#362E55", accent: "#66519F" },
  { id: "sunset", name: "Sunset", label: "🌇", color: "#FFD3B8", art: "#FFD3B8", panel: "#FFF1E8", text: "#4C2A24", accent: "#A8432B" },
  { id: "picnic", name: "Picnic", label: "🧺", color: "#DCEBC4", art: "#DCEBC4", panel: "#F7FAEC", text: "#2F4022", accent: "#4E6D27" },
  { id: "sprout", name: "Sprout", label: "🌱", color: "#D3E9DB", art: "#D3E9DB", panel: "#F2F9F4", text: "#213F30", accent: "#2C6E4E" },
  { id: "nap", name: "Nap", label: "🐈", color: "#F8DFC0", art: "#F8DFC0", panel: "#FEF6EC", text: "#43301E", accent: "#8C511B" },
  { id: "brolly", name: "Brolly", label: "☂️", color: "#CFDBF5", art: "#CFDBF5", panel: "#F2F5FD", text: "#27335A", accent: "#465AA8" },
  { id: "stars", name: "Stars", label: "🌙", color: "#3B4068", art: "#3B4068", panel: "#2A2E4D", text: "#F4F0FF", accent: "#6A5BB8" },
];

// Sticker
const STICKERS = [
  { id: "sticker_heart", label: "❤️" },
  { id: "sticker_ghost", label: "👻" },
  { id: "sticker_frog", label: "🐸" },
  { id: "sticker_squirrel", label: "🐿️" },
  { id: "sticker_bunny", label: "🐰" },
  { id: "sticker_catsad", label: "😿" },
];

// Fallback sender colours: each is at least 4.5:1 on the white list row.
const textColors = [
  "#AB5741",
  "#B24E69",
  "#996133",
  "#3A7E6F",
  "#3F6596",
  "#6A4BA6",
  "#B03E54",
  "#8A6947",
  "#2C747C",
  "#3B7992",
];

// Same name, same colour on every launch and every phone: the colour comes from a hash of the name, not from chance.
function getColorForSender(sender: string) {
  const name = sender.replace(/^—\s*/, "").trim().toLowerCase();
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return textColors[h % textColors.length]!;
}

export { THEMES, STICKERS, getColorForSender };
