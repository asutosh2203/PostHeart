import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { THEME_ART, STICKER_ART } from "./art";
import { FONT, getTheme } from "./tokens";

export interface LiveNote {
  type: string;
  text: string;
  content: string | null;
  theme: string;
  sender: string;
  time: string;
}

const signature = (s: string) => (s ? `— ${s.replace(/^—\s*/, "")}` : "");

// The live note. Full = theme art over a solid text panel (same look as the widget). Compact = history header strip.
export default function NoteHero({
  note,
  compact,
  onPress,
}: {
  note: LiveNote;
  compact?: boolean;
  onPress?: () => void;
}) {
  const theme = getTheme(note.theme);
  const art = theme ? THEME_ART[theme.id] : undefined;
  const panel = theme?.panel ?? "#FFFFFF";
  const ink = theme?.text ?? "#2D3436";
  const sticker = note.type === "sticker" ? STICKER_ART[note.content ?? ""] : undefined;

  if (compact) {
    return (
      <Pressable onPress={onPress} style={[s.strip, { backgroundColor: panel }]} accessibilityLabel="Back to the live note">
        {art ? <Image source={art.thumb} style={s.thumb} /> : <View style={[s.thumb, { backgroundColor: theme?.art ?? "#EEE" }]} />}
        <View style={{ flex: 1 }}>
          {sticker ? (
            <Image source={sticker} style={{ width: 30, height: 30 }} />
          ) : (
            <Text numberOfLines={2} style={[s.stripText, { color: ink }]}>{note.text}</Text>
          )}
          <Text style={[s.meta, { color: ink, fontSize: 12 }]}>{signature(note.sender)}  ·  {note.time}</Text>
        </View>
        <Ionicons name="chevron-down" size={20} color={ink} style={{ opacity: 0.6 }} />
      </Pressable>
    );
  }

  return (
    <View>
      <View style={s.caption}>
        <View style={[s.dot, { backgroundColor: theme?.accent ?? "#E8567F" }]} />
        <Text style={s.captionText}>On the home screen now</Text>
      </View>
      <View style={[s.shadow, { backgroundColor: panel }]}>
        <View style={s.clip}>
          {art ? (
            <Image source={art.card} style={s.art} resizeMode="cover" />
          ) : (
            <View style={[s.art, { backgroundColor: theme?.art ?? "#F1EDE7" }]} />
          )}
          <View style={s.panel}>
            {sticker ? (
              <Image source={sticker} style={s.sticker} resizeMode="contain" />
            ) : (
              <Text style={[s.text, { color: ink }]}>{note.text}</Text>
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
  clip: { borderRadius: 27, overflow: "hidden" },
  art: { width: "100%", height: 210 },
  panel: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 18 },
  text: { fontFamily: FONT.note, fontSize: 30, lineHeight: 42 },
  sticker: { width: 110, height: 110, alignSelf: "center", marginVertical: 4 },
  rule: { height: 1, opacity: 0.12, marginTop: 16, marginBottom: 12 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sender: { fontFamily: FONT.heavy, fontSize: 14 },
  meta: { fontFamily: FONT.bold, fontSize: 13, opacity: 0.65 },
  strip: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 22 },
  thumb: { width: 52, height: 52, borderRadius: 14 },
  stripText: { fontFamily: FONT.note, fontSize: 17, lineHeight: 22 },
});
