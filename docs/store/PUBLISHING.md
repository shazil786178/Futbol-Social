# Publishing Futbol Social

This is the checklist for a first App Store and Play Store release. The repo does not contain signing keys, Apple or Google accounts, or store screenshots. Those stay with you.

The native app is a Capacitor shell. It opens `https://futbol-social.vercel.app` (or `CAPACITOR_SERVER_URL` when you set that at sync time) and adds a share sheet, haptics on share, a status bar, a splash, push registration, and an offline fallback page. The bundle id / package name in `capacitor.config.ts` is the placeholder `com.futbolsocial.app`. Change it before the first store upload if you want a different id. After the app record exists, that id is permanent.

## What you must do yourself

- Enrol in the Apple Developer Program (paid, yearly). Review needs a Mac.
- Create a Google Play Console account (one-time fee).
- Decide the final application id and set it in `capacitor.config.ts`, then run `npm run native:add` if you have not already.
- Create signing keys and never commit them. `.env*` and `*.pem` are gitignored. Keep the Android upload keystore in a password manager.
- Run the Supabase migration `supabase/migrations/019_store_readiness.sql` so account-adjacent push tokens, reports, and blocks have tables.
- Fill `NEXT_PUBLIC_APP_STORE_URL` and `NEXT_PUBLIC_PLAY_STORE_URL` after the listings exist so the site schema can point at them.
- Capture the screenshots in `APP_STORE.md` and `PLAY_STORE.md`.
- Host the privacy policy at the public URL already in the app: `https://futbol-social.vercel.app/privacy`.

## What needs a Mac

- Installing Xcode and creating the iOS signing certificate.
- Opening `ios/App/App.xcworkspace`, archiving, and uploading with Xcode or Transporter.
- Push notifications on iOS (an APNs key created in the Apple developer account).

Android debug and release builds can be done on Linux, Windows, or Mac once the Android SDK and JDK are installed. Play Console upload is a browser.

## 1. Accounts and fees

