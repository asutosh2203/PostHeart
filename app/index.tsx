import { Ionicons } from "@expo/vector-icons";
import {
  Kalam_400Regular,
  Kalam_700Bold,
} from "@expo-google-fonts/kalam";
import {
  Nunito_400Regular,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from "@expo-google-fonts/nunito";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  collection,
  doc,
  deleteField,
  FieldPath,
  FieldValue,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "@react-native-firebase/firestore";
import messaging from "@react-native-firebase/messaging";
import { useFonts } from "expo-font";
import { Redirect, router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  LayoutAnimation,
  NativeModules,
  PanResponder,
  Platform,
  Pressable,
  Text,
  UIManager,
  View,
} from "react-native";
import { KeyboardAvoidingView, useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
const { SharedStorage } = NativeModules;

import AccountSheet from "@/components/postheart/AccountSheet";
import Composer, { Tray } from "@/components/postheart/Composer";
import History, { HistoryItem } from "@/components/postheart/History";
import NoteHero from "@/components/postheart/NoteHero";
import NoteSheet from "@/components/postheart/NoteSheet";
import { Song, songFields } from "@/components/postheart/songs";
import { BG, BRAND, carryThemes, FONT, getTheme, INK, MUTED } from "@/components/postheart/tokens";
import { THEMES, getColorForSender } from "@/utils/utils";

interface Payload {
  text?: string;
  type: string;
  sender: string;
  theme?: string;
  content?: string | null;
  song?: Song | FieldValue;
  timestamp: FieldValue;
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

// Today: "HH:mm". Earlier day: "DD MMM, HH:mm".
const formatNoteTime = (d: Date) => {
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (sameDay(d, new Date())) return time;
  const day = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  return `${day}, ${time}`;
};

const PAGE = 30; // history notes per page; the newest doc is the live note, so we fetch one extra

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function HomeScreen() {
  const [fontsLoaded, fontError] = useFonts({
    Kalam_400Regular,
    Kalam_700Bold,
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  const insets = useSafeAreaInsets();
  const kbOpen = useKeyboardState((k) => k.isVisible);

  // Touching anything outside the composer drops focus from the text box and closes any open tray.
  const dismiss = () => {
    Keyboard.dismiss();
    setTray("none");
  };

  const [note, setNote] = useState("");
  const [myName, setMyName] = useState("");
  const [liveMessage, setLiveMessage] = useState({
    type: "text",
    text: "Syncing...",
    content: null as string | null,
    theme: "light",
    time: "",
    sender: "",
    song: null as Song | null,
  });
  const [theme, setTheme] = useState(""); // theme picked for the next note; "" keeps the current one

  const [coupleCode, setCoupleCode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedSticker, setSelectedSticker] = useState<string | null>(null);
  const [song, setSong] = useState<Song | null>(null);
  const [tray, setTray] = useState<Tray>("none");

  const [history, setHistory] = useState<any[]>([]);
  const [histLimit, setHistLimit] = useState(PAGE + 1);
  const [histLoading, setHistLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [accountOpen, setAccountOpen] = useState(false);
  const [sheetItem, setSheetItem] = useState<HistoryItem | null>(null); // the note opened by a long-press (the item itself, so list updates cannot change it)
  const noteUnsub = useRef<(() => void) | null>(null);
  const histUnsub = useRef<(() => void) | null>(null);

  const db = getFirestore();

  const goHistory = (open: boolean) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowHistory(open);
  };

  // Swipe up on the hero opens history; swipe down on the strip closes it.
  const swipe = useRef({ open: goHistory });
  swipe.current.open = goHistory;
  const heroPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 14 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderRelease: (_, g) => {
          if (g.dy < -40) swipe.current.open(true);
        },
      }),
    []
  );
  const stripPan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 14 && g.dy > Math.abs(g.dx),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 40) swipe.current.open(false);
        },
      }),
    []
  );

  // 1. CHECK LOGIN STATUS ON STARTUP
  useFocusEffect(
    useCallback(() => {
      const checkLogin = async () => {
        setIsLoading(true);
        try {
          const values = await AsyncStorage.multiGet(["couple_code", "user_name"]);
          const savedCode = values[0]![1];
          const savedName = values[1]![1];
          if (savedCode) setCoupleCode(savedCode);
          if (savedName) setMyName(savedName);
        } catch (e) {
          console.error("Storage error", e);
        } finally {
          setIsLoading(false);
        }
      };
      checkLogin();
    }, [])
  );

  // 2. LISTEN TO FIREBASE (Only if logged in)
  useEffect(() => {
    if (!coupleCode) return;

    const noteRef = doc(db, "couples", coupleCode);

    const unsubscribe = onSnapshot(noteRef, (documentSnapshot) => {
      if (documentSnapshot.exists()) {
        const data = documentSnapshot.data();

        let timeString = "Just now";
        if (data?.timestamp) {
          timeString = formatNoteTime(data.timestamp.toDate());
        }

        setLiveMessage({
          type: data?.type || "text",
          text: data?.type === "song" ? "" : data?.text || "Welcome!",
          content: data?.content || null,
          theme: data?.theme || "light",
          time: timeString,
          sender: data?.sender,
          song: data?.type === "sticker" ? null : data?.song ?? null,
        });

        const payload = JSON.stringify({
          text: data?.type === "song" ? "" : data?.text || "Welcome!",
          time: timeString,
          ts: data?.timestamp?.toMillis?.() ?? null, // widget formats date vs time itself
          sender: data?.sender || "",
          type: data?.type,
          theme: data?.theme || "light",
          content: data?.content || "sticker_heart",
          // Widget has no theme table of its own: it reads these colours from the payload.
          panel: THEMES.find((t) => t.id === data?.theme)?.panel,
          textColor: THEMES.find((t) => t.id === data?.theme)?.text,
          ...songFields(data?.type === "sticker" ? null : data?.song),
        });

        SharedStorage.set(payload);
      }
    });

    noteUnsub.current = unsubscribe;
    return () => unsubscribe();
  }, [coupleCode]);

  // 3. LISTEN TO FIREBASE FOR HISTORY (grows by PAGE as the list is scrolled to the end)
  useEffect(() => {
    if (!coupleCode) return;

    const historyRef = collection(db, "couples", coupleCode, "history");
    const q = query(historyRef, orderBy("timestamp", "desc"), limit(histLimit));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshot) {
        setHasMore(snapshot.docs.length >= histLimit);
        // The newest doc is the live note, which the hero already shows.
        const rows = snapshot.docs.slice(1).map((d: any) => {
          const item = { id: d.id, ...d.data() };
          return { ...item, color: getColorForSender(item.sender) };
        });
        setHistory(carryThemes(rows));
        setHistLoading(false);
      }
    });

    histUnsub.current = unsubscribe;
    return () => unsubscribe();
  }, [coupleCode, histLimit]);

  // 4. SETUP NOTIFICATIONS
  useEffect(() => {
    const setupNotifications = async () => {
      if (!coupleCode || !myName) return;

      try {
        const authStatus = await messaging().requestPermission();
        const enabled =
          authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        if (enabled) {
          const token = await messaging().getToken();
          const noteRef = doc(db, "couples", coupleCode);

          // Name is the key, so a new phone replaces YOUR token. merge keeps the note.
          await setDoc(noteRef, { tokens: { [myName]: token } }, { merge: true });
          console.log("Token saved to database!");
        }
      } catch (error) {
        console.error("Notification setup failed:", error);
      }
    };

    setupNotifications();
  }, [coupleCode, myName]);

  const SENDER = `— ${myName}`;

  // Remove this phone's token from the couple doc. Only the token we own: a partner (or a second
  // phone) with the same name keeps theirs. FieldPath keeps names containing dots intact.
  const removeToken = async (code: string, name: string) => {
    const token = await messaging().getToken();
    if (name) {
      const ref = doc(db, "couples", code);
      const snap = await getDoc(ref);
      if (snap.data()?.tokens?.[name] === token) {
        await updateDoc(ref, new FieldPath("tokens", name), deleteField());
      }
    }
    await messaging().deleteToken();
  };

  const logout = async () => {
    // 1. Stop the live listeners first, or removing the token echoes the old note back to the widget.
    noteUnsub.current?.();
    histUnsub.current?.();
    // 2-3. Drop the token, but never let being offline hang the log out (writes wait for the server).
    try {
      if (coupleCode) {
        await Promise.race([
          removeToken(coupleCode, myName),
          new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 3000)),
        ]);
      }
    } catch (e) {
      console.log("Token cleanup skipped:", e);
    }
    // 4-5. Forget the couple, blank the widget ("Waiting for note...").
    await AsyncStorage.multiRemove(["couple_code", "user_name"]);
    SharedStorage.set("{}");
    // 6. Leave, and reset state so nothing from the old code survives.
    router.replace("/setup");
    setAccountOpen(false);
    setCoupleCode(null);
    setMyName("");
    setHistory([]);
    setHistLimit(PAGE + 1);
    setShowHistory(false);
  };

  const openAccount = () => {
    dismiss();
    setAccountOpen(true);
  };

  // One write path for every new post (Send and Send again). One batch: the live note and its history entry land together or not at all.
  const publish = async (code: string, payload: Payload, tagged: Song | null) => {
    if (tagged) payload.song = tagged;
    const batch = writeBatch(db);
    // The note doc is merged, so a post without a song must clear the previous one.
    batch.set(doc(db, "couples", code), tagged ? payload : { ...payload, song: deleteField() }, { merge: true });
    batch.set(doc(collection(db, "couples", code, "history")), payload);
    await batch.commit();
  };

  // D-22: send one of your own old notes again as a new post. Throws on failure so the sheet can show it.
  const handleResend = async (item: HistoryItem) => {
    const isSticker = item.type === "sticker";
    const tagged = !isSticker && item.song ? item.song : null;
    const text = item.text ?? "";
    if (!coupleCode || item.sender !== SENDER) throw new Error("not your note");
    if (!isSticker && !text.trim() && !tagged) throw new Error("empty note"); // a post is a note, a song, or both: never neither
    // Offline, a write never resolves: it queues and lands later, so "Try again" would post twice. Prove the server answers first.
    await Promise.race([
      getDocFromServer(doc(db, "couples", coupleCode)),
      new Promise((_, reject) => setTimeout(() => reject(new Error("offline")), 5000)),
    ]);
    const payload: Payload = {
      type: isSticker ? "sticker" : text.trim() ? "text" : "song",
      sender: SENDER,
      timestamp: serverTimestamp(),
      text,
    };
    if (isSticker) payload.content = item.content;
    if (item.theme) payload.theme = item.theme;
    await publish(coupleCode, payload, tagged);
  };

  const openNote = (item: HistoryItem) => {
    dismiss();
    setSheetItem(item);
  };

  const handleSend = async () => {
    if (!coupleCode) return;

    const isSticker = !!selectedSticker;
    const hasText = note.trim() !== "";
    if (!isSticker && !hasText && !song) return; // a post is a note, a song, or both: never neither

    try {
      const payload: Payload = {
        type: isSticker ? "sticker" : hasText ? "text" : "song",
        sender: SENDER,
        timestamp: serverTimestamp(),
      };

      if (isSticker) {
        payload.content = selectedSticker;
        payload.text = "Sent a sticker";
      } else {
        payload.text = note.trim();
      }

      if (theme !== "") {
        payload.theme = theme;
      }

      await publish(coupleCode, payload, !isSticker && song ? song : null); // stickers never carry a song

      setNote("");
      setSelectedSticker(null);
      setSong(null);
      setTheme("");
      setTray("none");
      if (showHistory) goHistory(false);
    } catch (e) {
      console.error("Cloud Error:", e);
      alert("Failed to send note");
    }
  };

  if (isLoading || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: BG }}>
        <ActivityIndicator size="large" color={BRAND} />
      </View>
    );
  }

  if (!coupleCode) {
    return <Redirect href="/setup" />;
  }

  const accent = getTheme(theme || liveMessage.theme)?.accent ?? BRAND;

  return (
    // keyboard-controller reads the real IME insets, which RN's own events get wrong under edge-to-edge on Android 15.
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: BG }}>
      <View style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12), paddingHorizontal: 16 }}>
        <View onTouchStart={dismiss} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <Text style={{ fontFamily: FONT.heavy, fontSize: 24, color: INK }}>PostHeart</Text>
          <Pressable
            onPress={openAccount}
            accessibilityRole="button"
            accessibilityLabel="Your code and account"
            style={{ height: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: 22, backgroundColor: "#fff", borderWidth: 1, borderColor: "#E3DBD0" }}
          >
            <Text style={{ fontFamily: FONT.bold, fontSize: 12, letterSpacing: 1.5, color: MUTED }}>{coupleCode}</Text>
            <Ionicons name="chevron-down" size={14} color={MUTED} />
          </Pressable>
        </View>

        {showHistory ? (
          <View style={{ flex: 1 }} onTouchStart={dismiss}>
            <View {...stripPan.panHandlers}>
              <NoteHero note={liveMessage} compact onPress={() => goHistory(false)} />
            </View>
            <View style={{ flex: 1 }}>
              <History
                items={history}
                onOpen={openNote}
                loadingMore={histLoading}
                onEnd={() => {
                  if (hasMore && !histLoading) {
                    setHistLoading(true);
                    setHistLimit((l) => l + PAGE);
                  }
                }}
              />
            </View>
          </View>
        ) : (
          <View style={{ flex: 1, justifyContent: "center" }} onTouchStart={dismiss} {...heroPan.panHandlers}>
            <NoteHero note={liveMessage} tight={kbOpen} />
            {!kbOpen && <Pressable onPress={() => goHistory(true)} style={{ alignItems: "center", paddingVertical: 12, marginTop: 8 }} accessibilityLabel="Show earlier notes">
              <Ionicons name="chevron-up" size={20} color={MUTED} />
              <Text style={{ fontFamily: FONT.bold, fontSize: 12, color: MUTED }}>Earlier notes</Text>
            </Pressable>}
          </View>
        )}

        <Composer
          value={note}
          onChange={setNote}
          onSend={handleSend}
          accent={accent}
          tray={tray}
          setTray={setTray}
          theme={theme || liveMessage.theme}
          setTheme={setTheme}
          sticker={selectedSticker}
          setSticker={setSelectedSticker}
          song={song}
          setSong={setSong}
          coupleCode={coupleCode}
        />
      </View>
      <NoteSheet
        item={sheetItem}
        mine={sheetItem?.sender === SENDER}
        onClose={() => setSheetItem(null)}
        onResend={handleResend}
        onSent={() => goHistory(false)}
      />
      <AccountSheet visible={accountOpen} code={coupleCode} name={myName} onClose={() => setAccountOpen(false)} onLogout={logout} />
    </KeyboardAvoidingView>
  );
}
