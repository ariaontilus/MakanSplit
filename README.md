# MakanSplit

Bill-splitting web and Android app built for Malaysian dining. Scan a restaurant receipt with Gemini Vision, assign items to friends, split SST and service charge proportionally, and share payment breakdowns with DuitNow details via WhatsApp.

## Features

- **Receipt Scanning (OCR)**: Upload or capture a JPEG/PNG receipt (max 10 MB). Server-side extraction via Gemini Vision parses line items, quantities, prices, SST (6%/8%), service charge (10%), and rounding, with printed-total verification.
- **Interactive Splitting**: Assign items 1:1 or across multiple diners. Adjust SST rate/amount, service charge rate/amount, or rounding directly on the bill.
- **Friends & Contacts**: Add diners manually or import from phone contacts (Web Contact Picker API with `.vcf` vCard fallback).
- **WhatsApp Sharing & Guest View**: Generate itemized WhatsApp messages with Malaysian phone normalization (`wa.me/60...`), bank transfer info, DuitNow ID, and a shareable `#guest=...` link that opens a read-only payment summary without login.
- **Profiles & Settlement**: Store bank details, DuitNow ID, and DuitNow QR image. Track pending vs. settled bills and export history to CSV.
- **Auth & Security**: Supabase Auth (email/password, 10-character minimum, PDPA consent checkbox, password reset), Row Level Security (`auth.uid()`), magic-byte image validation, client-side EXIF stripping, rate limiting, and `X-Content-Type-Options: nosniff`.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express (`server.js`), `@google/genai` (`gemini-3.8-flash`)
- **Database & Auth**: Supabase (PostgreSQL + RLS)
- **Mobile**: Capacitor (Android)

## Project Structure

```text
├── android/              # Capacitor Android project
├── src/
│   ├── components/       # UI views (Auth, Dashboard, SplitFlow, Guest, Groups, Activity, Profile, Modals)
│   ├── types/            # TypeScript definitions
│   └── utils/            # API/Supabase helpers and split calculation logic
├── supabase/init.sql     # Database schema, grants, and RLS policies
├── server.js             # Express API (auth + Gemini Vision OCR endpoint)
└── vite.config.ts        # Vite config with /api proxy to port 5000
```

## Setup

### 1. Database

Run [supabase/init.sql](supabase/init.sql) in your Supabase project's **SQL Editor**. It creates and secures the `profiles`, `friends`, and `bills` tables with strict RLS policies.

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
GEMINI_API_KEY=<your-gemini-api-key>
PORT=5000
```

Optional:
- `GEMINI_MODEL` — defaults to `gemini-3.8-flash`
- `VITE_API_BASE_URL` — set to your deployed backend URL when building for production or Android

### 3. Install & Run

```bash
npm install
```

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — API & OCR server (http://localhost:5000)
npm run server

# Terminal 2 — Web app (http://localhost:3000)
npm run dev
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with `/api` proxy |
| `npm run server` | Start Express backend (`server.js`) |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

## Deployment Notes

- Never commit `.env` (already excluded via `.gitignore`).
- Host the frontend on HTTPS (e.g., Vercel or Netlify) so generated WhatsApp guest links work on other devices.
- Host `server.js` on a Node.js service and set `VITE_API_BASE_URL` before running `npm run build` for web or Android (`npx cap sync android`).
