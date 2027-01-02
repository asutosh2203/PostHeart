import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { THEMES, STICKERS } from "@/utils/utils";
import { THEME_ART, STICKER_ART } from "./art";
import SongTray from "./SongTray";
import { Song } from "./songs";
import SpotifyMark from "./SpotifyMark";
import { FONT, INK, MAX_NOTE, MUTED } from "./tokens";

export type Tray = "none" | "themes" | "stickers" | "songs";

// Pill composer pinned at the bottom. Palette and sticker buttons open a tray above it, one at a time.
export default function Composer(p: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  accent: string;
  tray: Tray;
  setTray: (t: Tray) => void;
  theme: string;
  setTheme: (id: string) => void;
  sticker: string | null;
  setSticker: (id: string | null) => void;
  song: Song | null;
  setSong: (s: Song | null) => void;
  coupleCode: string;
  onBlur?: () => void;
}) {
  const canSend = !!p.sticker || !!p.song || p.value.trim().length > 0;
  const toggle = (t: Tray) => p.setTray(p.tray === t ? "none" : t);
  const count = p.value.length;

  return (
    <View>
      {p.tray === "themes" && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.trayRow} style={s.tray}>
          {THEMES.map((t) => {
            const on = p.theme === t.id;
            return (
              <Pressable key={t.id} onPress={() => p.setTheme(t.id)} style={s.themeItem} accessibilityLabel={`${t.name} theme`} accessibilityState={{ selected: on }}>
                <View style={[s.themeThumb, on && { borderColor: p.accent }]}>
                  <Image source={THEME_ART[t.id]!.thumb} style={s.themeImg} />
                  {on && (
                    <View style={[s.tick, { backgroundColor: p.accent }]}>
                      <Ionicons name="checkmark" size={12} color="#fff" />
                    </View>
                  )}
                </View>
                <Text style={[s.themeLabel, on && { fontFamily: FONT.heavy, color: INK }]}>{t.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      {p.tray === "stickers" && (
        <View style={[s.tray, s.stickerRow]}>
          {STICKERS.map((st) => {
            const on = p.sticker === st.id;
            return (
              <Pressable key={st.id} onPress={() => { p.setSticker(on ? null : st.id); if (!on) p.setSong(null); }} style={[s.stickerBtn, on && { borderColor: p.accent }]} accessibilityLabel={st.id.replace("sticker_", "") + " sticker"}>
                <Image source={STICKER_ART[st.id]} style={{ width: 44, height: 44 }} resizeMode="contain" />
              </Pressable>
            );
          })}
        </View>
      )}

      {p.tray === "songs" && (
        <SongTray
          coupleCode={p.coupleCode}
          accent={p.accent}
          onPick={(song) => {
            p.setSong(song);
            p.setSticker(null);
            p.setTray("none");
          }}
        />
      )}
      {p.song && (
        <View style={s.songChip}>
          <Image source={{ uri: p.song.art }} style={s.songChipArt} />
          <SpotifyMark bg="#FFFFFF" />
          <Text numberOfLines={1} style={s.songChipText}>{p.song.name} · {p.song.artists}</Text>
          <Pressable hitSlop={10} onPress={() => p.setSong(null)} accessibilityLabel="Remove song">
            <Ionicons name="close" size={18} color={MUTED} />
          </Pressable>
        </View>
      )}

      <View style={s.bar}>
        <View style={s.pill}>
          <Pressable hitSlop={8} onPress={() => toggle("themes")} style={s.iconBtn} accessibilityLabel="Choose theme">
            <Ionicons name="color-palette-outline" size={22} color={p.tray === "themes" ? p.accent : MUTED} />
          </Pressable>
          <Pressable hitSlop={8} onPress={() => toggle("stickers")} style={s.iconBtn} accessibilityLabel="Send a sticker">
            <Ionicons name="happy-outline" size={22} color={p.tray === "stickers" || p.sticker ? p.accent : MUTED} />
          </Pressable>
          <Pressable hitSlop={8} onPress={() => toggle("songs")} style={s.iconBtn} accessibilityLabel="Tag a song">
            <Ionicons name="musical-notes-outline" size={22} color={p.tray === "songs" || p.song ? p.accent : MUTED} />
          </Pressable>
          {p.sticker ? (
            <View style={s.chip}>
              <Image source={STICKER_ART[p.sticker]} style={{ width: 28, height: 28 }} />
              <Text style={s.chipText}>Sticker</Text>
              <Pressable hitSlop={8} onPress={() => p.setSticker(null)} accessibilityLabel="Remove sticker">
                <Ionicons name="close" size={18} color={MUTED} />
              </Pressable>
            </View>
          ) : (
            <>
              <TextInput
                style={s.input}
                value={p.value}
                onChangeText={p.onChange}
                placeholder="Write a note"
                placeholderTextColor={MUTED}
                maxLength={MAX_NOTE}
                multiline
                onFocus={() => p.setTray("none")}
                onBlur={p.onBlur}
                selectionColor={p.accent}
              />
              {count >= 50 && <Text style={[s.count, count >= 65 && { color: "#C0392B" }]}>{count}/{MAX_NOTE}</Text>}
            </>
          )}
        </View>
        <Pressable onPress={p.onSend} disabled={!canSend} style={[s.send, { backgroundColor: p.accent, opacity: canSend ? 1 : 0.35 }]} accessibilityLabel="Send">
          <Ionicons name="arrow-up" size={22} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tray: { marginBottom: 10 },
  trayRow: { gap: 12, paddingHorizontal: 2 },
  themeItem: { width: 72, alignItems: "center" },
  themeThumb: { width: 64, height: 64, borderRadius: 18, borderWidth: 2.5, borderColor: "transparent", padding: 2 },
  themeImg: { width: 56, height: 56, borderRadius: 14 },
  tick: { position: "absolute", right: -4, top: -4, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#F4F0EA" },
  themeLabel: { fontFamily: FONT.bold, fontSize: 12, color: MUTED, marginTop: 6 },
  stickerRow: { flexDirection: "row", justifyContent: "space-between" },
  stickerBtn: { width: 56, height: 56, borderRadius: 16, borderWidth: 2.5, borderColor: "transparent", alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  bar: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  pill: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 26, paddingHorizontal: 8, gap: 2, borderWidth: 1, borderColor: "#DCD3C7", shadowColor: "#2A2118", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  iconBtn: { width: 34, height: 40, alignItems: "center", justifyContent: "center" },
  input: { flex: 1, fontFamily: FONT.note, fontSize: 17, color: INK, maxHeight: 64, paddingVertical: 8, paddingHorizontal: 6, textAlignVertical: "center" },
  count: { fontFamily: FONT.bold, fontSize: 11, color: MUTED, marginRight: 8 },
  chip: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 6 },
  chipText: { flex: 1, fontFamily: FONT.bold, fontSize: 14, color: INK },
  songChip: { flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", maxWidth: "100%", backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: "#DCD3C7", paddingVertical: 5, paddingLeft: 5, paddingRight: 10, marginBottom: 8 },
  songChipArt: { width: 28, height: 28, borderRadius: 4, backgroundColor: "#EDE7DD" },
  songChipText: { flexShrink: 1, fontFamily: FONT.bold, fontSize: 13, color: INK },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
});
