# CloudWise – Cloud Service Model and Cost Advisor

> **Individual College Hackathon Project** · Fundamental Cloud Computing (`25VA302`) · **ABES Engineering College**

CloudWise is a full-stack cloud architecture advisor, cost comparator, and elasticity simulator built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Neon PostgreSQL**, and **Vercel**.

---

## Features Implemented

### Core Features
1. **Dashboard (`/`)** — Overview KPI cards, quick template switcher, deterministic recommendation snapshot, cost comparison chart, and 24-hour elasticity chart.
2. **Workload Analyzer (`/analyzer`)** — Validated form for workload name, expected users, template (`College ERP`, `Food Delivery`, `E-commerce`, `Custom`), editable 24-hour traffic curve (`req/s`), storage (`GB`), egress (`GB`), OS-level control, and campus residency constraints. Clearly distinguishes **Expected Users** from **Requests per Second (`req/s`)**.
3. **Deterministic Recommendation Engine (`lib/recommender.ts`)** — Explainable rule-based engine recommending:
   - Service model: `IaaS`, `PaaS`, or `SaaS`
   - Deployment model: `Public`, `Private`, `Hybrid`, or `Community`
   - Includes triggered rules, reasons, advantages, limitations, and alternatives.
4. **Monthly Cost Comparison (`/costs`)** — Compares all 5 models in INR (`₹`) across a 30-day (720-hour) billing month:
   - `On-demand IaaS`
   - `Reserved IaaS` (40% discount × 720 hrs)
   - `PaaS`
   - `SaaS`
   - `On-premise` (₹2,40,000 amortized over 36 mo + ₹3,000/mo power & upkeep)
   - Shows Compute, Storage (`₹2/GB/mo`), Data Transfer Out (`₹5/GB`), Total, feasibility status, lowest-cost highlight, and on-premise assumptions.
5. **Elasticity Simulator (`/elasticity`)** — Interactive 24-hour simulation with **1-hour scale-up delay**, tier switcher (`PaaS`, `VM Small`, `VM Medium`, `VM Large`), traffic stress-test multiplier, over-provisioning waste %, monthly savings, and a dedicated **SLA Breach Hours** table (never hidden).
6. **Saved Scenarios & Neon PostgreSQL (`/scenarios`, `/scenario/[id]`)** — Cloud persistence with save, list, delete, copy shareable URL, and dynamic detail route `/scenario/[id]`. Never fakes persistence when `DATABASE_URL` is missing.
7. **Compare Scenarios (`/compare`)** — Side-by-side comparison of any two saved scenarios with a grouped Recharts bar chart and full metric table.
8. **How We Decide (`/how-we-decide`)** — Renders all recommendation rules, formulas, system parameters, and the ABES Cloud Rate Card directly from live source config.

### Bonus Features Included
- **Break-even Chart** (`/costs`) — 48-month cumulative cost curve showing when On-Premise CapEx + upkeep becomes cheaper than Cloud options.
- **Mixed Reserved Base-load + On-demand Peak-load Plan** (`/costs`) — Automatically finds the lowest-cost hybrid split between 720-hr reserved VMs and hourly on-demand burst capacity.
- **Export Scenario Report as PDF** (`lib/pdfExport.ts`) — One-click formatted PDF report with inputs, recommendation, cost table, mixed plan, elasticity KPIs, and SLA breach hours.

---

## Central System Configuration (`config/cloudwise.ts`)

| Parameter | Value |
| --- | --- |
| Target Utilization | `70%` (`0.70`) |
| Minimum Instances | `1` at every hour |
| Scale-up Delay | `1 hour` |
| Billing Month | `30 days = 720 hours` |

**Instance Sizing Formula:**
```text
instances = max(1, ceil(requests_per_second / (instance_capacity × 0.70)))
```

**1-Hour Scale-Up Delay Formula:**
```text
actual[0] = required[0]
actual[h] = min(required[h], max(actual[h - 1], required[h - 1]))   // for h = 1..23
```

---

## ABES Cloud Rate Card (INR `₹`)

