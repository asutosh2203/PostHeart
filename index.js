import { registerRootComponent } from "expo";
import { ExpoRoot } from "expo-router";
import messaging from "@react-native-firebase/messaging";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeModules } from "react-native";
import { THEMES } from "./utils/utils";

const { SharedStorage } = NativeModules;

// This runs even if the app is killed/closed!
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  console.log("Message handled in the background!", remoteMessage);

  // Logged out: a late push must not repaint the widget.
  if (!(await AsyncStorage.getItem("couple_code"))) return;

  // 1. Extract the payload from the notification
  const data = remoteMessage.data;

  if (data) {
    const dateObj = data.time ? new Date(data.time) : new Date();

    // 2. Format cleanly (Local Time, No Seconds)
    const cleanTime = dateObj.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    // 2. Reconstruct the JSON for the Widget
    // Same colours the app puts in its own payload: the widget has no theme table.
    const themeDef = THEMES.find((t) => t.id === (data.theme || "light"));
    const payload = JSON.stringify({
      // A song-only post has no note text; keep it empty instead of a placeholder.
      text: data.type === "song" ? "" : data.text || "New Note!",
      time: cleanTime || "Just now",
      ts: dateObj.getTime(),
      sender: data.sender || "",
      theme: data.theme || "light",
      type: data.type || "text",
      content: data.content || "",
      panel: themeDef?.panel,
      textColor: themeDef?.text,
      // FCM data values are strings, so the song arrives flattened.
      songId: data.songId || "",
      songName: data.songName || "",
      songArtists: data.songArtists || "",
      songArt: data.songArt || "",
      songUrl: data.songUrl || "",
    });

    // 3. Wake up the Native Bridge
    SharedStorage.set(payload);
  }
});

// Must be exported or Fast Refresh won't update the context
export function App() {
  const ctx = require.context("./app");
  return <ExpoRoot context={ctx} />;
}

registerRootComponent(App);
