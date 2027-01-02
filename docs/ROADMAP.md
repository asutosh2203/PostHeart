# PostHeart roadmap

Where the project is and where it is going. Keep the headings stable. When a story finishes, mark it done and remove or update the backlog line it resolves.

## Done

| Milestone | Scope | Commit(s) |
|---|---|---|
| Widget opens the app | Tapping the widget opens PostHeart | `2a54bb1` |
| Stacked card widget | 17 themes, compact 2×2 layout | `723e4a4` |
| Home screen revamp | Note-first home, history, sender on the compact widget (D-1 to D-3) | `026c545` |
| Brand refresh | New launcher icon, splash and notification icon | `9ec99c1` |
| Keyboard fix | Composer stays above the keyboard on Android 15 | `f28ab51` |
| New login | Restyled sign-in and the "your code" screen | `568ac86` |
| Log out | Account sheet with Log out (D-8) | `a02f8de` |
| Song tagging | Server (`searchTracks`, push fields), app UI, widget layouts (D-10 to D-18). Release `v1.0.30` | `e7fafd7`, `256c373`, `4f80478`, `b74a40b`, `f81c5b7` |
| Documentation system | README, changelog, decisions, roadmap, release checklist | `546e359` |
| Widget note centring | Notes centred on every widget size, including the plain-text fallback (D-20) | `161b440` |
| Firestore security rules | Rules in the repo and deployed on 2027-01-02 (D-21) | `120259c` |
| Note details and Send again | Press and hold a history row for a details sheet; your own notes can be sent again. Sender shown as "• Name" (also on the widget), theme-coloured names, smaller list icons (D-22 to D-25) | `2ed8fad`, `5ffa694`, `6a16622` |

## Now

- Send one real note each way and confirm it arrives: the new rules were checked on the emulator and with a throwaway couple, and the real app was only opened (reads) on the tester phone.
- Verify the CI build `v1.0.30` installs over the local build the partner runs, and that notes and pushes still arrive with the CI `google-services.json` secret.
- Test Send again with a real write and offline: the sheet and the send states were only tested with dummy data and the real history (no note was sent again), so the batch write, the server check and the offline path are unverified. Use a throwaway couple.
- Confirm the killed-app push carries a song (only the tap on the widget has been confirmed on the partner's phone).

## Next: the next release

Theme: lock down and tidy what the song release exposed. Nothing here is started.

| Item | State |
|---|---|
| P1: Firestore security rules in the repo (D-21) | done (deployed 2027-01-02) |
| P2: Decide the release version (gradle says 3.2.0, `app.json` says 1.0.0) and bump it | not started |
| P3: Confirm the killed-app push with a song on two real phones | not started |
| P4: Refresh the README screenshots (they show the old UI) | done (2027-01-02, with the docs commit) |

## Before the first public release

- [ ] Choose a licence (the repo is public with no licence today).
- [ ] Re-audit Spotify: design guidelines, Developer Terms and Policy (effective 2027-01-07), the development-mode user limit, and whether storing song metadata and art URLs in Firestore is allowed (D-12, D-17).
- [ ] Some form of access control beyond the couple code (rules are deployed, D-21, but the code is still the only secret).
- [ ] Privacy text reviewed against what the app really contacts and stores.
- [ ] Remove or hide the dev-only preview route `app/dev-songs.tsx`.

## Backlog

- **The couple code is the only secret,** even with the D-21 rules deployed. Possible follow-ups: a longer, securely random code (the current one is 6 characters from `Math.random`), and Firebase App Check. The 41 emulator checks behind D-21 ran from a throwaway script that is not in the repo, so a later rules change cannot be re-verified from the repo; committing it (it needs Java 25 and the Firestore emulator) is open. Token values are not type- or size-limited, because rules cannot check every value inside a map.
- **`onNoteWritten` pushes to the partner on every write to the couple document,** including token changes such as log out, so the last note can be re-sent. Where: `functions/src/index.ts`. Confirmed earlier. The owner chose not to fix it yet. Possible fix: push only when the note or timestamp changed.
- **Song metadata and art URLs are stored in Firestore with each post.** Spotify's Terms may not allow persistent copies. Unverified. Possible fix: store only the track id and fetch details for display.
- **CI uses Node 18 but React Native 0.81 needs 20.19.4 or newer.** Where: `.github/workflows/android.yml`. Builds still pass with warnings. Confirmed. Possible fix: move to Node 22.
- **CI builds four ABIs (about 88 MB).** Where: `android/gradle.properties`, `reactNativeArchitectures`. Possible fix: arm64 only for CI.
- **No automated tests and no test runner.** Only typecheck, lint and live checks exist.
- **Expo prints dependency version warnings** (for example `expo-system-ui`, `expo-web-browser`). Impact not verified.
- **Widget song layouts are only checked on an emulator:** the 190 dp threshold (D-13), long song or artist names, the white Spotify icon on the one dark theme panel (`#2A2E4D`), and the real-launcher behaviour on the phones. Unverified.
- **In-app compact strip shows the song name only** (no artist), unlike the compact widget.
- **Search results repeat the same song** from different albums. Possible fix: de-duplicate by name and artist.

## Ideas, not committed

- A regenerated theme art set from an image generator. **Maybe, undecided: we decide whether and how when it comes up.**
- iOS support with WidgetKit. **Maybe, undecided: we decide whether and how when it comes up.**