| Option | Specification | Rate |
| --- | --- | --- |
| IaaS – VM Small | 2 vCPU, 4 GB RAM, 100 req/s | ₹4/hour |
| IaaS – VM Medium | 4 vCPU, 8 GB RAM, 200 req/s | ₹8/hour |
| IaaS – VM Large | 8 vCPU, 16 GB RAM, 400 req/s | ₹16/hour |
| Reserved IaaS | 40% discount on hourly compute rate | Billed all 720 hours/month |
| PaaS | 150 req/s per instance, scales 1 at a time | ₹6/hour per instance |
| SaaS | Unlimited capacity | ₹150/user/month |
| On-premise | Equivalent to VM Large (400 req/s) | ₹2,40,000 ÷ 36 mo + ₹3,000/mo power & upkeep |
| Storage | Additional charge | ₹2/GB/month |
| Data Transfer Out | Additional charge (egress) | ₹5/GB |

---

## Folder Structure (Viva Overview)

```text
app/
  api/
    estimate/route.ts         # POST /api/estimate
    health/route.ts           # GET /api/health (includes DB connectivity check)
    scenarios/route.ts        # GET & POST /api/scenarios
    scenarios/[id]/route.ts   # GET & DELETE /api/scenarios/[id]
  health/route.ts             # GET /health (required JSON health endpoint)
  analyzer/page.tsx           # Workload Analyzer form
  costs/page.tsx              # 5-model Cost Comparison + Mixed Plan + Break-even
  elasticity/page.tsx         # 24-hour Elasticity Simulator & SLA Breach log
  scenarios/page.tsx          # Saved Scenarios (Neon PostgreSQL)
  compare/page.tsx            # Side-by-side Scenario Comparator
  how-we-decide/page.tsx      # Explainable rules, formulas & rate card
  scenario/[id]/page.tsx      # Unique shareable scenario page
  layout.tsx                  # Root layout + WorkloadProvider + AppShell
  globals.css                 # Dark navy + cyan/blue design system
  page.tsx                    # Dashboard overview
components/
  charts/                     # Recharts visualizations (Cost, Traffic, Elasticity, Break-even)
  AppShell.tsx                # Responsive sidebar navigation + DB status indicator
  DatabaseSetupBanner.tsx     # Actionable Neon setup guide when DB is unconfigured
  MetricCard.tsx              # Reusable KPI card
  PageHeader.tsx              # Consistent page header
  WorkloadProvider.tsx        # Client context sharing active workload across pages
config/
  cloudwise.ts                # Single source of truth for config & ABES rate card
db/
  schema.sql                  # Optional manual Neon PostgreSQL schema
lib/
  costCalculator.ts           # All 5 cost models + Mixed plan + Break-even analysis
  elasticity.ts               # 24-hr simulation & 1-hr delay SLA breach detector
  recommender.ts              # Deterministic rule engine + exported rule catalog
  estimator.ts                # Unified pipeline orchestrating all calculations
  db.ts                       # Neon PostgreSQL serverless queries (auto-creates table)
  pdfExport.ts                # jsPDF + autotable scenario report exporter
  templates.ts                # College ERP, Food Delivery, E-commerce, Custom curves
  validation.ts               # Zod input validation schema
  format.ts                   # INR (₹), hour labels, percentages & date formatters
types/
  cloudwise.ts                # Shared TypeScript interfaces
```

---

## Input Validation and API Safety

CloudWise disables Next.js's default `X-Powered-By` response header and applies baseline browser security headers, including content-type sniffing protection, clickjacking protection, a restrictive referrer policy, and a Permissions-Policy.

The workload request schema uses Zod to normalize numeric form values and enforce limits before estimation. Unknown top-level workload fields are rejected rather than silently ignored, helping catch client/server contract mismatches early. Numeric inputs reject blank strings, booleans, null values, non-finite values, and out-of-range values; workload names reject control characters; hourly traffic must contain exactly 24 entries. Validation responses separate field-level `details` from object-level `formErrors`, so rejected unknown fields are visible to API clients instead of being hidden by Zod's field-only error flattening.

## REST API Documentation

### 1. `GET /health`
Returns service health for deployment checks. Both `/health` and `/api/health` send `Cache-Control: no-store, max-age=0` so monitoring receives a fresh response.
```json
{
  "status": "ok",
  "project": "CloudWise",
  "problem": 2,
  "commit": "local"
}
```

