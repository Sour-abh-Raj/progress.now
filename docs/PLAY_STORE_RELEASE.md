# Releasing Progress Now on Google Play

The Android app is a Trusted Web Activity: a thin Android shell (`android/`) that opens
the live site full-screen. Most changes ship by deploying the website; you only upload a
new AAB when the Android shell itself changes (package, icons, version, billing library).

Steps marked **(you)** need your Google account, money, identity or a legal decision.
Requirements were checked on Google's pages on 2026-12-19 (links at the end).

---

## 1. Decide before the first upload (you)

- [ ] **Package name.** Placeholder is `com.sourabhraj.progressnow`. It can never change
      after the first upload. If you pick another, change it in `android/twa-manifest.json`,
      `android/app/build.gradle` (`applicationId` and `namespace`), the Java package folder,
      `public/.well-known/assetlinks.json` and `NEXT_PUBLIC_ANDROID_PACKAGE_NAME`.
- [ ] **Domain.** The app opens `progress-now.vercel.app`. A custom domain means changing
      `host`, the URLs in `android/twa-manifest.json` and `hostName` in `app/build.gradle`.
- [ ] **What Pro includes and its prices.** Code gates the Analytics page. Edit
      `PRO_FEATURES` and `SUBSCRIPTION_PLANS` in `lib/billing/config.ts`.
- [ ] **Support email** for the privacy policy, terms and deletion page
      (`NEXT_PUBLIC_SUPPORT_EMAIL`). Read `/privacy` and `/terms` and change anything that
      doesn't match how you run the app.

## 2. Google Play developer account (you)

Shared with any other app you publish (for example the runner game): you do this once.

- [ ] Create a **personal** developer account in Play Console and pay the **one-time US$25** fee
      (credit or debit card in your name, no prepaid cards).
- [ ] Verify identity (government ID in your legal name may be asked), contact email,
      phone and developer email with the one-time codes.
- [ ] Verify access to an Android device with the **Play Console mobile app**.

## 3. Payments profile to sell subscriptions (you)

Also shared across your apps.

- [ ] Create or link a **Google payments profile** and add your **bank account**; verification
      can take up to five days.
- [ ] India: add **GSTIN and India tax info** in Payments Centre if you're GST-registered (talk
      to a tax adviser; Play prices must include GST).
- [ ] India: complete **BillDesk merchant verification** (Play Console > Settings > Payments
      profile > Start verification). New merchants must finish it before selling to users
      outside India. It can include documents and a video call.

## 4. Signing key (you, on your own computer)

- [ ] Create an upload key (keep the file and passwords safe and private):
      ```
      keytool -genkeypair -v -keystore upload-keystore.jks -alias upload \
        -keyalg RSA -keysize 2048 -validity 10000
      ```
- [ ] Add GitHub repository secrets (Settings > Secrets and variables > Actions):
      `ANDROID_KEYSTORE_BASE64` (output of `base64 -w0 upload-keystore.jks`),
      `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`upload`), `ANDROID_KEY_PASSWORD`.
      Or for local builds copy `android/keystore.properties.example` to `keystore.properties`.
- [ ] Never commit the `.jks` or `keystore.properties` (both are gitignored).

## 5. Backend setup (you: these use your accounts)

- [ ] Supabase: run `supabase/migrations/004_subscriptions.sql` in the SQL editor.
- [ ] Supabase Auth > URL configuration: keep `https://progress-now.vercel.app/auth/callback`
      in Redirect URLs.
- [ ] Google Cloud (same Google account as Play): enable the **Google Play Android Developer
      API**, create a **service account**, create a JSON key.
- [ ] Play Console > Users and permissions: invite the service account email with
      *View financial data* and *Manage orders and subscriptions*.
- [ ] Vercel env vars (Production): `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` (the whole JSON key),
      `SUPABASE_SERVICE_ROLE_KEY`, `RTDN_PUSH_TOKEN` (a long random string),
      `NEXT_PUBLIC_SUPPORT_EMAIL`, optionally `NEXT_PUBLIC_DEVELOPER_NAME`.
