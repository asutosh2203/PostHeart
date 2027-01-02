# Changelog

User-visible changes only. Decision numbers are in brackets (see `docs/DECISIONS.md`). Install an update by opening the new APK over the old one; your sign-in and notes stay.

## Unreleased

- Attach a Spotify song to a note: a music button opens a search, and the chosen song shows under the note, on the home screen and on the widget. A post can be a note, a song, or both (D-10, D-11, D-12).
- Tap the song on the widget to open it in Spotify (D-16).
- The widget shows the album cover and the Spotify icon. On the small 2×2 widget it shows "Song • Artist" (D-13, D-14, D-17).
- History and the compact home strip show the song name with the Spotify icon.
- Stickers and songs cannot be sent together (D-10).
- Song posts reach the widget even when the app is closed (D-7, D-12).
- Widget notes are now centred, so short notes no longer sit in the top-left corner (D-20).
- Server data rules tightened (D-21): no app update needed, but creating a couple whose code already exists now fails and asks you to try again.
- Press and hold a history row to open its details in a bottom sheet; your own notes have a Send again button that posts them as a new note, and the song row opens Spotify (D-22). Notes sent without picking a theme now show the theme they were sent with (D-23).
- The sender shows as "• Name" instead of "— Name", including on the widget. History rows lose the left dot, and their Spotify icon is a little smaller (D-25).
- In the history list the sender name now takes the note's theme colour, and notes without a theme get a steady colour instead of a random one each launch (D-24).

Existing users: install the new APK over the old one. Both partners need it to see songs; an old app cannot show a song-only post.

## 3.2.0 (2026-12-28, pre-release builds)

- New home screen: the live note is a big card, with the composer pinned below (D-1).
- History collapses into a compact strip and fades older notes (D-2).
- Stacked card widget with 17 themes and a compact 2×2 size that shows the sender (D-4, D-5).
- Widget shows the time for today's notes and the date for older ones (D-3).
- New sign-in screens and a "your code" screen.
- Log out from the account sheet (D-8).
- New launcher icon, splash screen and notification icon.
- The composer stays above the keyboard on Android 15.
