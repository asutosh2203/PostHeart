import { getApp } from "@react-native-firebase/app";
import { getFunctions, httpsCallable } from "@react-native-firebase/functions";

// A Spotify track tagged on a post. Stored as `song` on couples/{code} and its history docs.
export interface Song {
  id: string;
  name: string;
  artists: string;
  art: string; // ~300px album cover URL
  url: string; // https://open.spotify.com/track/<id>
}

// Flip to false to hit the real searchTracks function while running a dev build.
// Release builds (__DEV__ false) always use the real function.
const USE_DUMMY_SONGS = __DEV__ && true;

const cover = (n: number) => `https://picsum.photos/id/${n}/300/300`;
const track = (id: string, name: string, artists: string, n: number): Song => ({
  id,
  name,
  artists,
  art: cover(n),
  url: `https://open.spotify.com/track/${id}`,
});

export const DUMMY_SONGS: Song[] = [
  track("d1", "Perfect", "Ed Sheeran", 1015),
  track("d2", "Tum Hi Ho", "Arijit Singh", 1025),
  track("d3", "Can't Help Falling in Love", "Elvis Presley", 1035),
  track("d4", "Raabta", "Arijit Singh, Nikhita Gandhi", 1043),
  track("d5", "A Thousand Years", "Christina Perri", 1050),
  track("d6", "Better Together", "Jack Johnson", 1062),
  track("d7", "Lover", "Taylor Swift", 1069),
  track("d8", "Kabira (Encore)", "Tochi Raina, Rekha Bhardwaj", 1074),
  track("d9", "Yellow", "Coldplay", 1080),
  track("d10", "Die With A Smile", "Lady Gaga, Bruno Mars", 1084),
];

export async function searchSongs(query: string, coupleCode: string): Promise<Song[]> {
  if (USE_DUMMY_SONGS) {
    await new Promise((r) => setTimeout(r, 400)); // feel like a network call
    const q = query.toLowerCase();
    return DUMMY_SONGS.filter((s) => `${s.name} ${s.artists}`.toLowerCase().includes(q)).slice(0, 10);
  }
  const call = httpsCallable<{ query: string; coupleCode: string }, { tracks: Song[] }>(getFunctions(getApp()), "searchTracks");
  const res = await call({ query, coupleCode });
  return res.data.tracks;
}

// Flat string fields for the widget payload (FCM data values must be strings too).
export const songFields = (song?: Partial<Song> | null) => ({
  songId: song?.id ?? "",
  songName: song?.name ?? "",
  songArtists: song?.artists ?? "",
  songArt: song?.art ?? "",
  songUrl: song?.url ?? "",
});
