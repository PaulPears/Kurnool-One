# Kurnool One — Changes Summary & Pending Tasks (Dec 2026)

**Branch:** `feat/prod-improvements-dec2026`  
**Rollback Baseline Tag:** `prod-baseline-2026-12-22` (`0a4dbb3`)  
**Firebase Project:** `kurnool-kaburlu` • **Hosting Site:** `kurnool-one` (`kurnoolone.com`) • **Android App:** `com.kurnoolone` (`v1.0.11` / `versionCode 12`)

---

## How to Open & Sync on Your Other Laptop

Run these commands inside your Kurnool One project folder on your other laptop:

```powershell
git fetch origin
git checkout feat/prod-improvements-dec2026
git pull origin feat/prod-improvements-dec2026
```

Then install the one new mobile dependency (`expo-video`) before building Android:

```powershell
cd frontend
npm install
```

*(Your other laptop already has its own local `website/.env.local` and Android `release.keystore` / `keystore.properties` — Git will NOT overwrite them.)*

---

## Confirmed Business & Tax Decisions

- **Cashfree Environment:** Currently staying on **`CASHFREE_ENV=TEST`** for now (matching `website/.env.local`).
  - **IMPORTANT REMINDER FOR LATER:** Before accepting real merchant payments on `kurnoolone.com`, switch `CASHFREE_ENV=production` with live Production `CASHFREE_APP_ID` & `CASHFREE_SECRET_KEY`, and verify live webhook `https://kurnoolone.com/api/payments/webhook` in Cashfree Dashboard.
- **GST & Google Play Billing:** `Virtual Net Hub` (`UDYAM-AP-07-0117005`) is **not GST-registered** and turnover is **below ₹20 lakh** this financial year → **Google Play In-App Billing stays OFF (`PLAY_BILLING_ENABLED = false`)** to remain 100% GST-exempt (no Section 24(iii) RCM trigger). Paid upgrades happen on `kurnoolone.com` (Cashfree) and sync automatically to both Website and Android App.

---

## All Changes Made (51 Files Changed Across 3 Verified Commits)

### 1. Contact Numbers Updated Everywhere (Zero legacy `90633` matches remaining)
- **New central configs:** `website/src/config/contact.ts`, `frontend/src/config/contact.ts`
- **Numbers configured:**
  - Primary Mobile & Primary WhatsApp: `9032245532`
  - Second Mobile: `8555811978`
  - Third Mobile & Additional WhatsApp: `7780533086`
- **Updated across 14 Web & Mobile files:** `Footer.tsx`, `layout.tsx`, `contact/page.tsx`, `terms/page.tsx`, `privacy/page.tsx`, `refund-policy/page.tsx`, `shipping-policy/page.tsx`, `disclaimer/page.tsx`, `pricing/page.tsx`, `partner-terms/page.tsx`, `profile/page.tsx`, `ProfileScreen.tsx` (3 tappable Call rows + 2 WhatsApp rows), `TermsScreen.tsx`, `PrivacyPolicyScreen.tsx`, `DisclaimerScreen.tsx`.

### 2. Admin Panel — Registered Account Owner Email Display & Search
- **`website/src/app/admin/page.tsx`, `website/src/services/directoryService.ts`, `website/src/app/register-business/page.tsx`, `website/src/app/register-professional/page.tsx`, `frontend/src/screens/AdminDashboardScreen.tsx`**:
  - Saves `ownerEmail` on new registrations, resolves legacy owner emails from `users/{uid}` in Admin Panel with retryable cache, displays owner email on Businesses, Professionals, and Users tabs, and supports searching by owner email.

### 3. Website Homepage — Horizontal Auto-Scrolling Carousels
- **New component:** `website/src/components/HorizontalAutoCarousel.tsx`
- **`website/src/app/page.tsx`**: Applied smooth auto-scrolling horizontal carousels (with pause on hover/touch, swipe support, and overflow-aware arrows) to **Featured Listings** and **Top Professionals**, matching the Mobile App experience at ₹0 extra cost.

