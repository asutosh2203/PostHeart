import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { KeyboardProvider } from "react-native-keyboard-controller";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <KeyboardProvider>
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack>
        {/* Home Screen: Hide header so it looks immersive */}
        <Stack.Screen
          name="index"
          options={{ headerShown: false, animation: "slide_from_right", animationTypeForReplace: "push" }}
        />

        {/* Dev-only preview of the song UI (inert in release builds) */}
        <Stack.Screen name="dev-songs" options={{ headerShown: false }} />

        {/* Setup Screen: Hide header too */}
        <Stack.Screen name="setup" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
    </KeyboardProvider>
  );
}
