import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FONT } from "./tokens";

type Props = {
  visible: boolean;
  code: string;
  name: string;
  onClose: () => void;
  onLogout: () => Promise<void>;
};

// One modal, two states: the account sheet and the "Log out?" confirmation.
export default function AccountSheet({ visible, code, name, onClose, onLogout }: Props) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"sheet" | "confirm">("sheet");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (visible) setMode("sheet");
  }, [visible]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  const logout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onLogout();
    } finally {
      setBusy(false);
    }
  };

  const back = () => {
    if (busy) return;
    if (mode === "confirm") setMode("sheet");
    else onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={back}>
      <View style={[s.dim, mode === "confirm" && { justifyContent: "flex-start", paddingTop: 262 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={back} accessibilityLabel="Close" />

        {mode === "sheet" ? (
          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}>
            <View style={s.grabber} />
            <View style={s.codeBlock}>
              <Text style={s.signed}>{name ? `Signed in as ${name}` : "Signed in"}</Text>
              <Text style={s.code}>{code}</Text>
              <Text style={s.hint}>Your couple code</Text>
            </View>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Pressable
                style={[s.primary, { flex: 1 }]}
                onPress={() => Share.share({ message: `Join me on PostHeart 💌 My code: ${code}` })}
                accessibilityRole="button"
              >
                <Text style={s.primaryText}>Share code</Text>
              </Pressable>
              <Pressable style={[s.outline, { flex: 1 }]} onPress={copy} accessibilityRole="button">
                <Text style={s.outlineText}>{copied ? "Copied ✓" : "Copy code"}</Text>
              </Pressable>
            </View>
            <View style={s.rule} />
            <Pressable style={s.logoutRow} onPress={() => setMode("confirm")} accessibilityRole="button">
              <Ionicons name="log-out-outline" size={20} color={DANGER} />
              <Text style={s.logoutText}>Log out</Text>
            </Pressable>
          </View>
        ) : (
          <View style={s.dialog}>
            <Text style={s.dialogTitle}>Log out?</Text>
            <Text style={s.dialogBody}>
              Keep your code <Text style={{ fontFamily: FONT.heavy, letterSpacing: 1 }}>{code}</Text> to join again. Your shared notes stay safe.
            </Text>
            <View style={{ gap: 10, paddingTop: 8 }}>
              <Pressable style={[s.primary, busy && s.disabled]} onPress={() => setMode("sheet")} disabled={busy} accessibilityRole="button">
                <Text style={s.primaryText}>Stay</Text>
              </Pressable>
              <Pressable style={[s.danger, busy && s.disabled]} onPress={logout} disabled={busy} accessibilityRole="button">
                {busy ? <ActivityIndicator color={DANGER} /> : <Text style={s.dangerText}>Log out</Text>}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const DANGER = "#9E3540";

const s = StyleSheet.create({
  dim: { flex: 1, backgroundColor: "rgba(46,42,39,0.42)", justifyContent: "flex-end" },
  sheet: { backgroundColor: "#FFFDF8", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12, paddingHorizontal: 24, gap: 16 },
  grabber: { width: 44, height: 5, borderRadius: 3, backgroundColor: "#D5CDC2", alignSelf: "center" },
  codeBlock: { alignItems: "center", gap: 4, paddingTop: 4 },
  signed: { fontFamily: FONT.body, fontSize: 14, color: "#5F574F" },
  code: { fontFamily: FONT.heavy, fontSize: 34, lineHeight: 44, letterSpacing: 6, paddingLeft: 6, color: "#2E2A27" },
  hint: { fontFamily: FONT.body, fontSize: 13, color: "#6B625A" },
  primary: { height: 52, borderRadius: 26, backgroundColor: "#C9E2DD", alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: FONT.heavy, fontSize: 16, color: "#1F4A44" },
  outline: { height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: "#A9CBC4", alignItems: "center", justifyContent: "center" },
  outlineText: { fontFamily: FONT.heavy, fontSize: 16, color: "#35645D" },
  rule: { height: 1, backgroundColor: "#E3DBD0" },
  logoutRow: { height: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  logoutText: { fontFamily: FONT.heavy, fontSize: 16, color: DANGER },
  dialog: { marginHorizontal: 28, backgroundColor: "#FFFDF8", borderRadius: 28, paddingTop: 28, paddingHorizontal: 24, paddingBottom: 20, gap: 12 },
  dialogTitle: { fontFamily: "Kalam_700Bold", fontSize: 28, lineHeight: 38, color: "#1F4A44", textAlign: "center" },
  dialogBody: { fontFamily: FONT.body, fontSize: 15, lineHeight: 22, color: "#4F4740", textAlign: "center" },
  danger: { height: 52, borderRadius: 26, backgroundColor: "#FBE3E4", alignItems: "center", justifyContent: "center" },
  dangerText: { fontFamily: FONT.heavy, fontSize: 16, color: DANGER },
  disabled: { opacity: 0.5 },
});
