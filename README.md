# Thai Gov Org Dashboard

React 18 + Vite 5 + TypeScript proof of concept for exploring Thai government
organization structure under an ESG platform's "Shared Content to Customer" area.

## Stack

- React 18, Vite 5, TypeScript
- Tailwind CSS with local shadcn-style primitives:
  `Card`, `Button`, `Input`, `Tabs`, `Collapsible`, `Badge`
- `lucide-react` for icons
- `recharts` for the analytics view
- `papaparse` is included for future CSV export/import work, though this POC uses the CKAN JSON API directly

## Run

```bash
npm install
npm run dev
```

Then open the local Vite URL shown in the terminal.

Quality checks:

```bash
npm run typecheck
npm run build
```

## Main Component

Named export:

```tsx
import { GovOrgDashboard } from "./src/components/GovOrgDashboard";
```

The component is self-contained and reads from the bundled JSON snapshot at
`src/data/gov-orgs.json`.

## Data Flow

Source dataset:

- Dataset page: <https://data.go.th/dataset/governmentnamelist>
- CKAN datastore API:
  <https://opend.data.go.th/get-ckan/datastore_search?resource_id=1be441bc-921a-431b-ae1c-a6eebf6ec807>

Chosen storage: bundled JSON snapshot.

Why this choice:

- The dashboard is intended to be integrated directly into another repo, not run as a hosted service.
- A bundled JSON file keeps the component portable and fast.
- The API key does not need to be exposed in browser code.
- The dataset is small enough for a static asset: 411 normalized records in the current snapshot.
- The fetch script keeps the flow reproducible if the source changes.

Refresh command:

```bash
DATA_GO_TH_API_KEY=your_key npm run fetch:data
```

On Windows PowerShell:

```powershell
$env:DATA_GO_TH_API_KEY="your_key"
npm run fetch:data
```

The script pages through the datastore, normalizes field names, trims whitespace,
builds aggregates for ministries, missions, provinces, and OPDC categories, then
writes `src/data/gov-orgs.json`.

## Dashboard Features

- Interactive network view: Thai Government -> ministries -> organizations
- Search across Thai name, English name, abbreviation, ministry, mission, and province
- Ministry filter
- Clickable organization details with ministry, mission, executive title, location, and website
- ESG Lens tab with ministry load, mission mix, and data-science extension ideas
- Mobile-friendly layout around 375px wide

## Data-Science Notes

This directory becomes more useful for ESG users when it is enriched beyond a
static org chart:

- Regulator mapping: tag agencies by ESG topic such as climate, labor, health,
  biodiversity, anti-corruption, disclosure, licensing, or enforcement.
- Company-to-agency routing: connect sectors and facility locations to likely
  government stakeholders.
- Relationship scoring: combine organization metadata with laws, consultations,
  procurement, permits, and complaints datasets to estimate which agencies matter
  most for a user's ESG issue.
- Data quality monitoring: flag missing websites, missing emails, stale statuses,
  duplicate phones, and unusual province concentration.
- Customer education: turn ministry/mission clusters into guided explainers for
  non-Thai users who need to understand which public body owns a topic.

## Screenshot Notes

I could not capture a live screenshot in this workspace because `npm` is not
installed on the machine PATH, so the Vite dev server could not be started here.
Once Node/npm are available, run `npm install && npm run dev` and capture:

- Network tab at desktop width
- ESG Lens tab at mobile width

The source code and data snapshot are ready for that run.
