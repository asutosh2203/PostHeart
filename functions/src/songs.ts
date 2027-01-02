import * as admin from "firebase-admin";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";

// Set with `firebase functions:secrets:set SPOTIFY_CLIENT_ID` (and _SECRET). Never in the app or the repo.
const clientId = defineSecret("SPOTIFY_CLIENT_ID");
const clientSecret = defineSecret("SPOTIFY_CLIENT_SECRET");

const MAX_QUERY = 100;
const RESULTS = 10; // Spotify's dev-mode search limit

export interface Song {
  id: string;
  name: string;
  artists: string;
  art: string;
  url: string;
}

// Client-credentials token, kept in memory until shortly before it expires.
let token: { value: string; expires: number } | null = null;

async function getToken(): Promise<string> {
  if (token && Date.now() < token.expires) return token.value;
  const basic = Buffer.from(`${clientId.value()}:${clientSecret.value()}`).toString("base64");
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new HttpsError("internal", `Spotify token request failed (${res.status})`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: json.access_token, expires: Date.now() + (json.expires_in - 60) * 1000 };
  return token.value;
}

// Picks the image closest to 300px wide (Spotify returns 640 / 300 / 64).
function pickArt(images: { url: string; width?: number }[] = []): string {
  return [...images].sort((a, b) => Math.abs((a.width ?? 0) - 300) - Math.abs((b.width ?? 0) - 300))[0]?.url ?? "";
}

export const searchTracks = onCall(
  { secrets: [clientId, clientSecret], maxInstances: 3 },
  async (request): Promise<{ tracks: Song[] }> => {
    const query = String(request.data?.query ?? "").trim();
    const coupleCode = String(request.data?.coupleCode ?? "").trim().toUpperCase();

    if (!query || query.length > MAX_QUERY) throw new HttpsError("invalid-argument", "Query must be 1-100 characters.");
    if (!/^[A-Z0-9]{6}$/.test(coupleCode)) throw new HttpsError("invalid-argument", "Bad couple code.");
    const couple = await admin.firestore().doc(`couples/${coupleCode}`).get();
    if (!couple.exists) throw new HttpsError("permission-denied", "Unknown couple code.");

    const url = `https://api.spotify.com/v1/search?type=track&limit=${RESULTS}&q=${encodeURIComponent(query)}`;
    let res = await fetch(url, { headers: { Authorization: `Bearer ${await getToken()}` } });
    if (res.status === 401) {
      token = null; // expired early: refresh once
      res = await fetch(url, { headers: { Authorization: `Bearer ${await getToken()}` } });
    }
    if (!res.ok) throw new HttpsError("internal", `Spotify search failed (${res.status})`);

    const json = (await res.json()) as { tracks?: { items?: any[] } };
    const tracks: Song[] = (json.tracks?.items ?? []).slice(0, RESULTS).map((t) => ({
      id: t.id,
      name: t.name,
      artists: (t.artists ?? []).map((a: { name: string }) => a.name).join(", "),
      art: pickArt(t.album?.images),
      url: t.external_urls?.spotify ?? `https://open.spotify.com/track/${t.id}`,
    }));
    return { tracks };
  }
);
