# Release checklist

Do the steps in order. If a step turns out wrong while releasing, fix this file in the same release. Each git action and each deploy needs the owner's own yes.

1. **Clean start.** `git status` is clean except the known leftovers (`android/gradlew` mode, `apk/`). You are on a release branch.
2. **Checks pass.** `npx tsc --noEmit` and `npm run lint` (no errors) in the repo root; `cd functions && npx tsc --noEmit`.
3. **Decide the version.** Set `versionName` in `android/app/build.gradle` and `version` in `app.json` to the same value. Keep `versionCode` unless the owner says otherwise (D-9).
4. **Docs.** Move `## Unreleased` in `CHANGELOG.md` under `## <version>` with the date. Update the `docs/ROADMAP.md` header and Done table, and README if users see a change. Write the release-page text in `docs/RELEASE-<version>.md` (untracked).
5. **Server first, if it changed.** Deploy only the changed functions, one at a time, each with its own yes: `npx firebase-tools deploy --only functions:<name> --project postheart-2203`. Check with `functions:list` and a test call.
6. **Local release build.** `cd android && JAVA_HOME=/usr/lib/jvm/java-17-openjdk ANDROID_HOME=$HOME/Android/Sdk ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon`.
7. **Upgrade test on the tester phone.** Install over the previous release with `adb -s RZCTA0KLVBF install -r`. Confirm: still signed in, home screen loads, widget updates.
8. **Feature test on real phones,** with the partner where a second phone is needed: note only, song only, note plus song, sticker after a song, and a push with the app closed. Never post to the real couple without the owner's say-so.
9. **PR merged** with an honest body (what was checked, what was not) and the owner's merge.
10. **CI release.** Push a commit whose message contains `[build]` and the release notes. The pipeline builds, uploads to Firebase App Distribution and creates GitHub release `v1.0.<run>`. Check the run and the release assets.
11. **Install the CI APK** over the previous build on the tester phone and repeat step 7 quickly (the CI build uses its own `google-services.json` secret).
12. **Wrap up.** Update `HANDOFF.md`, stop the dev server and emulator, and remind the owner to revoke USB debugging authorizations on the tester phone.
