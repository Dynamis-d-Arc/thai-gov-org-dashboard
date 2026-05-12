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

The component is self-contained and lazy-loads a static JSON snapshot from
`public/data/gov-orgs.json`.

## Data Flow

Source dataset:

- Dataset page: <https://data.go.th/dataset/governmentnamelist>
- CKAN datastore API:
  <https://opend.data.go.th/get-ckan/datastore_search?resource_id=1be441bc-921a-431b-ae1c-a6eebf6ec807>

Chosen storage: static JSON snapshot served as a separate browser-cacheable asset.

Why this choice:

- The dashboard is intended to be integrated directly into another repo, not run as a hosted service.
- A static JSON file keeps the component portable and fast.
- The JSON is fetched only when this dashboard mounts, so other dashboard tabs do
  not pay the data parsing cost up front.
- Browser and platform HTTP caching can cache `/data/gov-orgs.json` separately
  from the JavaScript bundle.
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
writes `public/data/gov-orgs.json`.

The data file is not updated automatically. Refresh it manually with
`npm run fetch:data`, then commit and push the updated JSON file.

In production, the hosting platform can cache `/data/gov-orgs.json` as a static
asset. In browser DevTools, the optimized version should show a separate request
for `/data/gov-orgs.json`, often with `from disk cache` on repeat loads.

## Dashboard Features

- Interactive network view: Thai Government -> ministries -> organizations
- Large focused ministries can drill down through a region layer before showing organizations
- Region drill-down uses preview dots first, then expands all organizations in a clicked region
- Zoom controls for the network chart, plus mouse-wheel/trackpad zoom
- Search across Thai name, English name, abbreviation, ministry, mission, province, and ESG tag
- Ministry filter
- Clickable organization details with ministry, mission, ESG tags, executive title, location, and website
- ESG Lens tab with ministry load, mission mix, ESG tag coverage, and data-science extension ideas
- Mobile-friendly layout around 375px wide

## Data-Science Notes

This POC includes an explainable first-pass ESG tagging layer. Tags are generated
from organization name, ministry, mission, category, and executive/category text:

- `E - Environmental`: natural resources, environment, energy, water, forestry,
  fishery, agriculture, climate, pollution, and similar agencies.
- `S - Social`: education, health, labor, welfare, culture, consumer protection,
  youth, disability, and similar public-service agencies.
- `G - Governance`: law, justice, audit, budget, treasury, committees,
  secretariats, public administration, and similar governance agencies.

The tags are heuristic rather than a trained model. They are useful for
discovery and review, but should be validated by domain experts before being
treated as official classifications.

Future data-science extensions:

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

## Review Notes

The local review server can be started with:

```bash
npm run dev
```

The branch was checked with `npm run typecheck` and `npm run build`.
