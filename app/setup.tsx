import {
  Kalam_700Bold,
} from "@expo-google-fonts/kalam";
import {
  Nunito_400Regular,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from "@expo-google-fonts/nunito";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  doc,
  getDoc,
  getFirestore,
  setDoc,
} from "@react-native-firebase/firestore";
import * as Clipboard from "expo-clipboard";
import { useFonts } from "expo-font";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const FONT = {
  title: "Kalam_700Bold",
  body: "Nunito_400Regular",
  bold: "Nunito_700Bold",
  heavy: "Nunito_800ExtraBold",
};

export default function SetupScreen() {
  const [fontsLoaded, fontError] = useFonts({
    Kalam_700Bold,
    Nunito_400Regular,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  const insets = useSafeAreaInsets();

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null); // set => show the "your code" screen
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const db = getFirestore();

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  // Helper to validate inputs
  const validate = () => {
    if (name.trim().length < 2) {
      Alert.alert("Missing Name", "Please enter your name first!");
      return false;
    }
    return true;
  };

  // 1. Create a new room
  const createCode = async () => {
    if (loading || !validate()) return;

    // Generate a random 6-char code
    const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    setLoading(true);

    try {
      // Create the document in Firebase
      await setDoc(doc(db, "couples", newCode), {
        created: new Date(),
        text: `Welcome, ${name}! ❤️`, // Personalize the welcome message
        sender: "— System",
      });

      // Save Code AND Name locally
      await AsyncStorage.multiSet([
        ["couple_code", newCode],
        ["user_name", name.trim()],
      ]);

      setCreatedCode(newCode);
    } catch (error) {
      Alert.alert("Error", "Could not create code.");
    } finally {
      setLoading(false);
    }
  };

  // 2. Join an existing room
  const joinCode = async () => {
    if (loading || !validate()) return;

    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length < 6) {
      Alert.alert("Invalid Code", "Code must be 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const docSnap = await getDoc(doc(db, "couples", cleanCode));

      if (docSnap.exists()) {
        // Save Code AND Name locally
        await AsyncStorage.multiSet([
          ["couple_code", cleanCode],
          ["user_name", name.trim()],
        ]);
        router.replace("/");
      } else {
        Alert.alert("Invalid Code", "That couple code doesn't exist!");
      }
    } catch (error) {
      Alert.alert("Error", "Could not join.");
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  const shareCode = () => {
    if (createdCode) Share.share({ message: `Join me on PostHeart 💌 My code: ${createdCode}` });
  };

  const copyCode = async () => {
    if (!createdCode) return;
    await Clipboard.setStringAsync(createdCode);
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 2000);
  };

  if (!fontsLoaded && !fontError) {
    return (
      <View style={[styles.container, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator size="large" color={COLORS.deep} />
      </View>
    );
  }

  const scrollStyle = [styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }];

  // "Your code" state, shown right after creating a room
  if (createdCode) {
    return (
      <KeyboardAwareScrollView style={styles.container} contentContainerStyle={scrollStyle} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Image source={require("@/assets/images/logo.png")} style={styles.logoSmall} />
          <Text style={[styles.title, { fontSize: 32, lineHeight: 42, textAlign: "center" }]}>You’re all set, {name.trim()}</Text>
          <Text style={[styles.subtitle, { textAlign: "center" }]}>Send this code to your partner.</Text>
        </View>

        <View style={styles.noteCard}>
          <Image source={require("@/assets/images/heart-magnet.png")} style={styles.magnet} />
          <Text style={styles.bigCode}>{createdCode}</Text>
          <Image source={require("@/assets/images/wave.png")} style={styles.wave} />
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={shareCode} accessibilityRole="button">
          <Text style={styles.primaryText}>Share code</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.outlineBtn} onPress={copyCode} accessibilityRole="button">
          <Text style={styles.outlineText}>{copied ? "Copied ✓" : "Copy code"}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkBtn} onPress={() => router.replace("/")} accessibilityRole="button">
          <Text style={styles.linkText}>Continue to PostHeart</Text>
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    );
  }

  return (
    <KeyboardAwareScrollView style={styles.container} contentContainerStyle={scrollStyle} keyboardShouldPersistTaps="handled">
      <View style={[styles.header, { marginBottom: 12 }]}>
        <Image source={require("@/assets/images/logo.png")} style={styles.logo} />
        <Text style={styles.title}>PostHeart</Text>
        <Text style={styles.subtitle}>Connect with your person.</Text>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Your name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Asutosh"
          placeholderTextColor={COLORS.placeholder}
          value={name}
          onChangeText={setName}
          maxLength={15}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Partner’s code</Text>
        <TextInput
          style={[styles.input, styles.codeInput]}
          placeholder="X7Z9KP"
          placeholderTextColor={COLORS.placeholder}
          value={code}
          onChangeText={setCode}
          maxLength={6}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <TouchableOpacity style={[styles.primaryBtn, loading && styles.disabled]} onPress={joinCode} disabled={loading} accessibilityRole="button">
          <Text style={styles.primaryText}>Join your person</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.orRow}>
        <View style={styles.rule} />
        <Text style={styles.orText}>or</Text>
        <View style={styles.rule} />
      </View>

      <TouchableOpacity style={[styles.outlineBtn, loading && styles.disabled]} onPress={createCode} disabled={loading} accessibilityRole="button">
        <Text style={styles.outlineText}>Create a new code</Text>
      </TouchableOpacity>
    </KeyboardAwareScrollView>
  );
}

