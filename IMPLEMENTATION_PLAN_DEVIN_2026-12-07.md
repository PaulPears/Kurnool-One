# Kurnool One — Payment Gateway Recovery & Compliance Implementation Plan

**Status:** Suggested only. Not implemented. Awaiting owner approval.
**Suggested by:** Devin (Windsurf)
**Date:** 7 December 2026
**Project:** Kurnool One (`kurnoolone.com`) — website + Android app + Firebase backend
**Reference emails:** Razorpay tickets #22235374 (rejection) and #22240574 (clarification, closed)

---

## Reminder — cross-check before work starts

- This implementation plan was **suggested by Devin** on 7 December 2026.
- Nothing in this file has been applied to the website, the Android app, or the backend yet.
- This is a **suggested plan, not an approved change list**. Do not start work until the owner reviews and approves it.
- The closed Razorpay tickets **#22235374** and **#22240574** stay closed. Do not reopen them.
- A similar plan exists from Cursor (`IMPLEMENTATION_PLAN_RAZORPAY_2026-12-05.md`). Its analysis was independently verified by Devin on 7 December 2026 — **none of its changes have been applied yet**; every flagged item is still live in the code.

---

## Why Razorpay rejected the website (verified)

Razorpay does **not** ban business directories. Their API docs list valid subcategories `services → services_classifieds`, `services → ad_and_marketing`, and `housing → realestate_classifieds`. The rejection was caused by what a reviewer sees on the public site:

| Problem found in code | Location |
|---|---|
| Homepage shows "No Brokerage / Rent Houses" tile and "Kurnool Bazaar • Buy & Sell" — reads as a marketplace | `website/src/app/page.tsx` (~lines 201, 500) |
| "Live Customer Leads" plan feature — reads like selling personal data | `website/src/app/pricing/page.tsx`, `shipping-policy/page.tsx`, `services/directoryService.ts` |
| Partner banner "Earn ₹50–₹250, monthly UPI payouts" on homepage/footer — resembles restricted commission/MLM models | `page.tsx`, `Footer.tsx`, `profile/page.tsx`, `/partner` pages |
| Entity name mismatch: Razorpay account "PEARS M PAUL" vs website "M PAUL PEARS" vs email text "your LLP" | Footer, contact page, Razorpay KYC |

**Confirmed clean already:** blood-donor features fully removed (0 matches in source); `.env.local` uses `rzp_test` keys only (no live charges on the rejected account); payment backend (order creation, ownership checks, signature verification, rate limiting) has **no bugs found**.

**Conclusion:** This is a positioning/wording problem, not a code problem. The payment logic needs zero changes.

---

## Division of responsibility

### What Devin (Windsurf) will do — after approval

All code and content changes listed in Phases 1–4 below, plus verification builds. No deploys, no commits, and no live payment tests unless explicitly asked.

### What the owner (you) must do — cannot be done by Devin

Listed in Phase 5. These are legal, KYC, and account actions only you can perform.

---

## PHASE 1 — Public website cleanup (Devin)

Goal: a Razorpay/Cashfree reviewer sees one clear product — **paid listing plans on a city directory**.

### 1.1 Homepage (`website/src/app/page.tsx`)

- Remove the "No Brokerage / Rent Houses" tile from the top row.
- Change "Kurnool Bazaar • Buy & Sell" heading to "Community notices".
- Add one line: these are free posts; Kurnool One does not sell items or handle money.
- Remove the entire Partner Program banner (₹50–₹250 commission, UPI payouts, dashboard links).

**Done when:** homepage shows no commission amounts, no "Buy & Sell" heading, no "No Brokerage" tile.

### 1.2 Footer & navigation

| Change | File |
|---|---|
| First sentence → "Kurnool One sells a digital listing on its own city directory." | `website/src/components/Footer.tsx` |
| Move "Rent Houses" to a short "Community boards" line | `Footer.tsx` |
| Remove "Partner Program" and "Partner Program Terms" links | `Footer.tsx` |
| Rename nav "Rent Houses" → "To-Let board" | `Navbar.tsx`, `MobileBottomNav.tsx` |

### 1.3 Pricing, Terms, Shipping, Refund, Disclaimer

Add this paragraph at the top of each page:

> Kurnool One charges only for a listing plan. ₹399 or ₹999 for a business. ₹199 or ₹499 for a professional. The listing goes live on the website and app after payment. Kurnool One does not collect rent, deposits, item prices, or brokerage.