### 4. Offers & Local Market — Disclaimer Visibility Fixes
- **`website/src/app/offers/page.tsx` & `frontend/src/screens/OffersScreen.tsx`**:
  - Warm amber Merchant Hot Deals disclaimer & emerald Local Market Safety disclaimer placed cleanly above the feed and inside offer/item detail modals with zero overlap against cards, FAB, AdMob banner, or bottom tab bar.

### 5. Dashboards — Consistent `Manage All →` Across Business & Professional
- **`website/src/app/business/dashboard/page.tsx`, `website/src/app/professional/dashboard/page.tsx`, `frontend/src/screens/ManageBusinessScreen.tsx`, `frontend/src/screens/ManageProfessionalScreen.tsx`**:
  - Added consistent `Manage All →` buttons & management modals for Active Offers, Products / Local Market Items, Gallery / Portfolio Photos, and Inquiries (including Load More Leads and strict Free-tier gating on mobile).

### 6. Admin-Only City Update Video Uploads (MP4/WebM ≤ 25 MB + YouTube URLs)
- **`website/src/app/admin/page.tsx`, `website/src/app/news/NewsClient.tsx`, `frontend/src/screens/NewsScreen.tsx`, `frontend/package.json` (`expo-video 2.2.3`), `frontend/app.json`, `website/next.config.ts` (CSP), `firestore.rules`, `storage.rules`**:
  - Supports `9:16` Reel, `16:9` Wide, and `1:1` Square video uploads (Admin-only, MP4/WebM ≤ 25 MB) + optional YouTube/Shorts links (`youtube-nocookie.com` embeds), alongside existing image uploads.
  - Hardened `firestore.rules` & `storage.rules` so non-admins cannot inject video fields or upload to `news_videos/`.

### 7. Cashfree Refund Hardening, Pricing Centralization & Revenue Ledger
- **`website/src/config/pricing.ts`**: Centralized single source of truth for all Website (`₹199`/`₹399`/`₹499`/`₹999`) & future Play SKU plans.
- **`website/src/app/api/payments/create-order/route.ts`**: Uses centralized `PLAN_CATALOG`.
- **`website/src/app/api/payments/webhook/route.ts`**: Hardened partial-refund accumulation (partial refunds accumulate without wrongly revoking active listings; full refunds revoke listing & safely reverse pending partner commission).
- **`website/src/components/admin/RevenueLedgerPanel.tsx`**: Accurate Net Revenue after partial refunds, `PARTIAL REFUND` badge, Google Play gateway filter, and Excel (`.xlsx`) / CSV (`.csv`) exports.

### 8. Legal & Google Play Policy Compliance Audit Fixes
- **`frontend/src/screens/PartnerProgramScreen.tsx`**: Removed contradictory stale renewal-commission text from Terms checkbox & FAQ (aligned with one-time initial onboarding incentive only) and removed hardcoded lower website prices from in-app UI (Play Store anti-steering safe).
- **`frontend/src/screens/PrivacyPolicyScreen.tsx`, `website/src/app/privacy/page.tsx`, `terms/page.tsx`, `refund-policy/page.tsx`, `shipping-policy/page.tsx`, `disclaimer/page.tsx`, `partner-terms/page.tsx`, `contact/page.tsx`, `pricing/page.tsx`**:
  - Aligned DPDP Act 2023, IT Rules 2021 (24h/15d Grievance SLA), YouTube embed disclosure, City Updates non-government disclaimer, and Cashfree-approved commercial wording (0 breaking impact on Cashfree approval).

### 9. Dormant Stage 3 Google Play Billing Backend & Build Prep
- **New files:** `website/src/lib/googlePlayApi.ts`, `website/src/app/api/payments/google-play/verify/route.ts`, `website/src/app/api/payments/google-play/rtdn/route.ts`, `frontend/src/config/playBilling.ts` (`PLAY_BILLING_ENABLED = false`).
- **Build scripts:** `frontend/build-android.ps1` (IPv4 flag + New-Arch codegen pre-step), `frontend/gradle.properties` (NDK `27.1.12297006`).
- **Note for Android `proguard-rules.pro` (gitignored):** When enabling Play Billing in the future, ensure `-keep class com.android.billingclient.** { *; }` is in `frontend/android/app/proguard-rules.pro`.