const COLORS = {
  bg: "#F4F0EA",
  ink: "#2E2A27",
  deep: "#1F4A44",
  button: "#C9E2DD",
  outline: "#A9CBC4",
  outlineText: "#35645D",
  border: "#D5CDC2",
  card: "#FFFDF8",
  placeholder: "#736A62",
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, gap: 20 },
  header: { alignItems: "center", gap: 8 },
  logo: { width: 112, height: 112 },
  logoSmall: { width: 64, height: 64 },
  title: { fontFamily: FONT.title, fontSize: 40, lineHeight: 48, color: COLORS.deep, marginTop: 8 },
  subtitle: { fontFamily: FONT.body, fontSize: 16, lineHeight: 22, color: "#5F574F" },
  label: { fontFamily: FONT.bold, fontSize: 14, color: "#4F4740" },
  input: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: "#FFFFFF",
    color: COLORS.ink,
    fontFamily: FONT.body,
    paddingHorizontal: 18,
    fontSize: 17,
  },
  codeInput: { textAlign: "center", fontFamily: FONT.heavy, fontSize: 24, letterSpacing: 8 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 20,
    gap: 12,
    shadowColor: COLORS.ink,
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  primaryBtn: { height: 56, borderRadius: 28, backgroundColor: COLORS.button, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: FONT.heavy, fontSize: 16, color: COLORS.deep },
  outlineBtn: { height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: COLORS.outline, alignItems: "center", justifyContent: "center" },
  outlineText: { fontFamily: FONT.heavy, fontSize: 16, color: COLORS.outlineText },
  disabled: { opacity: 0.5 },
  orRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  rule: { flex: 1, height: 1, backgroundColor: COLORS.border },
  orText: { fontFamily: FONT.body, fontSize: 13, color: "#6B625A" },
  noteCard: {
    marginTop: 36,
    marginBottom: 20,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    paddingTop: 52,
    paddingBottom: 32,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 16,
    transform: [{ rotate: "-2deg" }],
    shadowColor: COLORS.ink,
    shadowOpacity: 0.12,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
  magnet: { position: "absolute", top: -30, width: 72, height: 64 },
  bigCode: { fontFamily: FONT.heavy, fontSize: 44, lineHeight: 52, letterSpacing: 8, paddingLeft: 8, color: COLORS.ink },
  wave: { width: 96, height: 16 },
  linkBtn: { height: 48, alignItems: "center", justifyContent: "center" },
  linkText: { fontFamily: FONT.bold, fontSize: 15, color: "#4F4740", textDecorationLine: "underline" },
});
