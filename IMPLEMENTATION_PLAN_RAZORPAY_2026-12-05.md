# Kurnool One — Razorpay Website Implementation Plan

**Status:** Suggested only. Not implemented.  
**Suggested by:** Cursor  
**Date:** 5 December 2026  
**Project:** Kurnool One (`kurnoolone.com`)

---

## Reminder — cross-check later

- This implementation plan was **suggested by Cursor** on 5 December 2026.
- Nothing in this file has been applied to the website or the Android app yet.
- **Cross-check this plan later in Antigravity** before anyone starts the work.
- Do not treat this file as an approved change list until that cross-check is done.
- The closed Razorpay ticket is **#22235374**. Do not reopen it as part of this plan.

---

## How it is now

Kurnool One is live at [https://kurnoolone.com](https://kurnoolone.com/).

Shops and professionals can list themselves. Citizens can browse, call, and WhatsApp. There are also free boards for house rent and for people posting their own items (Kurnool Bazaar), plus a partner page where someone can earn a commission for referring a shop.

The only thing a customer pays Kurnool One for is a listing plan:

| Who | Plan | Price |
| --- | --- | --- |
| Business | 6 months | ₹399 |
| Business | 1 year | ₹999 |
| Professional | 6 months | ₹199 |
| Professional | 1 year | ₹499 |

Payment is meant to happen on the website through Razorpay. The Android app no longer takes payment inside the app (consumption-only, changed 5 December 2026).

Razorpay refused to turn payments on for `https://kurnoolone.com/` on the existing account under **PEARS M PAUL**. Their mail (ticket **#22235374**, closed 5 December 2026, 8:16 AM) says the website’s business model is outside the categories that account is allowed to use, and that a different line of business needs a new Razorpay account.

The payment button is not the problem. On the first screen a reviewer sees four different businesses at once:

1. A city directory that sells listing plans.
2. A house-rent board titled **No Brokerage**.
3. A buy-and-sell market (**Kurnool Bazaar • Buy & Sell**) with prices on the photos.
4. A banner that says **Earn ₹50 – ₹250** and **monthly UPI payouts**.

The public pages also say **customer leads**, which reads like Kurnool One is selling people’s phone numbers. The footer says the owner is **M PAUL PEARS**, while the Razorpay account in the mail is **PEARS M PAUL**.

Listing plans, the rent board, and the bazaar can all stay. The job of this plan is to make the public website say one clear thing: **the payment is only for a listing on Kurnool One.**

---

## What will not change

- Plan prices stay ₹399, ₹999, ₹199, and ₹499. They stay one-time payments on the website only.
- The Android app stays consumption-only. No Razorpay inside the app.
- `/rent` and Kurnool Bazaar stay available and free. Nobody pays Kurnool One for a house or a bazaar item.
- The partner ledger and UPI payout flow stay. They move off the public homepage and footer.
- Firestore field names such as `leads` stay. Only the words a visitor or a Razorpay reviewer can read will change.
- Ticket #22235374 stays closed. Opening a new Razorpay account is not part of this code work.
- The owner name stays **M PAUL PEARS** until the exact name and GSTIN from the GST certificate are provided. Do not guess that spelling.

---

## Change first — public website only

This is the first batch. A reviewer sees these pages before any login.

### 1. Homepage

File: `website/src/app/page.tsx`

- Remove the **No Brokerage / Rent Houses** box from the top row.
- Change **Kurnool Bazaar • Buy & Sell** to **Community notices**.
- Add one line on that section: these are free posts, and Kurnool One does not sell the item or take the money.
- Remove the whole partner banner (**Earn ₹50 – ₹250 Commission**, **monthly UPI payouts**, **Open Partner Dashboard**, **View Commission Tiers**).

Done when the homepage no longer shows a commission amount, a “Buy & Sell” heading, or a “No Brokerage” tile.

### 2. Footer and menu

| Change | File |
| --- | --- |
| First sentence becomes: Kurnool One sells a digital listing on its own city directory. | `website/src/components/Footer.tsx` |
| Move **Rent Houses** out of the main explore list into a short “Community boards” line. | `website/src/components/Footer.tsx` |
| Remove **Partner Program** and **Partner Program Terms** from the footer. | `website/src/components/Footer.tsx` |
| Rename the nav item **Rent Houses** to **To-Let board**. | `website/src/components/Navbar.tsx` and `website/src/components/MobileBottomNav.tsx` |

### 3. Pricing, Terms, Shipping, Refund

Add the same short paragraph at the top of each of these pages:

> Kurnool One charges only for a listing plan. ₹399 or ₹999 for a business. ₹199 or ₹499 for a professional. It goes live on the website and the app after payment. Kurnool One does not collect rent, deposits, item prices, or brokerage.

Then replace the phrases that read as a lead database or a marketplace.

| Current wording | Replacement | File |
| --- | --- | --- |
| “Live Customer Leads” on the four plans | “Call and WhatsApp buttons on your listing, plus a log of people who tapped them” | `website/src/app/pricing/page.tsx` |
| “Unlocking of direct WhatsApp customer leads” | “Your Call and WhatsApp buttons are shown on the listing” | `website/src/app/shipping-policy/page.tsx` |
| Terms section 3, which leads with “intermediary” for classified sellers and property owners | Keep the sentence that Kurnool One is not the shop, the landlord, or the seller. Put the paid-listing sentence above it. | `website/src/app/terms/page.tsx` |
| Disclaimer “Buy & Sell Marketplace” | “Free community notice board. Kurnool One does not sell these items.” | `website/src/app/disclaimer/page.tsx` |
| “WhatsApp Number (For Instant Leads)” | “WhatsApp number shown on your listing” | `website/src/app/register-business/page.tsx` (and the professional register page if it uses the same label) |
| The same “customer leads” feature lines | Same Call / WhatsApp wording | `website/src/services/directoryService.ts` |

Also add the same paid-listing paragraph on `website/src/app/refund-policy/page.tsx` if it is not already clear that the fee is only for a listing plan. Leave the refund rule as it is: one-time plans, refund for a duplicate charge or a failed activation reported within 7 days.

### 4. Rent page and Bazaar tab

| Page | Notice to add | File |
| --- | --- | --- |
| House rent | This board is free. Rent, deposit, and brokerage are paid directly between landlord and tenant. | `website/src/app/rent/page.tsx` |
| Bazaar tab | Meet in person. Kurnool One does not hold the item price. | `website/src/app/offers/page.tsx` |

Shop offers posted by a listed business stay under **Offers**. Those are advertisements for the shop, which matches a listing plan.

### 5. Partner pages — keep them, stop advertising them

- Set `noindex` in `website/src/app/partner/layout.tsx` and on `website/src/app/partner-terms/page.tsx`.
- Change the partner title from “Earn ₹100 per Referral” to “Partner account”.
- Add one sentence on the partner page: commission is paid later by Kurnool One from its own revenue, and it is not collected in the Razorpay checkout.
- `/partner` stays available for people who already have an account. It is removed from the homepage and the footer in steps 1 and 2.

### 6. Payment name on Razorpay checkout

File: `website/src/app/api/payments/create-order/route.ts` (`PLAN_PRICES`)

The receipt and the description in `website/src/utils/webRazorpay.ts` should show only one of these:

- Kurnool One Business Listing — 6 months — ₹399
- Kurnool One Business Listing — 1 year — ₹999
- Kurnool One Professional Listing — 6 months — ₹199
- Kurnool One Professional Listing — 1 year — ₹499

Amounts in paise stay **39900**, **99900**, **19900**, and **49900**. Order notes stay `planId`, listing id, and user id. Do not put the words leads, rent, bazaar, or commission in the notes.

Leave the checkout display name as **Kurnool One** until the GST legal name is confirmed. Then set it to that legal name.

---

## Change second — after the public site is clear

A reviewer can still open these after login, and Google Play can read the app text. Use the same words as the website. Change visible English and Telugu labels only.

| Surface | Files |
| --- | --- |
| Website owner dashboards: “Customer Leads” and “Client Leads” become “Inquiries” | `website/src/app/business/dashboard/page.tsx`, `website/src/app/professional/dashboard/page.tsx` |
| App manage screens, same rename | `frontend/src/screens/ManageBusinessScreen.tsx`, `frontend/src/screens/ManageProfessionalScreen.tsx` |
| App terms, privacy, and disclaimer: same paid-listing paragraph as the website | `frontend/src/screens/TermsScreen.tsx`, `frontend/src/screens/PrivacyPolicyScreen.tsx`, `frontend/src/screens/DisclaimerScreen.tsx` |
| Partner screen: remove “0% lead commission”. State that the payout is from Kurnool One, after payment, to the partner’s own UPI. | `frontend/src/screens/PartnerProgramScreen.tsx` |
| App plan feature strings | `frontend/src/services/directoryService.ts` |

Admin screens can keep the word “leads” internally. Those pages are not public.

The app wording ships with the **1.0.3** build (`frontend/app.json` version **1.0.3**, version code **4**). That version bump is already edited locally and is not committed. Commit it only when a commit is explicitly requested.

---

## Change last — legal name, only after the GST certificate

When the exact legal name and GSTIN are provided, replace **M PAUL PEARS** in one pass:

- `website/src/components/Footer.tsx`
- `website/src/app/contact/page.tsx`
- `website/src/app/pricing/page.tsx`
- `website/src/app/terms/page.tsx`
- `website/src/app/privacy/page.tsx`
- `website/src/app/disclaimer/page.tsx`
- `website/src/app/refund-policy/page.tsx`
- `website/src/app/shipping-policy/page.tsx`
- `frontend/src/screens/TermsScreen.tsx`
- `frontend/src/screens/PrivacyPolicyScreen.tsx`
- `frontend/src/screens/DisclaimerScreen.tsx`
- Razorpay checkout `name` in `website/src/utils/webRazorpay.ts`

Show it as “Operated by [legal name]”, with the GSTIN and the existing address: 44-72-A2, Prakash Nagar, Kurnool, Andhra Pradesh – 518004. The grievance officer can remain a person. The merchant line must be the registered entity (the LLP named on the certificate).

---

## Check before any deploy

1. Open the homepage, pricing, terms, shipping, `/rent`, `/offers?tab=bazaar`, and the footer. Confirm the paid-product sentence. Confirm the homepage has no commission banner and no “Buy & Sell” heading.
2. Search the public pages for “customer leads”, “Buy & Sell”, “No Brokerage”, “UPI payouts”, and “Earn ₹”.
3. Sign in and open checkout for one plan. Confirm the Razorpay description is one of the four listing names and the amount is unchanged. Use test mode if the live keys are still the ones on the rejected account. Do not run a live charge on the rejected merchant ID.
4. Open the business dashboard and confirm the tab says Inquiries, and that Call and WhatsApp still save an inquiry.
5. On a phone-width window, confirm the menu still reaches the to-let board and offers.

Deploy the website only after that check.

---

## After the site is live (not part of the code work)

Open a new Razorpay account only if this LLP’s GST and deed cover a digital directory or advertising. Choose the services classifieds / advertising category. The website, GSTIN, and bank account must all be that same LLP. The four listing plans are the only thing that account should process.

Rent posting, bazaar notices, and partner payouts stay outside Razorpay.

---

## Suggested order of work

1. Homepage, footer, and menu (first batch, steps 1–2).
2. Pricing, terms, shipping, refund, disclaimer, and register-form label (step 3).
3. Rent notice, bazaar notice, and partner `noindex` (steps 4–5).
4. The four Razorpay listing names (step 6).
5. Logged-in dashboards and the Android app (second batch).
6. Legal name and GSTIN, only after the certificate spelling is supplied (last batch).
7. Browser check, then website deploy.

Start only after this file has been cross-checked in Antigravity.
