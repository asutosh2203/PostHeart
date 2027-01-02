# PostHeart: design principles and decisions

Cite a decision by its ID (`D-12`) in code comments, commit messages, the changelog and PR bodies. IDs are never renumbered or reused; newest is at the bottom. A changed decision gets **Amended by D-n**; a replaced one stays, marked **Superseded by D-n**.

## Design principles

1. **The widget is the main surface.** The app is where you write; the widget is where you read. Anything the widget shows must also arrive when the app is closed.
2. **Note first, minimal, clutter-free.** One live note, one composer. No emoji as structural icons, no extra chrome.
3. **Private by construction.** Two people, one code. No analytics, no ads, no accounts beyond the couple code. Secrets stay on the server, never in the app or the repo.
4. **Never show something wrong.** A stale or half-updated widget is worse than a plain one. Every view state is set explicitly on each update.
5. **Nothing intrusive.** No sound, no autoplay, no surprise notifications. Third-party content links out instead of playing in place.
6. **Small, local, reversible.** Build locally, ship small, and keep every release installable over the previous one (same signing key).
7. **Say what was not tested.** Docs, PR bodies and reports separate what was verified from what was not.

## Decisions register

| ID | Decision | Rationale / note |
|---|---|---|
| D-1 | The home screen is note-first: the live note is a hero card (theme art on top, note text on a plain panel below) with a one-line pill composer pinned at the bottom. Send is brand pink. | Agreed Dec 2026 as the "A+B hybrid". The note is the point; the composer should not compete with it. |
| D-2 | History: swiping up collapses the hero into a compact strip. Older notes fade with age but never below a readable floor. Day headers are Today / Yesterday / DD MMM. | Gives history more room without losing the live note. |
| D-3 | Time display: the widget shows `HH:mm` if posted today, otherwise `DD MMM`. The app shows `HH:mm` today, otherwise `DD MMM, HH:mm`. | A bare time on an old note is misleading. |
| D-4 | 17 themes. Theme art is a set of static landscape images (about 736 px wide). The widget has no theme table, so each payload carries the theme's `panel` and `textColor`. Theme pickers have text labels. | The widget and the FCM path both need the colours; unlabeled circles were unreadable. |
| D-5 | The widget is responsive (Android 12+): a compact card for about 2×2 (`SizeF(110,110)`), a regular card for about 4×2 (`SizeF(250,100)`). Older Android uses the regular card. The compact card stays square and is padded top and bottom in a taller cell. | RemoteViews can only switch layouts by size on API 31+. |
| D-6 | Note text is drawn into a bitmap in Kalam by the widget and shrunk to fit: 19 sp down to 14 sp (regular), 15 sp down to 12 sp (compact). | RemoteViews cannot load a custom font. |
| D-7 | Three data paths must carry the same fields to the widget: the app's Firestore snapshot payload, the FCM background handler in `index.js`, and the `onNoteWritten` push. Anything the widget shows must be in all three. | The FCM path once lacked `panel` and `textColor`, so a killed-app post rendered wrongly. |
| D-8 | Log out is an account sheet in the app. It clears `couple_code` and `user_name`; the background handler ignores pushes while there is no `couple_code`. | Lets a phone leave a couple without uninstalling. |
| D-9 | Builds are local by default: arm64 for phones, x86_64 for the emulator. CI runs only for a commit message containing `[build]`, or manually. Local and CI builds both sign with the repo's `debug.keystore` and keep `versionCode 1`, so any build installs over any other. | The owner chose to stop depending on GitHub for builds (Dec 2026). CI builds all four ABIs (about 88 MB), the local ones one ABI (about 40 MB). |
| D-10 | A post is a note, a song, or both, never neither. Stickers never carry a song, and picking one clears the other. The post `type` is `text`, `sticker` or `song`. | Keeps the model small; a sticker with a song had no good layout. |
| D-11 | Song search goes through the callable Cloud Function `searchTracks` (us-central1), which uses Spotify's client-credentials flow. The client ID and secret live in Secret Manager. At most 10 results; query 1 to 100 characters; the couple code must already exist. | The Spotify secret must not ship in an APK. Needed the Firebase Blaze plan (billing on, budget alert at 25 INR). |
| D-12 | A song is stored as an optional `song {id, name, artists, art, url}` on the couple document and on the history document. A post without a song writes `deleteField()` on the couple document (`setDoc` with merge). A song-only post has empty text. The push carries flat `songId`, `songName`, `songArtists`, `songArt`, `songUrl` strings and never says "New Note!" for a song-only post. | FCM data values are strings. Stale songs must not survive the next post. |
| D-13 | Widget song layouts: below 190 dp tall (`TALL_DP`) the theme art is dropped and the album art is the visual; at 190 dp and above the theme art stays. The compact card shows the Spotify icon and "Song • Artist"; a note with a song keeps a shorter theme strip, a song-only post keeps the normal one. | 190 dp is a guess, not measured on a real launcher. The compact note+song card was too cramped with the full strip. |
| D-14 | Widget album art is downloaded off the main thread before the redraw: HTTPS only, at most 2 MB, 5 s connect / 8 s read, stored square at 160 px as `song_art_sq.png` in `filesDir`, rounded at draw time (4 dp corner for the 56 dp and 30 dp sizes), and deleted when a post has no song. | RemoteViews cannot load URLs. One file keeps only the current song (temporary, as Spotify's terms require). |
| D-15 | Every toggleable widget view has its visibility set explicitly on every update. | The launcher re-applies RemoteViews actions onto the existing views when the layout id is unchanged; a song-only post once kept the previous post's strip. |
| D-16 | Tapping the song area of the widget opens the track (`ACTION_VIEW`, only `https://open.spotify.com/…`) and Spotify plays it. The rest of the widget opens PostHeart. | Confirmed working on the tester phone and the partner's phone (Jan 2027). |
| D-17 | Spotify's design guidelines are followed loosely because PostHeart is a private two-person app: 4 dp cover corners, the official Spotify icon (black on light panels, white on dark) at 22×21 dp, 16×15 dp on the compact card (below Spotify's 21 px minimum), no "Play on Spotify" label. Re-audit the guidelines, Developer Terms and Policy before any public release. | Owner decision, 2027-01-02. |
| D-18 | No audio plays from the widget or the app. Spotify returns no `preview_url` to new apps (checked 2027-01-02: 40 tracks, none); iTunes' 30-second clips were found but rejected: intrusive on a home screen, Apple's promo-only terms, and a new audio service for a small gain. | Researched and dropped by the owner, 2027-01-02. Revisit only if asked. |
| D-19 | "Send it again" on an old note is deferred. | Owner deferred it during the revamp. Do not build it unless it comes back. |
| D-20 | Widget notes are centred, horizontally (text alignment in the bitmap) and vertically (in the space above the song or sender row), on every widget size. The app's home card and history stay left-aligned. | Owner decision, 2027-01-02: a short note sat top-left above empty space. Widget notes are at most a few lines, so centred lines stay readable. |
