import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { THEME_ART, STICKER_ART } from "./art";
import { Song } from "./songs";
import SpotifyMark, { isDark, SMALL_MARK } from "./SpotifyMark";
import { ageFade, clockTime, dayLabel, FONT, getTheme, INK, MUTED, signature } from "./tokens";

export interface HistoryItem {
  id: string;
  type?: string;
  text?: string;
  content?: string | null;
  sender?: string;
  theme?: string;
  color?: string;
  song?: Song | null;
  timestamp?: any;
}

type Row =
  | { kind: "header"; key: string; label: string }
  | { kind: "note"; key: string; item: HistoryItem; date: Date; first: boolean; last: boolean };

const HINT_KEY = "longpress_hint_seen";
const HINT_INK = "#5F574F";

function NoteRow({ r, onOpen }: { r: Extract<Row, { kind: "note" }>; onOpen: (item: HistoryItem) => void }) {
  const { item, date } = r;
  const fill = useRef(new Animated.Value(0)).current;
  const theme = getTheme(item.theme);
  const art = theme ? THEME_ART[theme.id] : undefined;
  const fade = ageFade(date);
  const sticker = item.type === "sticker" ? STICKER_ART[item.content ?? ""] : undefined;
  // A near-white note colour (the dark theme) would vanish on the white row.
  const ink = theme && !isDark(theme.panel) ? theme.text : INK;
  const songOnly = !!item.song && item.type !== "sticker" && !item.text?.trim();
  const release = () => Animated.timing(fill, { toValue: 0, duration: 150, useNativeDriver: false }).start();
  const bg = fill.interpolate({ inputRange: [0, 1], outputRange: ["#FFFFFF", "#EDE7DD"] });

  return (
    <Pressable
      delayLongPress={350}
      onPressIn={() => fill.setValue(1)}
      onPressOut={release}
      onLongPress={() => onOpen(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.text?.trim() || item.song?.name || "Sticker"}, ${item.sender}, ${clockTime(date)}`}
      accessibilityHint="Press and hold for details"
    >
      <Animated.View style={[s.row, r.first && s.first, r.last ? s.last : s.line, { backgroundColor: bg }]}>
        <View style={{ opacity: fade.thumb }}>
          {art ? <Image source={art.thumb} style={s.thumb} /> : <View style={[s.thumb, { backgroundColor: "#EDE7DD" }]} />}
        </View>
        <View style={{ flex: 1, opacity: fade.text }}>
          {sticker ? (
            <Image source={sticker} style={{ width: 36, height: 36 }} />
          ) : item.text?.trim() ? (
            <Text numberOfLines={2} style={[s.text, { color: ink }]}>{item.text}</Text>
          ) : null}
          {item.song && item.type !== "sticker" && (
            <View style={s.songLine}>
              <SpotifyMark bg="#FFFFFF" style={SMALL_MARK} />
              <Text numberOfLines={1} style={[s.songName, { color: ink }]}>{item.song.name}</Text>
            </View>
          )}
          <Text style={[s.sender, songOnly && s.senderUnderSong, { color: theme?.accent ?? item.color ?? INK }]}>{signature(item.sender)}</Text>
        </View>
        <Text style={[s.time, { opacity: fade.text }]}>{clockTime(date)}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function History({
  items,
  onOpen,
  onEnd,
  loadingMore,
}: {
  items: HistoryItem[];
  onOpen: (item: HistoryItem) => void;
  onEnd: () => void;
  loadingMore: boolean;
}) {
  const [hint, setHint] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(HINT_KEY).then((v) => setHint(!v));
  }, []);
  const hideHint = () => {
    setHint(false);
    AsyncStorage.setItem(HINT_KEY, "1");
  };

  const rows = useMemo(() => {
    const out: Row[] = [];
    let last = "";
    for (const item of items) {
      const date: Date = item.timestamp?.toDate ? item.timestamp.toDate() : new Date();
      const label = dayLabel(date);
      if (label !== last) {
        out.push({ kind: "header", key: `h-${label}`, label });
        last = label;
      }
      out.push({ kind: "note", key: item.id, item, date, first: false, last: false });
    }
    // Each day is one white card: mark its first and last rows for the rounded corners and the hairlines.
    out.forEach((r, i) => {
      if (r.kind !== "note") return;
      r.first = out[i - 1]?.kind === "header";
      r.last = !out[i + 1] || out[i + 1]!.kind === "header";
    });
    return out;
  }, [items]);

  if (items.length === 0) {
    return (
      <View style={s.empty}>
        <Text style={s.emptyText}>Let&apos;s make history together</Text>
      </View>
    );
  }

  const open = (item: HistoryItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (hint) hideHint();
    onOpen(item);
  };

  return (
    <View style={{ flex: 1 }}>
      {hint && (
        <View style={s.hint}>
          <Text style={s.hintText}>Press and hold a note to open it</Text>
          <Pressable onPress={hideHint} accessibilityRole="button" accessibilityLabel="Dismiss hint" style={s.hintClose}>
            <Ionicons name="close" size={18} color={HINT_INK} />
          </Pressable>
        </View>
      )}
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        showsVerticalScrollIndicator={false}
        onEndReached={onEnd}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingBottom: 16 }}
        ListFooterComponent={loadingMore ? <Text style={s.more}>Loading more…</Text> : null}
        renderItem={({ item: r }) => (r.kind === "header" ? <Text style={s.header}>{r.label}</Text> : <NoteRow r={r} onOpen={open} />)}
      />
    </View>
  );
}

const s = StyleSheet.create({
  hint: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44, marginTop: 8, marginBottom: -10, marginLeft: 6 },
  hintText: { fontFamily: FONT.bold, fontSize: 13, lineHeight: 18, color: HINT_INK },
  hintClose: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  header: { fontFamily: FONT.heavy, fontSize: 12, letterSpacing: 1.2, color: MUTED, textTransform: "uppercase", marginTop: 18, marginBottom: 8, marginLeft: 6 },
  row: { flexDirection: "row", gap: 12, paddingVertical: 12, paddingHorizontal: 14, alignItems: "center" },
  first: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 16 },
  last: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingBottom: 16 },
  line: { borderBottomWidth: 1, borderBottomColor: "#DCD3C7" },
  thumb: { width: 52, height: 52, borderRadius: 14 },
  songLine: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  songName: { flexShrink: 1, fontFamily: FONT.bold, fontSize: 13 },
  sender: { fontFamily: FONT.bold, fontSize: 11, marginTop: 2, opacity: 0.8 },
  senderUnderSong: { marginTop: 6 },
  time: { fontFamily: FONT.body, fontSize: 12, color: MUTED, alignSelf: "flex-start", marginTop: 4 },
  text: { fontFamily: FONT.note, fontSize: 17, lineHeight: 22 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { fontFamily: FONT.note, fontSize: 22, color: MUTED },
  more: { textAlign: "center", color: MUTED, fontFamily: FONT.body, paddingVertical: 12 },
});
