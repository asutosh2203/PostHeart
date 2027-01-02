import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { THEME_ART, STICKER_ART } from "./art";
import { Song } from "./songs";
import SpotifyMark, { SMALL_MARK } from "./SpotifyMark";
import { BRAND, FONT, getTheme, signature } from "./tokens";

export interface LiveNote {
  type: string;
  text: string;
  content: string | null;
  theme: string;
  sender: string;
  time: string;
  song?: Song | null;
}

export const openSong = (song: Song) => Linking.openURL(song.url).catch(() => {});


// The live note. Full = theme art over a solid text panel (same look as the widget). Compact = history header strip.
export default function NoteHero({
  note,
  compact,
  tight,
  onPress,
}: {
  note: LiveNote;
  compact?: boolean;
  tight?: boolean; // keyboard open: keep the art large and shrink the text instead
  onPress?: () => void;
}) {
  const theme = getTheme(note.theme);
  const art = theme ? THEME_ART[theme.id] : undefined;
  const panel = theme?.panel ?? "#FFFFFF";
  const ink = theme?.text ?? "#2D3436";
  const sticker = note.type === "sticker" ? STICKER_ART[note.content ?? ""] : undefined;
  const song = note.type === "sticker" ? null : note.song ?? null;
  const songOnly = !!song && !note.text.trim();

  if (compact) {
    return (
      <Pressable onPress={onPress} style={[s.strip, { backgroundColor: panel }]} accessibilityLabel="Back to the live note">
        {art ? <Image source={art.thumb} style={s.thumb} /> : <View style={[s.thumb, { backgroundColor: theme?.art ?? "#EEE" }]} />}
        <View style={{ flex: 1 }}>
          {sticker ? (
            <Image source={sticker} style={{ width: 30, height: 30 }} />
          ) : songOnly ? null : (
            <Text numberOfLines={2} style={[s.stripText, { color: ink }]}>{note.text}</Text>
          )}
          {song && (
            <View style={s.miniSong}>
              <SpotifyMark bg={panel} style={SMALL_MARK} />
              <Text numberOfLines={1} style={[s.miniSongText, { color: ink }]}>{song.name}</Text>
            </View>
          )}
          <Text style={[s.meta, { color: ink, fontSize: 12 }, songOnly && { marginTop: 6 }]}>{signature(note.sender)}  ·  {note.time}</Text>
        </View>
        <Ionicons name="chevron-down" size={20} color={ink} style={{ opacity: 0.6 }} />
      </Pressable>
    );
  }

  return (
    <View style={{ flexShrink: 1 }}>
      {!tight && <View style={s.caption}>
        <View style={[s.dot, { backgroundColor: theme?.accent ?? BRAND }]} />
        <Text style={s.captionText}>On the home screen now</Text>
      </View>}
      <View style={[s.shadow, { backgroundColor: panel, flexShrink: 1 }]}>
        <View style={s.clip}>
          {art ? (
            <Image source={art.card} style={[s.art, tight && s.artTight]} resizeMode="cover" />
          ) : (
            <View style={[s.art, tight && s.artTight, { backgroundColor: theme?.art ?? "#F1EDE7" }]} />
          )}
          <View style={[s.panel, tight && s.panelTight]}>
            {sticker ? (
              <Image source={sticker} style={s.sticker} resizeMode="contain" />
            ) : songOnly ? (
              <Pressable onPress={() => openSong(song!)} style={s.songBig} accessibilityLabel={`Open ${song!.name} in Spotify`}>
                <Image source={{ uri: song!.art }} style={[s.songBigArt, tight && { width: 64, height: 64 }]} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={2} style={[s.songBigTitle, { color: ink }]}>{song!.name}</Text>
                  <Text numberOfLines={1} style={[s.songBigArtist, { color: ink }]}>{song!.artists}</Text>
                </View>
                <SpotifyMark bg={panel} />
              </Pressable>
            ) : (
              <Text style={[s.text, tight && s.textTight, { color: ink }]}>{note.text}</Text>
            )}
            {song && !songOnly && !tight && (
              <Pressable onPress={() => openSong(song)} style={s.songStrip} accessibilityLabel={`Open ${song.name} in Spotify`}>
                <Image source={{ uri: song.art }} style={s.songStripArt} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[s.songStripTitle, { color: ink }]}>{song.name}</Text>
                  <Text numberOfLines={1} style={[s.songStripArtist, { color: ink }]}>{song.artists}</Text>
                </View>
                <SpotifyMark bg={panel} />
              </Pressable>
            )}
            <View style={[s.rule, { backgroundColor: ink }]} />
            <View style={s.footer}>
              <Text style={[s.sender, { color: theme?.accent ?? ink }]}>{signature(note.sender)}</Text>
              <Text style={[s.meta, { color: ink }]}>{note.time}</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  caption: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10, marginLeft: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  captionText: { fontFamily: FONT.bold, fontSize: 12, letterSpacing: 0.8, color: "#6B7074", textTransform: "uppercase" },
  // The shadow sits on an outer view; the inner one clips the art to the rounded corners.
  shadow: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.07)",
    shadowColor: "#2A2118",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  // The art gives up height first (e.g. when the keyboard is open); the text panel never shrinks.
  clip: { borderRadius: 27, overflow: "hidden", flexShrink: 1 },
  art: { width: "100%", height: 210, flexShrink: 1, minHeight: 56 },
  artTight: { height: 150, minHeight: 130 },
  panelTight: { paddingTop: 12, paddingBottom: 12 },
  textTight: { fontSize: 21, lineHeight: 28 },
  panel: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 18 },
  text: { fontFamily: FONT.note, fontSize: 30, lineHeight: 42 },
  sticker: { width: 110, height: 110, alignSelf: "center", marginVertical: 4 },
  rule: { height: 1, opacity: 0.12, marginTop: 16, marginBottom: 12 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sender: { fontFamily: FONT.heavy, fontSize: 14 },
  meta: { fontFamily: FONT.bold, fontSize: 13, opacity: 0.65 },
  songStrip: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14, padding: 8, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.05)" },
  songStripArt: { width: 38, height: 38, borderRadius: 4, backgroundColor: "rgba(0,0,0,0.08)" },
  songStripTitle: { fontFamily: FONT.bold, fontSize: 14 },
  songStripArtist: { fontFamily: FONT.body, fontSize: 12, opacity: 0.7, marginTop: 1 },
  songBig: { flexDirection: "row", alignItems: "center", gap: 14 },
  songBigArt: { width: 92, height: 92, borderRadius: 4, backgroundColor: "rgba(0,0,0,0.08)" },
  songBigTitle: { fontFamily: FONT.heavy, fontSize: 20, lineHeight: 26 },
  songBigArtist: { fontFamily: FONT.body, fontSize: 14, opacity: 0.7, marginTop: 2 },
  miniSong: { flexDirection: "row", alignItems: "center", gap: 5 },
  miniSongText: { flexShrink: 1, fontFamily: FONT.bold, fontSize: 13 },
  strip: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 22 },
  thumb: { width: 52, height: 52, borderRadius: 14 },
  stripText: { fontFamily: FONT.note, fontSize: 17, lineHeight: 22 },
});
