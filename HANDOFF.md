# Wiebe Family Archive — Owner Go-Live & Handoff Guide

This modernized edition of **wiebefamily.org/interest.htm** preserves all 101 public-domain essays and video scripts verbatim alongside the complete 27-book **Garth's Hyper-literal Translation (GHT)** New Testament, Byzantine Koine Greek interlinear & Strong's concordance, 66-book Scripture Index of Essays, offline PWA support, and automatic permanent (`301`) redirects for every legacy `.htm` and `.txt` URL.

---

## 1. Environment Variables for Go-Live

Configure the following server-side secrets/variables in your hosting environment (Cloud Run, Fly.io, Render, Railway, or Node VPS). Never commit real secrets to git.

| Variable | Required? | Purpose |
| --- | --- | --- |
| `CANONICAL_ORIGIN` | Recommended | Set to `https://www.wiebefamily.org` once your custom domain is live. Ensures `robots.txt`, `sitemap.xml`, canonical tags, and OpenGraph social share cards all point to your real domain. |
| `CONTACT_SIGNING_SECRET` | Recommended | Any random 32+ character string used to sign contact form anti-CSRF tokens across server restarts. |
| `RESEND_API_KEY` | For live email | API key from [resend.com](https://resend.com) (free tier includes 3,000 emails/month). Leave blank to keep the form in Verified Preview Mode. |
| `CONTACT_TO_EMAIL` | For live email | Destination inbox for reader correspondence (never exposed to visitors or scrapers in browser code). |
| `CONTACT_FROM_EMAIL` | Optional | Verified sender address on your domain, e.g. `archive@wiebefamily.org`. Defaults to `onboarding@resend.dev` for testing if omitted. |

---

## 2. Activating Live Contact Form Email Delivery (2 Minutes)

1. Create a free account at **resend.com** and verify the `wiebefamily.org` domain (or test first with Resend's default sender).
2. Generate a sending API key and add `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, and `CONTACT_FROM_EMAIL` to your server environment variables.
3. Restart or redeploy the app.
   - The contact form automatically switches from **Preview Mode** to **Direct Email Delivery**—no code edits needed.
   - Reader replies use the visitor's address in `Reply-To`, while keeping your personal email address completely hidden from the public web.
   - Built-in spam protections remain active automatically (signed one-time session tokens, human dwell-time check, honeypot trap, same-origin check, and 5-per-15-minute IP rate limiting).

---

## 3. Pointing `wiebefamily.org` to the Live Deployment

1. Deploy with `npm run build` and `npm start` (runs `server.ts` on `PORT`, defaulting to `3000`).
2. Attach `www.wiebefamily.org` (and redirect apex `wiebefamily.org` → `https://www.wiebefamily.org`) in your hosting provider's Custom Domains settings and update DNS records (`A`/`AAAA` or `CNAME`).
3. Set `CANONICAL_ORIGIN=https://www.wiebefamily.org`.
4. **Legacy URL Preservation**: Every historic `wiebefamily.org/*.htm` and `*.txt` link from 1996 onward (including `/interest.htm`, `/GHT.htm`, `/faith.htm`, etc.) is mapped to a permanent HTTP `301` redirect in `data/archive-manifest.json` so search-engine rankings and decades-old bookmarks keep working seamlessly.

---

## 4. Quick Post-Deploy Verification Checklist

Run these three checks after deploying to `https://www.wiebefamily.org`:

1. **Health & Email Status**:
   ```bash
   curl -fsS https://www.wiebefamily.org/api/health
   ```
   Confirm `"ok": true`, `"articles": 101`, `"ghtVerses": 7956`, `"legacyRedirects"` > 0, and `"emailDeliveryActive": true`.

2. **Legacy 301 Redirect Check**:
   ```bash
   curl -I https://www.wiebefamily.org/interest.htm
   ```
   Confirm `HTTP/2 301` redirecting cleanly to `/`.

3. **Sitemap & Social Metadata**:
   - Visit `https://www.wiebefamily.org/sitemap.xml` (lists 129 URLs: home, 27 GHT books, and 101 essays).
   - Submit `https://www.wiebefamily.org/sitemap.xml` in Google Search Console.
   - Send one test note through the Correspondence form and confirm it arrives in your inbox with `Reply-To` set to the sender.
