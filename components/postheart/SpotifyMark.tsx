import React from "react";
import { Image, ImageStyle, StyleProp } from "react-native";

const BLACK = require("../../assets/images/spotify-icon-black.png");
const WHITE = require("../../assets/images/spotify-icon-white.png");

export const isDark = (hex: string) => {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 < 0.5;
};

// D-17: the smaller mark for list-sized rows (history rows and the compact current-note strip).
export const SMALL_MARK = { width: 18, height: 17 };

// Spotify's guidelines: attribute its content with the official icon (black on light backgrounds,
// white on dark), at least 21 px.
export default function SpotifyMark({ bg, style }: { bg: string; style?: StyleProp<ImageStyle> }) {
  return (
    <Image
      source={isDark(bg) ? WHITE : BLACK}
      style={[{ width: 22, height: 21 }, style]}
      resizeMode="contain"
      accessibilityLabel="Spotify"
    />
  );
}