1. Apple: [developer.apple.com/programs](https://developer.apple.com/programs). Use the legal name or company that should appear on the store. Approval can take days.
2. Google: [play.google.com/console](https://play.google.com/console). Pay the registration fee. New personal accounts often face a closed-testing requirement (a number of testers for a number of days) before production. Read the current Play policy when you create the app. It changes.
3. In App Store Connect, create an app with the bundle id you registered. In Play Console, create an app with the same package name.

## 2. One-time machine setup

On any OS, from the repo:

```bash
npm ci
npm run icons
npm run native:add
npm run native:sync
```

`native:add` creates `ios/` and `android/`. Commit those projects after you are happy with the id. Do not commit `ios/App/Pods`, `android/.gradle`, or `android/app/build`.

Android, to produce an installable debug APK without a release keystore:

```bash
npm run native:android
```

You need a JDK and Android SDK. The debug APK is under `android/app/build/outputs/apk/debug/`. It is for you, not for the Play production track.

iOS, on a Mac:

```bash
npm run native:ios
open ios/App/App.xcworkspace
```

In Xcode, set the signing team, set the target device family to iPhone if you are not shipping iPad screenshots, then Product → Archive.

## 3. Signing

### Apple

1. Xcode → Settings → Accounts → add the Apple ID on the developer team.
2. On the app target, enable Automatically manage signing, or create a distribution certificate and a provisioning profile in the developer portal.
3. For push: Certificates, Identifiers & Profiles → Keys → Apple Push Notifications service (APNs). Store the `.p8` somewhere private. The app registers a token only after the user allows notifications. Sending those pushes still needs a server job you have not written yet. Registration is in place so the token can be saved once migration 019 is applied.

### Google

1. Android Studio or `keytool` creates an upload keystore. Example (run locally, do not commit the file):

```bash
keytool -genkeypair -v -keystore futbol-social-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

2. Play App Signing: let Google hold the app signing key. You upload with the upload key. If you lose the upload key, Google can reset it. If you opt out of Play App Signing and lose the key, you cannot update the app.
3. Put the store file path and passwords in `android/keystore.properties` (gitignored if you add that filename) or in your CI secrets. They are not in this repo.

A release AAB, after the keystore exists:

```bash
cd android
./gradlew bundleRelease
```

The file is `android/app/build/outputs/bundle/release/app-release.aab`.

## 4. Upload

### TestFlight (iOS)

1. Archive in Xcode.
2. Distribute App → App Store Connect → Upload. Transporter (Mac App Store) can upload the same `.ipa`.
3. In App Store Connect → TestFlight, wait for processing. Answer the export compliance question (the app uses HTTPS only, no custom encryption beyond the OS).
4. Add internal testers (your team, no review) or external testers (a short Beta App Review).

### Play internal testing

1. Play Console → your app → Testing → Internal testing.
2. Create a release and upload the AAB.
3. Add tester emails. Internal testing does not require the closed-test waiting period. Production for new personal accounts often does.

## 5. Store listing and review

1. Paste the text from `APP_STORE.md` and `PLAY_STORE.md`.
2. Upload screenshots and the Play feature graphic.
3. Privacy policy URL: `https://futbol-social.vercel.app/privacy`.
4. Support URL: the site home is acceptable at first. A real support email is better.
5. Age rating / content rating questionnaires: use the answers in those two files. User chat is unfiltered. Say so.
6. Sign in details for review: create a demo account and put the username and password in the review notes. Reviewers will not guess.
7. Review notes, suggested text:

```
Futbol Social is a football fan app. The iOS and Android builds are a native shell around our site, with share, haptics, push registration, offline fallback, in-app account deletion (Profile), and in-app report/block for user content. Subscriptions are not sold in the app. Demo login: <email> / <password>. A live match is not required; any fixture page shows chat and predictions.
```

## 6. Rejection risks (read before you submit)

1. **Apple guideline 4.2, minimum functionality.** A shell that only loads a website is a common rejection. This project adds share, haptics, push registration, an offline page, account deletion, and report/block. That may still be too thin if the reviewer decides the app is just Safari. If they reject it, the honest fixes are native features that do not exist as web pages: a home-screen widget, a live activity for a match, or offline reading of saved fixtures. Do not pretend those exist today.
2. **Guideline 3.1.1, in-app purchase.** Digital subscriptions sold inside the app must use Apple's billing. Pro uses Stripe and is hidden when the webview user agent contains `FutbolSocialApp`. Do not add a button that opens Stripe Checkout inside the app. You can test the hidden state in a desktop browser with `https://futbol-social.vercel.app/pro?shell=native`.
3. **Guideline 1.2, user-generated content.** Chat, clips, and photos are public. The app has a report form (`/report`) and block on public profiles, and match chat hides people you have blocked. There is still no automated profanity filter and no human moderation queue in the product UI. Say that in the review notes and actually read reports.
4. **Guideline 5.1.1, privacy and account deletion.** Privacy and terms are in the app. Deletion is on Profile and requires the Supabase service role key on the server. If that key is missing, deletion fails and Apple will notice. Run migration 019 first.
5. **Unlicensed branding.** Do not put Premier League or club logos in screenshots or the icon. The generated icon is a generic ball.
6. **Play photo and video permissions.** If a later build adds a native file picker, declare it. The current shell uses the website's upload forms.
7. **Ads.** If AdSense shows inside the shell, the Play "contains ads" answer must be Yes, and Apple's privacy label must mention advertising data.

## 7. After approval

- Ship web fixes by deploying the Vercel site. The shell loads that URL, so most product changes do not need a new store binary.
- Ship a new binary when you change the Capacitor plugins, the app id, icons, or the user-agent token the Pro paywall depends on.
- Push notifications will not arrive until you add an APNs key and an FCM project and a sender. Tokens can be stored after migration 019. Nothing sends them yet.
