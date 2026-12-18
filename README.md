# MittiCheck

**Soil Testing Appointment and Digital Report Access Portal**

**Live demo: [mitti.uschat.fun](https://mitti.uschat.fun)**

Book soil-testing slots and read digital Soil Health reports. Farmers use a mobile-first app (`/app`); lab staff and admins use `/admin`.

## About this project

MittiCheck is a community project built by **Group 13** as a mini project for the Department of Artificial Intelligence & Machine Learning, Acharya Institute of Technology, Soladevanahalli, Bengaluru – 560 107.

| Team | |
|---|---|
| Members | Avani S · Devika Devaraj · Jeswin George · Muhammed Umais M |
| Guide | Nanditha Tarikeri, Teaching Assistant |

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

### How it works

1. A farmer logs in with their phone number and a one-time code (OTP).
2. The farmer enters farm and soil details, picks a lab and a soil test, and sees the price.
3. The farmer picks a date and time, confirms, and gets a unique booking code to track the appointment.
4. Lab staff manage the booking and enter the soil test values. Staff can only see their own lab.
5. The server creates a PDF report in English or Hindi with a QR code that anyone can scan to check the report is genuine.
6. The farmer reads and downloads the report.

### Future work

- Add more crop information and soil-data analysis.
- Set up and test real SMS delivery through MSG91 or another provider. Login codes are only printed to the server log or shown on screen for now.
- Explore soil-health and fertiliser recommendations based on larger-scale analysis.

## Architecture

[![Architecture diagram of muhdumaism/mitticheck-cm](https://gitdiagram.com/muhdumaism/mitticheck-cm/diagram.png)](https://gitdiagram.com/muhdumaism/mitticheck-cm?utm_source=readme&utm_medium=picture)

## Quick start

```bash
npm install
npm run db:reset   # creates prisma/dev.db and loads demo data (refuses to run against a non-SQLite DB unless SEED_ALLOW_REMOTE=1)
npm run dev        # http://localhost:3000
```

Copy `.env.example` to `.env` first if `.env` is missing.

## Demo logins (OTP shown on screen and in the server console in dev)

| Role | Phone |
|---|---|
| Farmer (Ramesh Patil, Nashik) | 9800000001 |
| Lab staff, Nashik | 9000000002 |
| Lab staff, Ludhiana | 9000000003 |
| Admin | 9000000001 |

Any other 10-digit number signs up as a new farmer. Public verify page example: `/verify/DEMO0001`.

## Environment variables

| Name | Purpose |
|---|---|
| `DATABASE_URL` | `file:./dev.db` (SQLite) or a Postgres URL |
| `SESSION_SECRET` | 32+ chars, signs session cookies and hashes OTPs |
| `CRON_SECRET` | protects `/api/cron/reminders` (Bearer header or `?secret=`) |
| `APP_URL` | public base URL, used in SMS links and QR codes |
| `SMS_PROVIDER` | `console` (default) or `msg91` |
| `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_TEMPLATE_<NAME>` / `MSG91_TEMPLATE_ID` | MSG91 stub (DLT templates) |
| `SHOW_DEV_OTP=1` | show OTPs on screen in a production demo using the console provider |

## Scripts

- `npm run lint`, `npm run typecheck`, `npm test` (Vitest: ratings, recommendations, rules, OTP, booking service including the 20-concurrent-bookings capacity test)
- `npm run test:e2e:install` once, then `npm run test:e2e` (builds into `.next-e2e`, uses `prisma/e2e.db`, port 3100)
- `node scripts/make-icons.mjs` regenerates PWA icons

## Languages

Each `messages/<code>.json` is a language; add a file (copy `en.json`, translate, set `meta.languageName`) and rebuild. `tests/unit/i18n.test.ts` checks that every language has the same keys and placeholders.

## Soil rating ranges

Defaults are in `src/config/soil-ranges.ts` and can be overridden at Admin → Rating ranges. **They must be verified with the partner lab.** Recommendation rules are in `src/config/recommendation-rules.ts` and crop doses in `src/config/crops.ts`.

## SOIL CARE datasets (real Indian reference data)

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

## Deploying with Dokploy (Docker)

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

`SEED_CATALOG=1` is safe on a live database: labs (by code) and test types (by name) that already exist are left as they are, and existing slots are never touched. Left on, it also keeps the slot calendar filled 4 weeks ahead after each restart (`CATALOG_SLOT_DAYS` changes the window). Locally: `npm run db:catalog`.

The container creates/updates database tables on every start (`prisma db push`; set `SKIP_DB_PUSH=1` to turn this off).

**PostgreSQL instead of SQLite:** just set `DATABASE_URL=postgresql://…` (e.g. a Dokploy Postgres service's internal URL). The container detects it on start and switches Prisma to PostgreSQL. No volume is needed then. (The optional build argument `DB_PROVIDER=postgresql` does the switch at build time instead, saving a few seconds per start.)

**Docker Compose:** `docker-compose.yml` runs the same image with a named volume; use Dokploy's *Compose* type or locally: `SESSION_SECRET=$(openssl rand -hex 32) docker compose up --build`.

## Deploying (Vercel + Neon/Supabase Postgres)

1. Create a Postgres database and set `DATABASE_URL`, `SESSION_SECRET`, `CRON_SECRET`, `APP_URL`.
2. Run `npm run db:pg:schema` and set the Vercel build command to `prisma generate --schema prisma/postgres/schema.prisma && next build`. Then push the schema once with `npx prisma db push --schema prisma/postgres/schema.prisma`.
3. Optional demo data: `SEED_ALLOW_REMOTE=1 npx tsx prisma/seed.ts` (this deletes all existing data).
4. `vercel.json` schedules the reminder cron daily at 18:00 IST.
