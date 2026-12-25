# Wiebe Family Archive

A fast, accessible, offline-ready modernization of **[wiebefamily.org](https://www.wiebefamily.org/interest.htm)** — preserving Garth D. & BonnieJean P. Wiebe's public-domain biblical translations, theological essays, video index, and curated creation-science & worldview links (online since 1996).

Designed to run seamlessly in **two deployment modes** with zero feature loss:
- **Static GitHub Pages** (`npm run build:pages`) — deploys automatically via GitHub Actions with pre-built static indexes, client-side search & concordance, PWA offline caching, and all 107 legacy `.htm` redirects.
- **Full-Stack Node.js / Express** (`npm run build && npm start`) — adds server-side API indexing, dynamic per-essay/per-verse OpenGraph meta tags, and direct Resend email delivery.

---

## Key Features

### 1. GHT New Testament & Byzantine Greek Interlinear Reader
- **All 27 New Testament Books (7,956 verses)**: Read Garth's Hyper-literal Translation (**GHT**) side-by-side with Regular English (**World English Bible — WEB**) and **Byzantine Majority Text Koine Greek** (7,949 Greek verses, ~138,000 word tokens).
- **Interactive Grammar & Strong's Lexicon**: Click any Greek word to inspect its **Strong's Greek number** (full 5,523-entry public-domain dictionary), **Robinson morphological parsing**, transliteration, and literal gloss.
- **Full 27-Book Strong's Concordance**: View every New Testament occurrence of any Greek Strong's number with per-book distribution, Greek inflected forms, and cross-referenced essays.
- **Bidirectional Cross-References**: Verses in the GHT reader automatically link to Garth's topical essays that cite them; Scripture citations inside essays open interactive verse previews.
- **Display & Reading Modes**: Toggle GHT notation (`Readable` vs `Exact ASCII`), parallel columns, **Light / Warm Sepia / Dark** reading themes (available in the top navigation bar and inside the essay reader), keyboard shortcuts (`?`, `Cmd/Ctrl+K`), and browser **Read Aloud** speech synthesis with adjustable playback speed.

### 2. Complete Verbatim Writings Archive (101 Essays · 452,000+ Words)
- **Full-Text Search**: Instant diacritic-insensitive search across every essay, Strong's code, and Greek term, with ranked snippets and in-essay match highlighting.
- **66-Book Scripture Index of Essays**: Browse all 66 canonical Old & New Testament books (58 cited books, 662 essay links, 1,649 passage citations) to discover every essay referencing a given book.
- **Related Essays & Table of Contents**: Automatic cross-referenced reading recommendations, deep-linked headings, inline image zoom lightbox, and preserved verbatim formatting (tables, charts, blockquotes, and original notes).
- **Exports & Offline Reading**: Download any essay as a **Unicode PDF** (with embedded DejaVu serif/sans fonts for polytonic Greek & Hebrew), **Plain Text (`.txt`)**, or clean **Print View** (`Ctrl/Cmd+P`).

### 3. Video Index, Curated Links & Personal Study Notebook
- **65 Indexed Teaching Videos**: Searchable index of Garth D. Wiebe's YouTube (`@GarthDWiebe`) and Vimeo teachings, including runtimes and Spanish editions.
- **Personal Study Notebook (Local-Only)**: Save favorite verses, essay bookmarks, and personal study notes privately in your browser (`localStorage`), with JSON backup/restore and printable Unicode PDF study sheets — no account or cloud database required.
- **Progressive Web App (PWA)**: Installable on desktop and mobile with Workbox caching for offline reading of visited essays, GHT books, Greek interlinear data, and PDF fonts.
- **107 Legacy URL Redirects**: Every historical `wiebefamily.org/*.htm` and `*.txt` link (`interest.htm`, `faith.htm`, `GHT.htm`, `Acts_2-38_baptism.htm`, etc.) redirects cleanly to the matching modern essay or GHT passage.

---

## Deploying to GitHub Pages (Recommended)

This repository includes a ready-to-run workflow at `.github/workflows/deploy-pages.yml` that automatically detects your repository base path (e.g. `https://<username>.github.io/<repo>/`) **or** your custom domain (e.g. `https://www.wiebefamily.org/`).

### One-Time Setup on GitHub
1. Push this repository to GitHub (on `main` or `master`).
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.

That's it! GitHub Actions will automatically build and publish the site on every push to `main`/`master` (or whenever you trigger it manually from the **Actions** tab).

### Using a Custom Domain (e.g., `www.wiebefamily.org`)
1. **Configure DNS** at your domain registrar:
   - **`CNAME` record** for `www` → `<username>.github.io`
   - **Apex `A` records** for `@` (`wiebefamily.org`) → GitHub Pages IPs: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
2. **Set `CUSTOM_DOMAIN` in GitHub Actions** (optional, recommended):
   - Go to **Settings → Secrets and variables → Actions → Variables** and add a **Repository variable**:
     - Name: `CUSTOM_DOMAIN`
     - Value: `www.wiebefamily.org`
   - On the next build, the workflow automatically emits `dist/CNAME` and rebuilds all asset paths, `sitemap.xml`, `robots.txt`, OpenGraph tags, and PWA paths at root `/` for `https://www.wiebefamily.org/`. (Alternatively, you can commit a root `CNAME` file containing `www.wiebefamily.org`.)
3. In GitHub **Settings → Pages → Custom domain**, enter `www.wiebefamily.org`, save, and enable **Enforce HTTPS** once DNS verification completes.

---

## Contact Form Email Delivery

Raw family email addresses are never published in the page markup to protect against automated spam scrapers. The correspondence form works out of the box in all hosting modes:

### Option A: GitHub Pages (Static Hosting) — Formspree
Without any configuration, the contact form validates all fields and offers a one-click **Copy Formatted Inquiry** action.

To enable direct email delivery on static GitHub Pages:
1. Create a free form endpoint at [formspree.io](https://formspree.io/) pointing to the recipient email address.
2. In your GitHub repository, go to **Settings → Secrets and variables → Actions → Variables** and add a **Repository variable**:
   - Name: `VITE_FORMSPREE_ENDPOINT`
   - Value: `https://formspree.io/f/xxxxxxxx` (your Formspree form URL)
3. Re-run the GitHub Pages workflow.

### Option B: Full-Stack Node.js Hosting — Resend
When running the Express server (`server.ts`) on a Node host (Cloud Run, Fly.io, Render, Railway, VPS), set these environment variables (see `.env.example`):

```env
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxx
CONTACT_TO_EMAIL=recipient@wiebefamily.org
CONTACT_FROM_EMAIL=Wiebe Family Archive <noreply@wiebefamily.org>
CANONICAL_ORIGIN=https://www.wiebefamily.org
CONTACT_SIGNING_SECRET=replace-with-32-plus-char-random-secret
```

When `RESEND_API_KEY` is omitted on a Node server, the form automatically runs in **Verified Preview Mode** (performing full HMAC CSRF token, honeypot, timing, and rate-limit validation without sending external emails).

---

## Local Development

### Prerequisites
- **Node.js 22+** and **npm**

### Install & Run
```bash
# Install dependencies
npm install

# Start the full-stack Express + Vite dev server on http://localhost:3000
npm run dev
```

### Build & Verify
```bash
# Type-check with TypeScript
npm run lint

# Build standard production bundle (for Express / Node hosting)
npm run build
NODE_ENV=production npm start

# Build static GitHub Pages bundle (with static-api/, redirects, 404.html, sitemap.xml)
npm run build:pages

# Test a GitHub Pages subpath build locally
VITE_BASE_PATH=/wiebe-archive/ SITE_ORIGIN=https://example.github.io npm run build:pages

# Test a custom-domain GitHub Pages build locally (emits dist/CNAME at root /)
CUSTOM_DOMAIN=www.wiebefamily.org npm run build:pages
npm run preview
```

---

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite development server on port `3000`. |
| `npm run build` | Builds the Vite production frontend bundle into `dist/`. |
| `npm run build:pages` | Builds the static GitHub Pages bundle (`VITE_STATIC_PAGES=true`) and generates `dist/static-api/*`, `.nojekyll`, `404.html`, `robots.txt`, `sitemap.xml`, and all 107 legacy `.htm` redirect stubs. |
| `npm start` | Starts the production Node/Express server (`node server.ts`). |
| `npm run preview` | Previews the built `dist/` bundle locally via Vite. |
| `npm run lint` | Runs TypeScript strict type-checking (`tsc --noEmit`). |
| `npm run clean` | Removes build artifacts (`dist/`). |

---

## Project Structure

```text
├── .github/workflows/
│   └── deploy-pages.yml         # Automated GitHub Pages build & deployment
├── data/
│   ├── archive-manifest.json    # Article IDs & 107 legacy URL redirects
│   └── search-index.json        # Full-text search index across all 101 essays
├── public/
│   ├── articles/                # 101 verbatim essay JSON documents
│   ├── downloads/               # Standalone archival reference PDFs
│   ├── fonts/                   # DejaVu Unicode TTF fonts for Greek/Hebrew PDF export
│   ├── ght/                     # 27 NT books (GHT + WEB) & 5,523-entry Strong's JSON
│   ├── ght-greek/               # 27 NT Byzantine Majority Text Greek interlinear JSON
│   └── media/                   # Archived charts & diagrams
├── scripts/
│   └── build-pages-static.ts    # Post-build static API, redirect & sitemap generator
├── src/
│   ├── components/              # GHT reader, essay reader, Scripture index, concordance, contact form
│   ├── data/                    # Catalog metadata, NT book metadata, Strong's lexicon
│   ├── hooks/                   # Read-aloud speech synthesis hook
│   ├── types/                   # Verbatim AST & study bookmark types
│   ├── utils/                   # Base-path asset resolver, static API fallback, PDF/TXT export, parser
│   ├── App.tsx                  # Main application layout & state
│   └── main.tsx                 # React entry point & PWA registration
├── server.ts                    # Optional Express server (full-stack API, dynamic SEO, Resend email)
├── vite.config.ts               # Vite + Tailwind CSS v4 + VitePWA configuration
├── HANDOFF.md                   # Go-live checklist for custom domain & email setup
└── .env.example                 # Environment variable template
```

---

## Public Domain & Data Acknowledgements

- **Writings & GHT New Testament**: All essays, translations, and study charts by **Garth D. Wiebe** (Maynard, Massachusetts) are dedicated to the **Public Domain (CC0 / No Rights Reserved)** per the original archive's explicit permission to copy, share, and distribute freely.
- **Regular English Parallel Text**: **World English Bible (WEB)** — Public Domain.
- **Greek Interlinear Text & Morphology**: **Byzantine Majority Text (Robinson-Pierpont)** with Strong's tagging and Robinson morphological parsing codes — Public Domain / open scholarly datasets.
- **Lexicon**: Public-domain **Strong's Greek Dictionary** (5,523 entries).
- **Unicode PDF Fonts**: **DejaVu Serif & DejaVu Sans** (Bitstream Vera / DejaVu free license).
