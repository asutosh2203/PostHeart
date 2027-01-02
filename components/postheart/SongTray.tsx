import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { searchSongs, Song } from "./songs";
import SpotifyMark from "./SpotifyMark";
import { FONT, INK, MUTED } from "./tokens";

// Song search shown above the composer pill. Debounced; stale responses are ignored.
export default function SongTray({
  coupleCode,
  accent,
  onPick,
}: {
  coupleCode: string;
  accent: string;
  onPick: (song: Song) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const latest = useRef(0);

  useEffect(() => {
    const q = query.trim();
    const id = ++latest.current;
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      setError(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const tracks = await searchSongs(q, coupleCode);
        if (id !== latest.current) return;
        setResults(tracks);
        setError(false);
      } catch {
        if (id === latest.current) setError(true);
      } finally {
        if (id === latest.current) setLoading(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, coupleCode]);

  const searched = query.trim().length >= 2;

  return (
    <View style={s.card}>
      <View style={s.searchRow}>
        <Ionicons name="search" size={18} color={MUTED} />
        <TextInput
          style={s.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Search for a song"
          placeholderTextColor={MUTED}
          autoCorrect={false}
          autoFocus
          maxLength={100}
          selectionColor={accent}
          returnKeyType="search"
        />
        {loading ? <ActivityIndicator size="small" color={accent} /> : null}
        <SpotifyMark bg="#FFFFFF" />
      </View>
      <ScrollView style={s.list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {results.map((t) => (
          <Pressable key={t.id} onPress={() => onPick(t)} style={s.row} accessibilityLabel={`${t.name} by ${t.artists}`}>
            <Image source={{ uri: t.art }} style={s.art} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={s.title}>{t.name}</Text>
              <Text numberOfLines={1} style={s.artist}>{t.artists}</Text>
            </View>
          </Pressable>
        ))}
        {!loading && !error && searched && results.length === 0 ? <Text style={s.hint}>No songs found</Text> : null}
        {error ? <Text style={s.hint}>Couldn&apos;t search right now. Check your connection.</Text> : null}
        {!searched ? <Text style={s.hint}>Type a song or artist</Text> : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 22, borderWidth: 1, borderColor: "#DCD3C7", marginBottom: 10, paddingTop: 4, overflow: "hidden" },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, height: 46, borderBottomWidth: 1, borderBottomColor: "#EFE9E1" },
  input: { flex: 1, fontFamily: FONT.body, fontSize: 16, color: INK, paddingVertical: 0 },
  list: { maxHeight: 232 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 8 },
  art: { width: 44, height: 44, borderRadius: 4, backgroundColor: "#EDE7DD" },
  title: { fontFamily: FONT.bold, fontSize: 15, color: INK },
  artist: { fontFamily: FONT.body, fontSize: 13, color: MUTED, marginTop: 1 },
  hint: { fontFamily: FONT.body, fontSize: 13, color: MUTED, textAlign: "center", paddingVertical: 18 },
});