### Verification Already Completed
- `website`: `npx tsc --noEmit` (**0 errors**) & `npm run build` (**Exit 0, 42/42 routes**)
- `frontend`: `npx tsc --noEmit` (**0 errors**)
- `firestore.rules` & `storage.rules`: Firebase dry-run compile (**PASS**)
- Live ADB Phone QA on Samsung (`v1.0.11` signed release APK): **4/4 areas PASS**, **0 `logcat` errors**

---

## Pending Tasks (Resume Here)

### Step 1 — Optional Website Preview QA (Does NOT touch live `kurnoolone.com`)
```powershell
$env:FIREBASE_CLI_EXPERIMENTS="webframeworks"
npx -y firebase-tools@latest hosting:channel:deploy preview --expires 7d --project kurnool-kaburlu
```
- Verify Homepage horizontal carousels, Offers/Local Market disclaimers, Dashboards `Manage All →`, Admin owner emails & City Update video uploader, and updated phone numbers.

### Step 2 — Firestore Safety Backup (Before Live Deploy)
- In Google Cloud Console (`kurnool-kaburlu` → Firestore → Import/Export), export a backup of all collections.

### Step 3 — Live Production Rollout (Stage 2)
1. **Deploy Firebase Security Rules:**
   ```powershell
   npx -y firebase-tools@latest deploy --only firestore:rules,storage --project kurnool-kaburlu
   ```
2. **Deploy Website (`kurnoolone.com` — currently `CASHFREE_ENV=TEST` as confirmed):**
   ```powershell
   $env:FIREBASE_CLI_EXPERIMENTS="webframeworks"
   npx -y firebase-tools@latest deploy --only hosting --project kurnool-kaburlu
   ```
3. **Live Smoke Test:** Upload a short `9:16` test video or YouTube link in Admin → City Updates and verify playback on `kurnoolone.com/news` and Mobile App.
4. **Merge to `main` & Push:**
   ```powershell
   git checkout main
   git pull origin main
   git merge feat/prod-improvements-dec2026
   git push origin main
   ```

### Step 4 — Build Play Store `.aab` & Updated `.apk` (`v1.0.11` / `versionCode 12`)
- Rebuild the mobile release binary so it includes the final `PartnerProgramScreen.tsx` & `PrivacyPolicyScreen.tsx` legal copy fixes (`e132f93`):
  - **Local (faster on your other laptop!):**
    ```powershell
    cd frontend
    npm install
    .\build-android.ps1
    ```
    *(Or build `.aab` directly via `.\gradlew.bat app:bundleRelease` inside `frontend\android`, or via Expo EAS Cloud Build `npx eas build --platform android --profile production`.)*
- Upload `Kurnool-One.aab` (`v1.0.11` / `versionCode 12`) to Google Play Console (recommend **20% staged rollout**).

### Step 5 — External Housekeeping (After Go-Live)
- [ ] **Cashfree Live Switch (WHEN READY FOR REAL PAYMENTS):** Switch `website/.env.local` from `CASHFREE_ENV=TEST` → `CASHFREE_ENV=production` with live Production App ID & Secret Key, verify live webhook `https://kurnoolone.com/api/payments/webhook` in Cashfree Dashboard, and redeploy Hosting.
- [ ] Update support phone number to `9032245532` in **Cashfree Merchant Dashboard** and **Google Play Console Store Listing**.
- [ ] Link live Play Store app inside **Google AdMob Console** (after Play Store crawl completes).
- [ ] Create **Google Business Profile** for Kurnool One.
- [ ] Rotate the GitHub Personal Access Token previously pasted in chat and update your Antigravity MCP config (`mcp_config.json`).

### Step 6 — Future Optional (Only When GST-Registered / Near ₹15–18L Revenue)
- Enroll in Google Play **15% Service Fee Tier**, create the 4 One-Time Products (`pro_standard_6m`, `biz_standard_6m`, `pro_premium_1y`, `biz_premium_1y`), set `GOOGLE_PLAY_SERVICE_ACCOUNT_KEY` + `GOOGLE_PLAY_RTDN_SECRET` + RTDN Pub/Sub push endpoint, declare Play Data Safety `Purchase history`, wire `react-native-iap`, flip `PLAY_BILLING_ENABLED = true`, and release `v1.0.12`.
