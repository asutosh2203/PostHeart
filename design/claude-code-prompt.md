# PostHeart: new login screens, logo and icons

## Context
Expo SDK 54, React Native 0.81, expo-router. `android/` is committed and has custom native code
(`HelloWidget.kt`, `SharedStorageModule.kt`, widget XML). The designs and ready-made image files are in `design/`.

## Ground rules
- **Never run `expo prebuild`** (especially `--clean`). It can wipe the native widget code. Edit `android/` by hand.
- I have uncommitted work in `app/_layout.tsx`, `app/index.tsx`, `components/postheart/NoteHero.tsx`,
  `package.json`, `package-lock.json` and `android/gradlew`. Add to it; don't revert or overwrite it.
- Don't commit. I'll review the diff.
- `design/` is reference only. Copy from it, don't edit it.
- Leave theme colours in `utils/utils.ts`, the widget and Firestore data shapes as they are.
- If something here doesn't match the code, ask me before guessing.

## Design references
- `design/login/source/Login.dc.html` and `LoginCode.dc.html`: exact sizes and colours in inline styles
  (`{{button}}` means `#C9E2DD`). Use these for values.
- `design/login/sign-in.svg` and `your-code.svg`: how they should look. (The `.html` twins are heavy because fonts are embedded.)

## 1. Launcher icon (Android)
- Copy everything in `design/logo/app-assets/android/` into the matching folders in `android/app/src/main/res/`,
  overwriting the old launcher PNGs and `splashscreen_logo.png`.
- There is no `mipmap-anydpi-v26` today, so add `ic_launcher.xml` and `ic_launcher_round.xml` there:
  adaptive-icon with background `@color/iconBackground`, foreground `@mipmap/ic_launcher_foreground`,
  monochrome `@mipmap/ic_launcher_monochrome`.
- Set `iconBackground` in `values/colors.xml` to `#C9E2DD`.
- Don't touch `drawable/ic_launcher_background.xml`. Despite its name, it's the splash layer-list.

## 2. Splash
- Set `splashscreen_background` to `#F4F0EA` in both `values/colors.xml` and `values-night/colors.xml`.

## 3. Notification icon
- In `AndroidManifest.xml`, add `com.google.firebase.messaging.default_notification_icon` -> `@drawable/ic_notification`
  and `default_notification_color` -> a new colour `#6F9891`.
  Add `tools:replace` if the manifest merger complains.

## 4. Expo config
- Copy `design/logo/app-assets/expo/*` into `assets/images/` (overwrite).
- `app.json`: `adaptiveIcon.backgroundColor` = `#C9E2DD`, remove `backgroundImage`,
  splash `backgroundColor` and `dark.backgroundColor` = `#F4F0EA`.

## 5. Login screens (`app/setup.tsx`)
Copy `design/login/assets/*.png` into `assets/images/` (`logo.png`, `heart-magnet.png`, `wave.png`).
They're 3x+ renders, so set the display size in styles. No SVG library needed.

**Fonts:** fonts are only loaded in `app/index.tsx` today. In `setup.tsx`, load `Kalam_700Bold` and
Nunito 400/700/800 with `useFonts`, with a spinner until ready.

**Sign in**
- Background `#F4F0EA`. Logo 112, "PostHeart" in Kalam 700 `#1F4A44`, then "Connect with your person."
- Name field, then a `#FFFDF8` card with "Partner's code" and "Join your person", an "or" divider,
  and an outlined "Create a new code".
- Primary button: fill `#C9E2DD`, text `#1F4A44`. Outlined button: border `#A9CBC4`, text `#35645D`.
- Respect safe areas. Use `KeyboardAwareScrollView` from `react-native-keyboard-controller`
  (already installed) so Join stays reachable with the keyboard open.
- Code input: max 6, auto-capitals, no autocorrect. Trim before checking the length.
- Keep the current validation, Firebase calls, storage and error alerts.
- Disable both buttons while `loading`, so a double tap can't create two codes.

**Your code** (new state inside `setup.tsx`, replaces the "Success!" alert)
- Logo 64, "You're all set, {name}", "Send this code to your partner."
- Note card tilted -2deg, heart magnet (72x64) overlapping the top edge, the code, then the wave (96x16).
- **Share code:** React Native `Share` with "Join me on PostHeart 💌 My code: {code}".
- **Copy code:** `npx expo install expo-clipboard`; show "Copied ✓" for about 2 seconds.
- **Continue to PostHeart:** `router.replace("/")`.

**Join success:** remove the "Connected!" alert and go straight to `router.replace("/")`.

## 6. Slide into the app
In `app/_layout.tsx`, give the `index` screen `animation: "slide_from_right"` and
`animationTypeForReplace: "push"`. `index.tsx` shows a spinner while it reads storage. If the slide lands on a
spinner flash, tell me your fix before changing that logic.

## 7. Retire the pink
- `components/postheart/tokens.ts`: `BRAND = "#6F9891"` and update its comment.
- `NoteHero.tsx`: replace the hard-coded `"#E8567F"` fallback with `BRAND`.
- The pink in `setup.tsx` goes with the restyle. Theme accents stay.

## Verify
1. `npx tsc --noEmit`, `npm run lint`, then `npx expo run:android` (expo-clipboard needs a native rebuild).
   If the old icon sticks, uninstall and reinstall on the emulator.
2. Check on the emulator: launcher icon (no white ring), themed icon on Android 13+, splash,
   both login screens with the keyboard open, create -> share/copy -> continue slide,
   bad code (alert), good code (slides in), sage send button for a brand-new couple,
   widget still renders, and the notification shows the mark rather than a white square.
3. Report back with screenshots and anything you couldn't verify.