Rewordings:

| Current wording | Replacement | File |
|---|---|---|
| "Live Customer Leads" | "Call and WhatsApp buttons on your listing, plus a log of people who tapped them" | `pricing/page.tsx` |
| "Unlocking of direct WhatsApp customer leads" | "Your Call and WhatsApp buttons are shown on the listing" | `shipping-policy/page.tsx` |
| Terms §3 leading with "intermediary" for classified sellers | Put paid-listing sentence first; keep "Kurnool One is not the shop, landlord, or seller" | `terms/page.tsx` |
| "Buy & Sell Marketplace" disclaimer | "Free community notice board. Kurnool One does not sell these items." | `disclaimer/page.tsx` |
| Rent page brokerage phrasing | "Free board. Rent, deposit, and brokerage are paid directly between landlord and tenant." | `rent/page.tsx` |
| Bazaar tab | "Meet in person. Kurnool One does not hold the item price." | `offers/page.tsx` |

### 1.4 Partner pages — keep functional, stop advertising

- Add `noindex` to `website/src/app/partner/layout.tsx` and `partner-terms/page.tsx`.
- Change title "Earn ₹100 per Referral" → "Partner account".
- Add sentence: commission is paid by Kurnool One from its own revenue, not collected via the payment gateway.
- `/partner` stays reachable for existing partners; removed from homepage/footer.

### 1.5 Payment naming (`website/src/app/api/payments/create-order/route.ts`)

Rename `PLAN_PRICES` display names to:

- `Kurnool One Business Listing — 6 months`
- `Kurnool One Business Listing — 1 year`
- `Kurnool One Professional Listing — 6 months`
- `Kurnool One Professional Listing — 1 year`

Amounts stay **39900 / 99900 / 19900 / 49900 paise**. Order notes stay `planId`, listing id, `userId` — no leads/rent/bazaar/commission words. Checkout display name stays "Kurnool One" until GST legal name is confirmed.

**Files touched (Phase 1): ~12 files, text/metadata only. Zero payment-logic changes.**

---

## PHASE 2 — Logged-in dashboards + Android app (Devin)

Same wording rules, applied after login and inside the app. Ships with already-bumped v1.0.3 / versionCode 4 build.

| Surface | Files | Change |
|---|---|---|
| Web dashboards | `business/dashboard/page.tsx`, `professional/dashboard/page.tsx` | "Customer/Client Leads" → "Inquiries" |
| App manage screens | `frontend/src/screens/ManageBusinessScreen.tsx`, `ManageProfessionalScreen.tsx` | Same rename (EN + Telugu labels) |
| App legal screens | `TermsScreen.tsx`, `PrivacyPolicyScreen.tsx`, `DisclaimerScreen.tsx` | Same paid-listing paragraph as website |
| App partner screen | `PartnerProgramScreen.tsx`, `ProfileScreen.tsx` | Remove "0% lead commission"/"Earn ₹50–₹250"; state payout comes from Kurnool One revenue to partner's own UPI |
| Plan feature strings | `frontend/src/services/directoryService.ts`, `website/src/services/directoryService.ts` | "Live customer leads dashboard" → "Call & WhatsApp inquiry log" |
| App home/bazaar labels | `HomeScreen.tsx` | "Kurnool Bazaar • Buy & Sell" → "Community notices" |
| App disclaimer | `DisclaimerScreen.tsx` | Marketplace disclaimer → free community notice board wording |

Admin panel (`website/src/app/admin/**`) keeps internal "leads" wording — not public.

**Files touched (Phase 2): ~8 files.**

---

## PHASE 3 — Legal name standardization (Devin — ONLY after owner supplies GST certificate)

**Blocked on owner input.** Once the exact legal name + GSTIN from the GST/Udyam certificate are provided, replace "M PAUL PEARS" in one pass across:

- `Footer.tsx`, `contact/page.tsx`, `pricing/page.tsx`, `terms/page.tsx`, `privacy/page.tsx`, `disclaimer/page.tsx`, `refund-policy/page.tsx`, `shipping-policy/page.tsx`
- `frontend/src/screens/TermsScreen.tsx`, `PrivacyPolicyScreen.tsx`, `DisclaimerScreen.tsx`
- Razorpay/Cashfree checkout `name` in `webRazorpay.ts` (or new gateway equivalent)

