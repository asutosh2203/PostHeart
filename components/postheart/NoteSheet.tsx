import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { STICKER_ART, THEME_ART } from "./art";
import { HistoryItem } from "./History";
import { openSong } from "./NoteHero";
import SpotifyMark, { isDark } from "./SpotifyMark";
import { BRAND, FONT, fullWhen, getTheme, INK } from "./tokens";

type Phase = "idle" | "sending" | "sent" | "failed";

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
// RN does not scale line heights with the system font size, so do it here.
const lh = (n: number) => Math.round(n * Math.max(1, PixelRatio.getFontScale()));
const signature = (s?: string) => (s ? `— ${s.replace(/^—\s*/, "")}` : "");

// D-22: long-press a history row to open its details. Your own notes get "Send again".
export default function NoteSheet({
  item,
  mine,
  onClose,
  onResend,
  onSent,
}: {
  item: HistoryItem | null;
  mine: boolean;
  onClose: () => void;
  onResend: (item: HistoryItem) => Promise<void>;
  onSent: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  const ty = useRef(new Animated.Value(H)).current;
  const [phase, setPhase] = useState<Phase>("idle");
  const [slow, setSlow] = useState(false); // still pending after 8 s: the sheet may be closed, the write carries on
  const lock = useRef(false);
  const gen = useRef(0); // bumped on every open and close, so a late send result cannot touch a newer sheet
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const slowTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const canClose = useRef(true);
  canClose.current = phase === "idle" || phase === "failed" || (phase === "sending" && slow);

  const close = (after?: () => void) => {
    Animated.timing(ty, { toValue: H, duration: 180, useNativeDriver: true }).start(() => {
      onClose();
      after?.();
    });
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  const tryClose = () => canClose.current && close();

  useEffect(() => {
    if (!item) return;
    lock.current = false;
    setPhase("idle");
    setSlow(false);
    ty.setValue(H);
    Animated.timing(ty, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      gen.current++;
      timers.current.forEach(clearTimeout);
      timers.current = [];
      clearTimeout(slowTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);

  const pan = useMemo(() => {
    const back = () => Animated.spring(ty, { toValue: 0, useNativeDriver: true }).start();
    return PanResponder.create({
      // Claim on touch start: without it Android never negotiates the move inside a Modal.
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
      onPanResponderMove: (_, g) => canClose.current && g.dy > 0 && ty.setValue(g.dy),
      onPanResponderRelease: (_, g) => (canClose.current && g.dy > 80 ? closeRef.current() : back()),
      onPanResponderTerminate: back,
    });
  }, [ty]);

  const send = async () => {
    if (!item || lock.current) return;
    lock.current = true;
    const g = gen.current;
    setPhase("sending");
    setSlow(false);
    slowTimer.current = setTimeout(() => g === gen.current && setSlow(true), 8000);
    try {
      await onResend(item);
      if (g !== gen.current) return;
      clearTimeout(slowTimer.current);
      setPhase("sent");
      timers.current.push(setTimeout(() => closeRef.current(onSent), 900));
    } catch {
      if (g !== gen.current) return;
      clearTimeout(slowTimer.current);
      lock.current = false;
      setPhase("failed");
    }
  };

  const theme = getTheme(item?.theme);
  const dark = theme ? isDark(theme.panel) : false;
  const panel = theme?.panel ?? "#FFFFFF";
  const ink = theme?.text ?? INK;
  const accent = dark ? ink : (theme?.accent ?? BRAND);
  const btnBg = dark ? ink : accent;
  const btnFg = dark ? panel : "#FFFFFF";
  const art = theme ? THEME_ART[theme.id]?.card : undefined;

  const song = item && item.type !== "sticker" ? item.song : null;
  const sticker = item?.type === "sticker" ? STICKER_ART[item.content ?? ""] : undefined;
  const hasText = !!item?.text?.trim();
  const songOnly = !!song && !hasText;
  const date = item?.timestamp?.toDate ? item.timestamp.toDate() : new Date();
  const busy = phase === "sending" || phase === "sent";

  const cover = (size: number) =>
    song?.art ? (
      <Image source={{ uri: song.art }} style={{ width: size, height: size, borderRadius: 4 }} />
    ) : (
      <View style={{ width: size, height: size, borderRadius: 4, backgroundColor: hexA(ink, 0.1) }} />
    );
  const spotifyLabel = (
    <Text style={[s.play, { color: accent, marginTop: songOnly ? 8 : 4 }]}>PLAY ON SPOTIFY</Text>
  );

  return (
    <Modal visible={!!item} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={tryClose}>
      <View style={s.root}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(46,42,39,0.42)", opacity: ty.interpolate({ inputRange: [0, H], outputRange: [1, 0], extrapolate: "clamp" }) }]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={tryClose} accessibilityLabel="Close" />
        </Animated.View>

        {item && (
          <Animated.View
            accessibilityViewIsModal
            style={[s.sheet, { maxHeight: H - insets.top, backgroundColor: panel, transform: [{ translateY: ty }] }]}
          >
            <View {...pan.panHandlers} style={[s.art, !theme && s.artBare, { backgroundColor: theme?.art ?? "#F1EDE7" }]}>
              {art ? <Image source={art} style={s.artImage} resizeMode="cover" /> : null}
              <View style={[s.grabber, { backgroundColor: hexA(ink, 0.65) }]} />
            </View>

            <ScrollView style={s.scroll} contentContainerStyle={s.body} bounces={false}>
              {sticker ? (
                <Image source={sticker} style={s.sticker} resizeMode="contain" accessibilityLabel="Sticker" />
              ) : songOnly ? (
                <Pressable onPress={() => openSong(song!)} accessibilityRole="link" accessibilityLabel={`Play ${song!.name} on Spotify`} style={s.songBig}>
                  {cover(92)}
                  <View style={{ flex: 1 }}>
                    <Text style={[s.bigTitle, { color: ink, lineHeight: lh(26) }]}>{song!.name}</Text>
                    <Text style={[s.bigArtist, { color: hexA(ink, 0.8), lineHeight: lh(20) }]}>{song!.artists}</Text>
                    {spotifyLabel}
                  </View>
                  <SpotifyMark bg={panel} />
                </Pressable>
              ) : (
                <Text style={[s.note, { color: ink, lineHeight: lh(42) }]}>{item.text}</Text>
              )}

              {song && !songOnly && !sticker && (
                <Pressable
                  onPress={() => openSong(song)}
                  accessibilityRole="link"
                  accessibilityLabel={`Play ${song.name} on Spotify`}
                  style={[s.songRow, { backgroundColor: dark ? hexA(ink, 0.08) : "rgba(0,0,0,0.05)" }]}
                >
                  {cover(48)}
                  <View style={{ flex: 1 }}>
                    <Text style={[s.rowTitle, { color: ink, lineHeight: lh(20) }]}>{song.name}</Text>
                    <Text style={[s.rowArtist, { color: hexA(ink, 0.8), lineHeight: lh(16) }]}>{song.artists}</Text>
                    {spotifyLabel}
                  </View>
                  <SpotifyMark bg={panel} />
                </Pressable>
              )}

              <View style={[s.rule, { backgroundColor: hexA(ink, 0.12) }]} />
              <View style={s.footer}>
                <Text style={[s.sender, { color: accent, lineHeight: lh(20) }]}>{signature(item.sender)}</Text>
                <Text style={[s.when, { color: hexA(ink, 0.8), lineHeight: lh(20) }]}>{fullWhen(date)}</Text>
              </View>
            </ScrollView>

            <View style={{ paddingHorizontal: 24, paddingTop: mine ? 20 : 0, paddingBottom: Math.max(insets.bottom, 12) + 16 }}>
              {mine && phase === "failed" && (
                <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>
                  That didn’t send. Check your connection.
                </Text>
              )}
              {mine && (
                <Pressable
                  disabled={busy}
                  onPress={send}
                  accessibilityRole="button"
                  accessibilityState={{ busy: phase === "sending", disabled: busy }}
                  style={[s.button, { backgroundColor: btnBg }]}
                >
                  {phase === "sending" && <ActivityIndicator size="small" color={btnFg} />}
                  <Text style={[s.buttonText, { color: btnFg, lineHeight: lh(22) }]}>
                    {phase === "sending" ? "Sending…" : phase === "sent" ? "Sent ✓" : phase === "failed" ? "Try again" : "Send again"}
                  </Text>
                </Pressable>
              )}
            </View>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden" },
  art: { flexGrow: 0, flexShrink: 1000, flexBasis: 180, minHeight: 88, overflow: "hidden" },
  artBare: { flexBasis: 40, minHeight: 40 }, // a note sent with no theme has no art: keep just the grab strip
  artImage: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  grabber: { position: "absolute", top: 12, alignSelf: "center", width: 44, height: 5, borderRadius: 3 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { paddingTop: 20, paddingHorizontal: 24 },
  note: { fontFamily: FONT.note, fontSize: 30 },
  sticker: { width: 128, height: 128, alignSelf: "center" },
  songBig: { flexDirection: "row", alignItems: "center", gap: 16 },
  bigTitle: { fontFamily: FONT.heavy, fontSize: 20 },
  bigArtist: { fontFamily: FONT.body, fontSize: 14, marginTop: 4 },
  songRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16, paddingVertical: 8, paddingLeft: 8, paddingRight: 12, minHeight: 64, borderRadius: 14 },
  rowTitle: { fontFamily: FONT.bold, fontSize: 14 },
  rowArtist: { fontFamily: FONT.body, fontSize: 12 },
  play: { fontFamily: FONT.heavy, fontSize: 12, lineHeight: 16, letterSpacing: 0.8 },
  rule: { height: 1, marginTop: 16, marginBottom: 12 },
  footer: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", columnGap: 12, rowGap: 4 },
  sender: { fontFamily: FONT.heavy, fontSize: 14 },
  when: { fontFamily: FONT.bold, fontSize: 13 },
  error: { fontFamily: FONT.bold, fontSize: 14, lineHeight: 20, textAlign: "center", color: "#9E3540", backgroundColor: "#FBE3E4", borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, marginBottom: 12 },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 52, borderRadius: 26 },
  buttonText: { fontFamily: FONT.heavy, fontSize: 16 },
});