- [ ] Real-time developer notifications: create a Pub/Sub topic, give
      `google-play-developer-notifications@system.gserviceaccount.com` the Publisher role on it,
      add a **push** subscription to
      `https://progress-now.vercel.app/api/billing/rtdn?token=<RTDN_PUSH_TOKEN>`,
      then enter the topic in Play Console > Monetization setup and send a test notification.

## 6. Create the app in Play Console (you)

- [ ] Create app: name "Progress Now", app (not game), free to download (Pro is in-app), accept
      the declarations.
- [ ] **Monetize > Subscriptions**: create `progress_now_pro_monthly` and
      `progress_now_pro_yearly`, each with one auto-renewing base plan, set prices, activate.
      Product IDs can't be reused once created.
- [ ] Upload the first AAB to **Internal testing** (Actions > CI > latest run > artifact
      `progress-now-release-aab`; run the workflow manually with a higher `version_code` for
      each new upload). Accept **Play App Signing**.
- [ ] Copy the **App signing key SHA-256** (Test and release > App integrity) into
      `public/.well-known/assetlinks.json`, deploy, and check
      `https://progress-now.vercel.app/.well-known/assetlinks.json` loads. Without it the app
      shows a browser bar and Play Billing won't work.

## 7. App content and store listing (you)

- [ ] Privacy policy URL: `https://progress-now.vercel.app/privacy`
- [ ] **App access**: the app needs sign-in, so give reviewers a working test email and password.
- [ ] Ads: the app has no ads.
- [ ] Content rating questionnaire (productivity app, no user-to-user content).
- [ ] Target audience: adults / 18+ is simplest (the policy says not directed at under-13s).
- [ ] **Data safety** (suggested answers, check them yourself): collects email address
      (account management), user-generated content: tasks, projects, notes (app functionality),
      purchase history (app functionality); no data shared with third parties; encrypted in
      transit; users can request deletion. **Delete account URL:**
      `https://progress-now.vercel.app/delete-account`.
- [ ] Store listing: short and full description, app icon (`android/store_icon.png`, 512x512),
      feature graphic (`docs/store/play-feature-graphic.png`, 1024x500), at least 2 phone
      screenshots, category Productivity, contact email.

## 8. Testing requirement for new personal accounts (you)

Personal accounts created after 13 Nov 2023 can't publish to production until an app has a
**closed test with at least 12 testers opted in for 14 days in a row**. Each new app needs
its own closed test, but the same 12 people can test both your apps at once.

- [ ] Create a closed testing track, add 12+ testers (Google Groups or email list), share the
      opt-in link, keep them opted in for 14 continuous days.
- [ ] Test a purchase with a license tester (Settings > License testing) so no real money moves.
- [ ] Dashboard > **Apply for production**: answer the questions about the test, the app and
      what changed. Review usually takes up to 7 days.

## 9. Publish (you)

- [ ] Merge the release PR and deploy to Vercel.
- [ ] Promote the release to Production in Play Console and submit for review.

---

### Notes

- Target API: new apps must target Android 16 (API 36) since 31 Aug 2026. The project targets 36.
- Purchases are verified and acknowledged on the server (`/api/billing/verify`). Play refunds
  purchases that aren't acknowledged within 3 days, so `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`
  must be set before you sell anything.
- On the regular website Pro can't be bought (Play Billing only works in the Play-installed
  app), but a subscriber's Pro unlocks on the web too.

### Sources checked

- https://support.google.com/googleplay/android-developer/answer/6112435 (fee, verification)
- https://support.google.com/googleplay/android-developer/answer/13628312 (account details)
- https://support.google.com/googleplay/android-developer/answer/14151465 (12 testers, 14 days)
- https://support.google.com/paymentscenter/answer/7421525 (India: BillDesk, GST, FIRC)
- https://support.google.com/googleplay/android-developer/answer/13327111 (account deletion)
- https://developer.android.com/google/play/requirements/target-sdk (target API 36)
- https://developer.chrome.com/docs/android/trusted-web-activity/play-billing (TWA billing)
