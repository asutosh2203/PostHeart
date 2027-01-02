import { Kalam_400Regular, Kalam_700Bold } from "@expo-google-fonts/kalam";
import { Nunito_400Regular, Nunito_700Bold, Nunito_800ExtraBold } from "@expo-google-fonts/nunito";
import { useFonts } from "expo-font";
import { Redirect } from "expo-router";
import React, { useState } from "react";
import { NativeModules, Pressable, Text, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Composer, { Tray } from "@/components/postheart/Composer";
import History, { HistoryItem } from "@/components/postheart/History";
import NoteHero, { LiveNote } from "@/components/postheart/NoteHero";
import NoteSheet from "@/components/postheart/NoteSheet";
import { DUMMY_SONGS, Song, songFields } from "@/components/postheart/songs";
import { BG, FONT, getTheme, INK } from "@/components/postheart/tokens";
import { THEMES } from "@/utils/utils";

const { SharedStorage } = NativeModules;

// Development-only preview of the song UI with dummy data. Open it with postheart://dev-songs.
// Nothing here touches Firestore; "Push to widget" writes the same payload the home screen does.

const base = { content: null, sender: "— Bunny", time: "1:18 pm" };
const SCENARIOS: Record<string, LiveNote> = {
  "Note only": { ...base, type: "text", text: "Your eyes are prettier than the stars.", theme: "sprout", song: null },
  "Song only": { ...base, type: "song", text: "", theme: "bloom", song: DUMMY_SONGS[0]! },
  "Note + song": { ...base, type: "text", text: "Playing our song on repeat 🎶", theme: "picnic", song: DUMMY_SONGS[1]! },
  "Sticker": { ...base, type: "sticker", text: "Sent a sticker", content: "sticker_heart", theme: "sunset", song: null },
};

const toWidgetPayload = (n: LiveNote) => {
  const t = THEMES.find((x) => x.id === n.theme);
  return JSON.stringify({
    text: n.type === "song" ? "" : n.text,
    time: n.time,
    ts: Date.now(),
    sender: n.sender,
    type: n.type,
    theme: n.theme,
    content: n.content || "sticker_heart",
    panel: t?.panel,
    textColor: t?.text,
    ...songFields(n.type === "sticker" ? null : n.song),
  });
};

const histItem = (id: string, n: LiveNote, color: string) => ({
  id,
  ...n,
  color,
  timestamp: { toDate: () => new Date() },
});

export default function DevSongs() {
  const [fontsLoaded] = useFonts({ Kalam_400Regular, Kalam_700Bold, Nunito_400Regular, Nunito_700Bold, Nunito_800ExtraBold });
  const insets = useSafeAreaInsets();
  const [live, setLive] = useState<LiveNote>(SCENARIOS["Note + song"]!);
  const [showHistory, setShowHistory] = useState(false);
  const [sheetItem, setSheetItem] = useState<HistoryItem | null>(null);
  const [note, setNote] = useState("");
  const [sticker, setSticker] = useState<string | null>(null);
  const [song, setSong] = useState<Song | null>(null);
  const [tray, setTray] = useState<Tray>("none");
  const [theme, setTheme] = useState("");

  if (!__DEV__) return <Redirect href="/" />;
  if (!fontsLoaded) return null;

  const accent = getTheme(theme || live.theme)?.accent ?? "#6F9891";
  const send = () => {
    const hasText = note.trim() !== "";
    setLive({
      ...base,
      sender: "— You",
      time: "now",
      type: sticker ? "sticker" : hasText ? "text" : "song",
      text: sticker ? "Sent a sticker" : note.trim(),
      content: sticker,
      theme: theme || live.theme,
      song: sticker ? null : song, // a sticker never carries a song
    });
    setNote("");
    setSticker(null);
    setSong(null);
    setTheme("");
    setTray("none");
  };

  // Every sheet variant: mine = "— You". The resend of "fail" always fails; the others take about a second.
  const longSong: Song = { id: "dlong", name: "The Long Way Home Through the Rain (Acoustic Version, Remastered Anniversary Edition)", artists: "The Paper Lanterns, Mira Sol, Juniper Vale, The Quiet Harbour Collective", art: DUMMY_SONGS[0]!.art, url: DUMMY_SONGS[0]!.url };
  const mineBase = { ...base, sender: "— You" };
  const history: HistoryItem[] = [
    histItem("1", { ...mineBase, type: "text", text: "Saved you the last bit of chhena poda 💛", theme: "bunny", song: null }, "#C15572"),
    histItem("2", { ...mineBase, type: "text", text: "Picnic on Sunday? I'll bring the mangoes.", theme: "picnic", song: DUMMY_SONGS[1]! }, "#3A7E6F"),
    histItem("3", { ...mineBase, type: "sticker", text: "Sent a sticker", content: "sticker_heart", theme: "sunset", song: null }, "#C15572"),
    histItem("4", { ...mineBase, type: "song", text: "", theme: "bloom", song: DUMMY_SONGS[0]! }, "#6A4BA6"),
    histItem("5", { ...base, type: "text", text: "Reached home safe. Call you after dinner.", theme: "bunny", song: DUMMY_SONGS[2]! }, "#3F6596"),
    histItem("6", { ...mineBase, type: "text", text: "Goodnight, my favourite.", theme: "stars", song: DUMMY_SONGS[3]! }, "#C15572"),
    histItem("7", { ...mineBase, type: "text", text: "This one is us.", theme: "picnic", song: longSong }, "#3A7E6F"),
    histItem("fail", { ...mineBase, type: "text", text: "This resend always fails.", theme: "mountain", song: null }, "#C15572"),
  ];

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: BG }}>
      <View style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12), paddingHorizontal: 16 }}>
        <Text style={{ fontFamily: FONT.heavy, fontSize: 18, color: INK, marginBottom: 8 }}>Song UI preview (dummy data)</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
          {Object.keys(SCENARIOS).map((k) => (
            <Pressable key={k} onPress={() => setLive(SCENARIOS[k]!)} style={chip}>
              <Text style={chipText}>{k}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => setShowHistory((v) => !v)} style={[chip, { backgroundColor: "#E9E3DA" }]}>
            <Text style={chipText}>{showHistory ? "Show hero" : "Show history"}</Text>
          </Pressable>
          <Pressable onPress={() => SharedStorage.set(toWidgetPayload(live))} style={[chip, { backgroundColor: "#C9E2DD" }]}>
            <Text style={[chipText, { color: "#1F4A44" }]}>Push to widget</Text>
          </Pressable>
        </View>

        <View style={{ flex: 1 }}>
          {showHistory ? (
            <>
              <NoteHero note={live} compact />
              <History items={history} onOpen={setSheetItem} onEnd={() => {}} loadingMore={false} />
            </>
          ) : (
            <NoteHero note={live} />
          )}
        </View>

        <Composer
          value={note}
          onChange={setNote}
          onSend={send}
          accent={accent}
          tray={tray}
          setTray={setTray}
          theme={theme || live.theme}
          setTheme={setTheme}
          sticker={sticker}
          setSticker={setSticker}
          song={song}
          setSong={setSong}
          coupleCode="DEVDEV"
        />
      </View>
      <NoteSheet
        item={sheetItem}
        mine={sheetItem?.sender === "— You"}
        onClose={() => setSheetItem(null)}
        onResend={(i) => new Promise<void>((ok, no) => setTimeout(() => (i.id === "fail" ? no(new Error("preview")) : ok()), 1000))}
        onSent={() => {}}
      />
    </KeyboardAvoidingView>
  );
}

const chip = { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#DCD3C7" } as const;
const chipText = { fontFamily: FONT.bold, fontSize: 12, color: INK } as const;
