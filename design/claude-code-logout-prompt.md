# PostHeart: add Log out

## Context
Expo SDK 54, React Native 0.81, expo-router, Firebase (Firestore + FCM). `android/` has custom native widget code.
The home screen (`app/index.tsx`) has no way to sign out.

## Ground rules
- Never run `expo prebuild`.
- There is uncommitted work in the repo. Add to it; don't revert or overwrite it. Don't commit.
- No new dependencies (`expo-clipboard` is already installed). No Kotlin, Cloud Function or theme changes.
- If something here doesn't match the code, ask me before guessing.

## Design
Match `design/logout/account-sheet.svg` and `log-out-confirm.svg`. Exact values are in the inline styles of
`design/logout/source/*.dc.html`. The home screen behind the overlay is only a rough sketch; don't restyle it.

## UI (`app/index.tsx`, ideally in a new `components/postheart/AccountSheet.tsx`)
- Turn the couple-code chip in the header into a button with a small chevron, touch height at least 44,
  accessibility label "Your code and account". Opening it closes the keyboard and any open tray.
- Use React Native `Modal` with one modal and two states: `sheet` and `confirm` (don't stack two modals).
- **Sheet:** "Signed in as {name}" (just "Signed in" if there's no name), the code, "Your couple code",
  Share code and Copy code (same message and "Copied ✓" behaviour as `setup.tsx`), divider, Log out.
  Tapping the dimmed area or Android Back closes it.
- **Confirm:** "Log out?", "Keep your code {code} to join again. Your shared notes stay safe.",
  buttons **Stay** (primary) and **Log out**. Back returns to the sheet.
- While logging out, disable both buttons and show a spinner so it can't run twice.

## Under the hood (keep this order)
1. **Stop the live listeners first.** Keep the note listener's `unsubscribe` in a ref and call it (and the
   history one). Otherwise removing the token fires a local snapshot that writes the old note back to the widget.
2. **Remove this phone's notification token.**
   - Get the current token with `messaging().getToken()`.
   - Read `couples/{code}`. Only if `tokens[myName]` equals that token, delete it with
     `updateDoc(ref, new FieldPath("tokens", myName), deleteField())`. This protects a partner or second
     phone using the same name, and names containing dots.
   - Call `messaging().deleteToken()` as a backstop.
3. **Don't let being offline hang log out.** Firestore write promises don't resolve until the server answers.
   Give step 2 a short timeout (about 3 s), catch errors, and carry on.
4. **Clear local data:** `AsyncStorage.multiRemove(["couple_code", "user_name"])`.
5. **Reset the widget:** `SharedStorage.set("{}")`. That is its fresh-install state ("Waiting for note...").
6. `router.replace("/setup")`. Reset in-memory state so nothing from the old code survives.

**Also guard `index.js`:** `setBackgroundMessageHandler` writes to the widget for any message. Return early
if there's no `couple_code` in AsyncStorage, so a late push can't repaint the widget after log out.

Don't delete anything else in Firestore: the couple document, notes and history stay.

## Known issue: report only, don't fix
`functions/src/index.ts` pushes on every write to `couples/{code}`, including token changes, stamped with the
current time. So removing a token can re-push the last note to the partner as if it were new.

## Verify
1. `npx tsc --noEmit`, `npm run lint`, `npx expo run:android`.
2. On the emulator: open and close the sheet (tap outside, Back), share, copy, Stay, Log out.
3. After log out: sign-in screen shows, the widget says "Waiting for note...", the token is gone from Firestore,
   a note sent by the partner doesn't reach this phone, and relaunching stays signed out.
4. Log out in airplane mode: it must still finish.
5. Join again with the same code: notes and history return, and notifications work.
6. Report what you couldn't verify.
