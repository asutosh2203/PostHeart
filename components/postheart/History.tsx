import React, { useMemo } from "react";
import { FlatList, Image, StyleSheet, Text, View } from "react-native";
import { THEME_ART, STICKER_ART } from "./art";
import { Song } from "./songs";
import SpotifyMark from "./SpotifyMark";
import { ageFade, clockTime, dayLabel, FONT, getTheme, INK, MUTED } from "./tokens";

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

export default function History({
  items,
  onEnd,
  loadingMore,
}: {
  items: HistoryItem[];
  onEnd: () => void;
  loadingMore: boolean;
}) {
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

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => r.key}
      showsVerticalScrollIndicator={false}
      onEndReached={onEnd}
      onEndReachedThreshold={0.5}
      contentContainerStyle={{ paddingBottom: 16 }}
      ListFooterComponent={loadingMore ? <Text style={s.more}>Loading more…</Text> : null}
      renderItem={({ item: r }) => {
        if (r.kind === "header") return <Text style={s.header}>{r.label}</Text>;
        const { item, date } = r;
        const theme = getTheme(item.theme);
        const art = theme ? THEME_ART[theme.id] : undefined;
        const fade = ageFade(date);
        const sticker = item.type === "sticker" ? STICKER_ART[item.content ?? ""] : undefined;
        return (
          <View style={[s.row, r.first && s.first, r.last ? s.last : s.line]}>
            <View style={{ opacity: fade.thumb }}>
              {art ? <Image source={art.thumb} style={s.thumb} /> : <View style={[s.thumb, { backgroundColor: "#EDE7DD" }]} />}
            </View>
            <View style={[s.bullet, { backgroundColor: theme?.accent ?? item.color ?? MUTED, opacity: fade.thumb }]} />
            <View style={{ flex: 1, opacity: fade.text }}>
              {sticker ? (
                <Image source={sticker} style={{ width: 36, height: 36 }} />
              ) : item.text?.trim() ? (
                <Text numberOfLines={2} style={[s.text, { color: theme?.text ?? INK }]}>{item.text}</Text>
              ) : null}
              {item.song && item.type !== "sticker" && (
                <View style={s.songLine}>
                  <SpotifyMark bg={theme?.panel ?? "#FFFFFF"} />
                  <Text numberOfLines={1} style={[s.songName, { color: theme?.text ?? INK }]}>{item.song.name}</Text>
                </View>
              )}
              <Text style={[s.sender, { color: theme?.accent ?? item.color ?? INK }]}>{item.sender}</Text>
            </View>
            <Text style={[s.time, { opacity: fade.text }]}>{clockTime(date)}</Text>
          </View>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  header: { fontFamily: FONT.heavy, fontSize: 12, letterSpacing: 1.2, color: MUTED, textTransform: "uppercase", marginTop: 18, marginBottom: 8, marginLeft: 6 },
  row: { flexDirection: "row", gap: 12, paddingVertical: 12, paddingHorizontal: 14, alignItems: "center", backgroundColor: "#fff" },
  first: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 16 },
  last: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingBottom: 16 },
  line: { borderBottomWidth: 1, borderBottomColor: "#DCD3C7" },
  thumb: { width: 52, height: 52, borderRadius: 14 },
  bullet: { width: 8, height: 8, borderRadius: 4 },
  songLine: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  songName: { flexShrink: 1, fontFamily: FONT.bold, fontSize: 13 },
  sender: { fontFamily: FONT.bold, fontSize: 11, marginTop: 2, opacity: 0.8 },
  time: { fontFamily: FONT.body, fontSize: 12, color: MUTED, alignSelf: "flex-start", marginTop: 4 },
  text: { fontFamily: FONT.note, fontSize: 17, lineHeight: 22 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { fontFamily: FONT.note, fontSize: 22, color: MUTED },
  more: { textAlign: "center", color: MUTED, fontFamily: FONT.body, paddingVertical: 12 },
});