### 2. `GET /api/health`
Extended health check including live Neon PostgreSQL status (`connected`, `not_configured`, or `error`).
```json
{
  "status": "ok",
  "project": "CloudWise",
  "problem": 2,
  "commit": "local",
  "database": "not_configured",
  "databaseConfigured": false,
  "timestamp": "2026-12-19T12:00:00.000Z"
}
```

### 3. `POST /api/estimate`
Validates workload JSON with Zod and returns the full recommendation, 5 cost models, mixed reserved plan, break-even points, hourly allocations, elasticity simulation, SLA breach hours, over-provisioning waste %, and monthly savings.

**Sample Request Body:**
```json
{
  "name": "ABES College ERP Portal",
  "users": 2500,
  "template": "college-erp",
  "hourlyTrafficRps": [10,8,6,5,5,8,18,42,85,130,165,190,145,95,155,165,120,75,50,38,28,22,16,12],
  "storageGb": 250,
  "dataTransferGb": 400,
  "osLevelControl": false,
  "dataMustStayOnCampus": true
}
```

### 4. `GET /api/scenarios`
Lists saved scenarios from Neon PostgreSQL (`503` if `DATABASE_URL` is not configured).

### 5. `POST /api/scenarios`
Validates workload input, **recomputes all results server-side** (never trusts client math), persists in Neon PostgreSQL, and returns `{ scenario, shareUrl }`.

### 6. `GET /api/scenarios/[id]`
Fetches a single saved scenario by UUID for `/scenario/[id]`.

### 7. `DELETE /api/scenarios/[id]`
Deletes a saved scenario by UUID from Neon PostgreSQL.

---

## Quality Checks

GitHub Actions runs these checks on every push and pull request targeting `main`:

```bash
npm ci
npm run lint
npm run typecheck
npm run build
```

The workflow is defined in `.github/workflows/ci.yml`. It verifies linting, TypeScript validation, and a production build in a clean CI environment.

---

## Local Setup

### Prerequisites
- Node.js 18+ LTS (on Windows: `winget install OpenJS.NodeJS.LTS`)
- Free Neon PostgreSQL account (optional to run calculations, required to save/share scenarios)

### Steps
```bash
npm install
copy .env.example .env.local
# Edit .env.local and add your Neon DATABASE_URL
npm run dev
```

Open `http://localhost:3000`.

### Verify Health Endpoints
```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/health
```

---

## Neon PostgreSQL Setup (Free Tier — No Card Required)
1. Go to [https://neon.tech](https://neon.tech) and sign in with GitHub or Google.
2. Create a new project (free tier).
3. Copy the **pooled** connection string (`postgresql://...sslmode=require`).
4. Paste it into `.env.local` as `DATABASE_URL="..."`.
5. Restart `npm run dev`. The `scenarios` table is created automatically on first request (you can also run `db/schema.sql` manually in Neon's SQL Editor).

---

## Deploying to Vercel (Free Tier)
1. Push this project to a GitHub repository.
2. Import the repository in [https://vercel.com](https://vercel.com) (Hobby free plan).
3. Add the environment variable `DATABASE_URL` in **Project Settings → Environment Variables**.
4. Click **Deploy**.
5. Verify `https://<your-app>.vercel.app/health` returns `{ "status": "ok", "project": "CloudWise", "problem": 2, "commit": "<sha>" }`.

---

## Viva Preparation Quick Notes
- **Why is there a single `config/cloudwise.ts`?** So changing target utilization, billing hours, or any ABES rate-card price updates every API response, chart, and documentation page at once.
- **Why recompute on the server inside `POST /api/scenarios`?** Security and integrity — we never blindly trust pre-calculated totals sent by the browser.
- **Why do all three IaaS VMs cost ₹0.04 per raw req/s?** Small (₹4/100), Medium (₹8/200), Large (₹16/400). Savings come from **hourly granularity** (avoiding half-empty large VMs during quiet hours) and **40% Reserved base-load discounts**.
- **How does `lib/recommender.ts` stay synchronized with `/how-we-decide`?** Both read from the exact same `RECOMMENDATION_RULES` array.