Display as "Operated by [legal name]", GSTIN + existing address (44-72-A2, Prakash Nagar, Kurnool – 518004). **Do not guess the spelling — it must match PAN/bank/GST certificate exactly.**

---

## PHASE 4 — Verification before deploy (Devin)

1. Grep sweep of public pages for: `customer leads`, `Buy & Sell`, `No Brokerage`, `UPI payout`, `Earn ₹`, `blood`, `donor`, `brokerage`, `marketplace`.
2. `npm run build` in `website/` — must pass clean.
3. Visual check: homepage, pricing, terms, shipping, `/rent`, `/offers`, footer — confirm paid-product sentence and no partner/commission banners.
4. Test-mode checkout for one plan — confirm description shows a clean listing name and amount unchanged. **Test keys only (`rzp_test`); never run live charge on rejected merchant ID.**
5. Owner dashboard check: tab says "Inquiries"; Call/WhatsApp inquiry logging still works.
6. Mobile-width check: menu still reaches to-let board and offers.
7. Only after all pass → website deploy (owner triggers or approves).

---

## PHASE 5 — Owner actions (cannot be done by Devin)

| # | Action | Why |
|---|---|---|
| 1 | **Confirm exact legal entity name** as on PAN/GST/Udyam certificate | PG KYC auto-rejects on name mismatch; resolves "PEARS M PAUL" vs "M PAUL PEARS" vs "LLP" confusion |
| 2 | **Register Udyam (MSME)** — free at udyamregistration.gov.in | Business proof for PG KYC; no cost, no GST needed |
| 3 | **Decide GST**: not mandatory below ₹20L/yr services turnover; optional but recommended for B2B credibility and ITC | Your call; Devin can add GSTIN field to site once you have it |
| 4 | **Apply to Cashfree first** (merchant.cashfree.com) — category: services/classified advertising; attach cleaned website URL after Phase 1 deploys | Cheapest fees (~1.95%, currently 0% promo for new merchants up to ₹20L GMV), settlement account in same name as KYC |
| 5 | **Retry Razorpay** (new account, do NOT reuse rejected acc_TgzT78NRpBY6WE) — subcategory `services → services_classifieds` or `ad_and_marketing` | Category exists; prior rejection was content-driven, now fixable |
| 6 | **Keep settlement bank account in the same name** as the PG KYC entity | PG compliance requirement |
| 7 | **Review marketplace exposure**: rent + bazaar boards may trigger Consumer Protection E-Commerce Rules 2020 "marketplace" obligations (display seller info). Decide: keep boards with clearer disclaimers (already planned) or remove | Legal risk decision only you can make |
| 8 | **Approve this plan** before Devin touches any file | Per your instruction |

---

## Payment gateway recommendation (summary)

| Gateway | Verdict |
|---|---|
| **Cashfree** | **Apply first.** ~1.95% (0% promo now), T+1 settlement, instant at ~0.30%, directory/advertising not prohibited, simple KYC |
| **Razorpay** | **Retry second**, after site cleanup + new account under `services_classifieds`. Prior account stays closed |
| **BillDesk** | Not recommended — enterprise-focused, prefers companies, slower onboarding |
| Easebuzz/Instamojo | Backup only if both above fail |

**Strategy:** one gateway, website-only checkout, app stays consumption-only (Play-compliant). Do not add in-app payments.

---

## Suggested order of execution

1. Owner approves this plan + answers the two open questions (entity name spelling, marketplace-board decision).
2. Devin: Phase 1 (public website) → Phase 2 (dashboards + app).
3. Devin: Phase 4 verification (build + grep + test-mode checkout).
4. Owner: deploy website (or approve Devin to).
5. Owner: Phase 5 actions 2–6 (Udyam, Cashfree, Razorpay retry).
6. Devin: Phase 3 legal-name pass once GST/Udyam certificate spelling is supplied.
7. Go-live: whichever gateway approves first; keep the other as backup.

---

## Open questions for owner

1. Entity name spelling on PAN/GST/Udyam certificate? (blocks Phase 3 and PG KYC)
2. Keep rent + bazaar boards with disclaimers, or remove them entirely to minimize marketplace-rule exposure?
3. Apply Cashfree-only, or both Cashfree and Razorpay in parallel?
