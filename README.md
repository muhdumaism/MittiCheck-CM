<div align="center">

<img src="public/icons/icon-512.png" alt="MittiCheck logo" width="112" height="112" />

# MittiCheck

### Soil Testing Appointment and Digital Report Access Portal

Book a soil test in a few taps, follow it with a unique code, and get a bilingual Soil Health report that anyone can verify by QR.

[![Live demo](https://img.shields.io/badge/Live_demo-mitti.uschat.fun-2f7a45?style=for-the-badge&logo=googlechrome&logoColor=white)](https://mitti.uschat.fun)

![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0f172a?style=flat-square&logo=tailwindcss&logoColor=38bdf8)
![Prisma](https://img.shields.io/badge/Prisma_6-2d3748?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169e1?style=flat-square&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ed?style=flat-square&logo=docker&logoColor=white)
![English | हिन्दी](https://img.shields.io/badge/English_|_हिन्दी-c97a3c?style=flat-square)

[Live demo](https://mitti.uschat.fun) · [Features](#-features) · [Tech stack](#-tech-stack) · [Architecture](#-architecture) · [Quick start](#-quick-start) · [Deploy](#-deploying-with-dokploy-docker)

</div>

---

## 🌱 About this project

MittiCheck is a community project built by **Group 13** as a mini project for the **Department of Artificial Intelligence & Machine Learning, Acharya Institute of Technology**, Soladevanahalli, Bengaluru – 560 107.

| Team | |
|---|---|
| 👥 Members | Avani S · Devika Devaraj · Jeswin George · Muhammed Umais M |
| 🎓 Guide | Nanditha Tarikeri, Teaching Assistant |

### Problem statement

Soil testing tells farmers about soil fertility, pH and available nutrients, but booking a test and collecting the report is often slow and manual:

- Booking a soil-testing appointment by hand takes time.
- Farmers find it hard to identify, track or find their bookings later.
- Lab, date, time and farm details need to be managed in one organised place.
- Testing charges differ from lab to lab and test to test.
- Preparing and handing out reports by hand delays the results.
- Soil-testing information and lab records are not kept in one central place.

A secure, easy-to-use platform is needed to connect farmers, lab staff and administrators.

### Objectives

1. Build a web platform for booking and scheduling soil-testing appointments, with a unique code to track each booking.
2. Give farmers, staff and administrators secure portals, each limited to what that role may do, for managing appointments and soil-testing information.
3. Generate structured PDF soil reports automatically and let farmers read and download them in English or Hindi.

## ✨ Features

<table>
<tr>
<td width="33%" valign="top">

**👨‍🌾 Farmer app** (`/app`)

- Phone + OTP login, no password
- Save farms and plots
- Pick a lab, test, date and time
- See the price before booking
- Unique booking code to track it
- Read and download the PDF report
- Crop-wise fertiliser advice
- Works on low-end phones; installable and usable offline

</td>
<td width="33%" valign="top">

**🧪 Lab staff & admin** (`/admin`)

- Booking queue and status changes
- Sample collection with sample codes
- Enter soil values; the report is built automatically
- Slot calendar with capacity limits
- Manage labs, staff, test types and prices
- Editable soil rating ranges
- CSV export, quick search, audit log
- Staff see only their own lab

</td>
<td width="33%" valign="top">

**🌍 Public pages**

- `/verify/<code>`: scan the report's QR to check it is genuine
- `/labs`: directory of 248 real Indian soil labs
- `/guide`: 27 soil parameters and 21 crop profiles explained
- `/data`: explore 100 real Indian soil samples
- Full English and Hindi throughout

</td>
</tr>
</table>

### How it works

```mermaid
flowchart TB
    subgraph S1 [📱 Farmer]
        direction LR
        A[Logs in with<br/>phone + OTP] --> B[Picks lab, test,<br/>date and time] --> C[Gets a unique<br/>booking code]
    end
    subgraph S2 [🧪 Lab]
        direction LR
        D[Collects<br/>the sample] --> E[Staff enter<br/>soil values] --> F[PDF report with QR<br/>English / Hindi]
    end
    subgraph S3 [📄 Report]
        direction LR
        G[Farmer reads and<br/>downloads it]
        H[Anyone can verify<br/>it by QR]
    end
    S1 --> S2 --> S3
```

## 🛠 Tech stack

| Layer | Technologies |
|---|---|
| **Framework** | [Next.js 15](https://nextjs.org) (App Router, Server Components, Server Actions) · [React 19](https://react.dev) · [TypeScript 6](https://www.typescriptlang.org) · Node.js |
| **Interface** | [Tailwind CSS 4](https://tailwindcss.com) · [Radix UI](https://www.radix-ui.com) (dialogs, menus, tabs) · [lucide-react](https://lucide.dev) icons · [cmdk](https://cmdk.paco.me) command palette · [Sonner](https://sonner.emilkowal.ski) toasts · [Recharts 3](https://recharts.org) charts |
| **Forms & validation** | [React Hook Form](https://react-hook-form.com) · [Zod 4](https://zod.dev) (the same rules on the browser and the server) |
| **Languages** | [next-intl](https://next-intl.dev) · English and Hindi message files · Manrope and Noto Sans Devanagari fonts |
| **Database** | [Prisma 6](https://www.prisma.io) ORM · PostgreSQL in production · SQLite for local development and demos |
| **Login & security** | Phone + OTP (codes stored only as HMAC hashes, 5-minute expiry, 5 tries) · signed JWT session cookies with [jose](https://github.com/panva/jose) · role checks for farmer, staff and admin · per-lab access for staff · audit log |
| **Reports** | [@react-pdf/renderer](https://react-pdf.org) server-side PDFs · [qrcode](https://github.com/soldair/node-qrcode) for verification QR codes |
| **Offline & mobile** | Web app manifest and service worker (installable, works offline) |
| **SMS** | Pluggable provider: console log by default, MSG91 ready to configure |
| **Testing & quality** | [Vitest](https://vitest.dev) unit tests · [Playwright](https://playwright.dev) end-to-end tests on desktop and mobile · ESLint 9 · TypeScript strict mode |
| **Deployment** | [Docker](https://www.docker.com) · [Dokploy](https://dokploy.com) · Traefik (HTTPS) · GitHub · Vercel supported too |
| **Data** | SOIL CARE collection of real Indian soil-testing datasets (labs, parameters, samples, crops) |

## 🏗 Architecture

[![Architecture diagram of muhdumaism/mitticheck-cm](https://gitdiagram.com/muhdumaism/mitticheck-cm/diagram.png)](https://gitdiagram.com/muhdumaism/mitticheck-cm?utm_source=readme&utm_medium=picture)

### Project structure

```text
├── src/
│   ├── app/            Pages and routes: landing, login, farmer app (/app), admin panel (/admin),
│   │                   public pages (/labs, /guide, /data, /verify) and API routes (/api)
│   ├── components/     Reusable UI, grouped by area (farmer, admin, booking, soil, landing, ui)
│   ├── lib/            Logic: auth & OTP, booking rules, PDF reports, SMS, soil ratings, datasets
│   ├── config/         Crops & doses, soil ranges, advice rules, ready-made labs and tests
│   ├── data/soilcare/  SOIL CARE datasets as JSON
│   ├── i18n/           Language loading
│   └── middleware.ts   Keeps each role in its own area
├── messages/           All on-screen text: en.json (English), hi.json (Hindi)
├── prisma/             Database schema and seed scripts
├── public/             Icons, images, dataset downloads, service worker
├── docker/             Container start-up script
├── scripts/            Data import, icon generation, test runner
├── tests/unit/         Vitest unit tests
└── e2e/                Playwright browser tests
```

## 🚀 Quick start

```bash
npm install
npm run db:reset   # creates prisma/dev.db and loads demo data (refuses to run against a non-SQLite DB unless SEED_ALLOW_REMOTE=1)
npm run dev        # http://localhost:3000
```

Copy `.env.example` to `.env` first if `.env` is missing.

### Demo logins (local demo data; OTP shown on screen and in the server console in dev)

| Role | Phone |
|---|---|
| Farmer (Ramesh Patil, Nashik) | 9800000001 |
| Lab staff, Nashik | 9000000002 |
| Lab staff, Ludhiana | 9000000003 |
| Admin | 9000000001 |

Any other 10-digit number signs up as a new farmer. Public verify page example: `/verify/DEMO0001`.

## ⚙️ Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | `file:./dev.db` (SQLite) or a Postgres URL |
| `SESSION_SECRET` | 32+ chars, signs session cookies and hashes OTPs |
| `CRON_SECRET` | protects `/api/cron/reminders` (Bearer header or `?secret=`) |
| `APP_URL` | public base URL, used in SMS links and QR codes |
| `SMS_PROVIDER` | `console` (default) or `msg91` |
| `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_TEMPLATE_<NAME>` / `MSG91_TEMPLATE_ID` | MSG91 stub (DLT templates) |
| `SHOW_DEV_OTP=1` | show OTPs on screen in a production demo using the console provider |

## 🧪 Scripts and tests

- `npm run lint`, `npm run typecheck`, `npm test` (Vitest: ratings, recommendations, rules, OTP, booking service including the 20-concurrent-bookings capacity test)
- `npm run test:e2e:install` once, then `npm run test:e2e` (builds into `.next-e2e`, uses `prisma/e2e.db`, port 3100)
- `node scripts/make-icons.mjs` regenerates PWA icons

## 🌐 Languages

Each `messages/<code>.json` is a language; add a file (copy `en.json`, translate, set `meta.languageName`) and rebuild. `tests/unit/i18n.test.ts` checks that every language has the same keys and placeholders.

## 📏 Soil rating ranges

Defaults are in `src/config/soil-ranges.ts` and can be overridden at Admin → Rating ranges. **They must be verified with the partner lab.** Recommendation rules are in `src/config/recommendation-rules.ts` and crop doses in `src/config/crops.ts`.

## 📊 SOIL CARE datasets (real Indian reference data)

The app ships with the SOIL CARE dataset collection (retrieved 2026-12-15), converted to `src/data/soilcare/*.json`:

| Dataset | What | Where it shows |
|---|---|---|
| A · 248 soil testing labs (real) | All 36 states/UTs, verification status, NABL | `/labs` directory; admins can add any lab to MittiCheck as a bookable lab |
| B · 27 soil parameters (real) | Methods, ranges, deficiency/excess, corrective measures | `/guide/<parameter>`; linked from every result on a farmer's report |
| C · 100 real samples / 988 measurements | From 9 published Indian studies | `/data` explorer and "Compared with real Indian soils" on reports |
| E · 21 crop–soil profiles (real) | Preferred pH, EC limit, NPK | `/guide/crops/<crop>`, "Is this soil right for…" on reports; 12 crops added to booking |
| D + F · synthetic demo | 60 farmers, 85 plots, 40 appointments, 20 reports | Optional: `SEED_SOILCARE_DEMO=1` (or `npm run db:soilcare-demo`) |

Real soil results keep their published value and unit; a value is converted for comparison only where the dataset's data quality report gives the rule (g/kg→%, µS/cm→dS/m, P₂O₅/K₂O→P/K, mg/kg→kg/ha). Total-nutrient and anomalous-unit values are shown but never compared. "Not Available" stays not available.

Synthetic demo records are labelled everywhere (names "Demo farmer FRM-SYN-…", booking codes `SYN-…`, notes "SYNTHETIC DEMONSTRATION DATA"); their phones start with 0 so nobody can log in as them. Remove with `npx tsx prisma/seed-soilcare-demo.ts --remove`.

To refresh the data from a newer copy of the collection: `npm run data:soilcare -- "<path to SOIL_CARE_DATA>"`.

## 🐳 Deploying with Dokploy (Docker)

1. In Dokploy create an **Application**, connect this GitHub repo, and set **Build Type = Dockerfile** (path `Dockerfile`).
2. Add a **volume** (Advanced → Mounts): volume mount at `/app/data`. The SQLite database lives there, so it survives redeploys.
3. **Environment** (Environment tab):
   ```
   SESSION_SECRET=<openssl rand -hex 32>
   CRON_SECRET=<another random string>
   APP_URL=https://your-domain.example
   SMS_PROVIDER=console
   SHOW_DEV_OTP=1        # demo only: shows login codes on screen until real SMS is set up
   SEED_DEMO_DATA=1      # optional: loads demo labs/farmers into an EMPTY database on first start
   SEED_CATALOG=1        # optional: adds the 3 ready-made labs, 4 test types and 4 weeks of slots; never deletes or changes data
   SEED_SOILCARE_DEMO=1  # optional: SOIL CARE synthetic demo farmers, bookings and reports (labelled SYNTHETIC)
   ```
4. **Domains**: add your domain, container port `3000`, HTTPS on. HTTPS is required: login cookies are `Secure` in production.
5. **Reminders**: add a Dokploy *Schedule* (or any cron) that runs daily at 18:00 IST:
   `curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://your-domain.example/api/cron/reminders`

> [!WARNING]
> With `SHOW_DEV_OTP=1` **and** `SEED_DEMO_DATA=1`, anyone can sign in as the demo admin (9000000001). Use both only on a demo site with no real users.

`SEED_CATALOG=1` is safe on a live database: labs (by code) and test types (by name) that already exist are left as they are, and existing slots are never touched. Left on, it also keeps the slot calendar filled 4 weeks ahead after each restart (`CATALOG_SLOT_DAYS` changes the window). Locally: `npm run db:catalog`.

The container creates/updates database tables on every start (`prisma db push`; set `SKIP_DB_PUSH=1` to turn this off).

**PostgreSQL instead of SQLite:** just set `DATABASE_URL=postgresql://…` (e.g. a Dokploy Postgres service's internal URL). The container detects it on start and switches Prisma to PostgreSQL. No volume is needed then. (The optional build argument `DB_PROVIDER=postgresql` does the switch at build time instead, saving a few seconds per start.)

**Docker Compose:** `docker-compose.yml` runs the same image with a named volume; use Dokploy's *Compose* type or locally: `SESSION_SECRET=$(openssl rand -hex 32) docker compose up --build`.

## ▲ Deploying (Vercel + Neon/Supabase Postgres)

1. Create a Postgres database and set `DATABASE_URL`, `SESSION_SECRET`, `CRON_SECRET`, `APP_URL`.
2. Run `npm run db:pg:schema` and set the Vercel build command to `prisma generate --schema prisma/postgres/schema.prisma && next build`. Then push the schema once with `npx prisma db push --schema prisma/postgres/schema.prisma`.
3. Optional demo data: `SEED_ALLOW_REMOTE=1 npx tsx prisma/seed.ts` (this deletes all existing data).
4. `vercel.json` schedules the reminder cron daily at 18:00 IST.

## 🔭 Future work

- Add more crop information and soil-data analysis.
- Set up and test real SMS delivery through MSG91 or another provider. Login codes are only printed to the server log or shown on screen for now.
- Explore soil-health and fertiliser recommendations based on larger-scale analysis.

---

<div align="center">

**Making soil testing accessible, efficient and digital.**

Made with 🌾 by Group 13 · Dept. of AI & ML · Acharya Institute of Technology, Bengaluru

</div>
