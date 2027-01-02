# PostHeart ❤️

**A digital fridge board for two.** One partner writes a note and it shows up on the other's Android home-screen widget.

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Kotlin](https://img.shields.io/badge/Kotlin-0095D5?style=for-the-badge&logo=kotlin&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=Firebase&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-1B1F23?style=for-the-badge&logo=expo&logoColor=white)

PostHeart is a private app for one couple (or any two people). You pair with a 6-character code. What one of you posts appears in the other's app and on their widget, even when the app is closed.

## Features

- Notes with 17 themes, or a sticker.
- Optionally attach a Spotify song to a note (or post a song on its own). Tap it on the widget to open it in Spotify.
- A note-first home screen with history that fades with age.
- Widget in two sizes (about 2×2 and 4×2) that picks its layout to fit.
- Push notification and widget update when your partner posts.
- Log out from the account sheet.

Android only. iOS is not supported.

## Install

There is no store listing. Download the APK from the [releases page](https://github.com/asutosh2203/PostHeart/releases), open it on your phone (allow installs from your browser or file manager when asked), then create or join a couple with the code.

Both of you need the same or a newer build to see songs: an older app cannot show a song-only post. A new APK installs over the old one and keeps you signed in.

## Known issues

- **No accounts.** The couple code is the only thing tying you to your notes. Don't post anything you would not want a stranger with your code to read.
- **Logging out or changing a device can re-send your partner the last note** as a notification. Known; not fixed yet.
- **Song search needs the internet and a server I run.** If it is down, you can still post notes.
- **The widget's song layouts are checked on an emulator and two phones only.** Very long song or artist names and unusual launchers are not tested.

## Privacy and network use

What the app contacts:

- **Firebase** (Google): stores the couple's notes, history, each phone's push token, and names you enter, and delivers pushes.
- **A PostHeart Cloud Function** (on Firebase): when you search for a song, your search text and couple code go to it, and it asks **Spotify** for matches. Your Spotify account is never used or asked for.
- **Spotify's image servers:** the widget downloads the album cover of the current song. Tapping a song opens `open.spotify.com` in Spotify or your browser.

What is stored on your phone: your couple code and name, the latest note for the widget, and one album cover file (deleted when a post has no song).

What is collected: nothing beyond the above. The app has no analytics, crash reporting or ads.

Feedback or problems: [open an issue](https://github.com/asutosh2203/PostHeart/issues).

## How it works

- **Widget bridge.** React Native passes the latest note to a small Kotlin module (`SharedStorageModule`), which saves it in `SharedPreferences` and wakes the widget (`HelloWidget.kt`). The widget draws the note text as an image so it can use the Kalam font.
- **Sync.** Firestore listeners update the app instantly. Firebase Cloud Messaging wakes the widget when the app is closed (`index.js`), sent by the `onNoteWritten` function.
- **Pairing.** A couple is a 6-character code; `app/index.tsx` routes to `app/setup.tsx` until one is saved.
- **Songs.** `searchTracks` (Cloud Function) proxies Spotify's search so the Spotify secret never ships in the APK.

Design decisions and the reasons are in [`docs/DECISIONS.md`](docs/DECISIONS.md). Plans and open issues are in [`docs/ROADMAP.md`](docs/ROADMAP.md). Releases are listed in [`CHANGELOG.md`](CHANGELOG.md).

## Run it yourself

You need Node.js, JDK 17 and the Android SDK (Android Studio), plus your own Firebase project.

1. `npm install`
2. Create a Firebase project with Firestore and Cloud Messaging, download `google-services.json` into `android/app/` (it is gitignored, never commit it).
3. Song search only: deploy the functions in `functions/` (needs the Firebase Blaze plan), after setting `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` with `firebase functions:secrets:set`.
4. Run: `npx expo run:android`

The `android/` folder is committed and edited by hand, so do not run `expo prebuild`.

## Credits

Built by [Asutosh](https://asutosh2203.netlify.app), with a lot of help from Claude. Fonts: Kalam and Nunito (Google Fonts). Spotify is a trademark of Spotify AB; PostHeart is not affiliated with Spotify.

## Licence

No licence: all rights reserved. The code is public to read, not to reuse.

## Screenshots

Test data. The app is on a phone, the widget on an emulator's home screen.

**App:** a note with a song, a song on its own, and history.

![The app: a note with a song, a song on its own, and history](./screenshot_app.png)

**Widget:** a note with a song and a song on its own (regular size), and a note with a song (compact 2×2).

![The widget in regular and compact sizes](./screenshot_widget.png)
