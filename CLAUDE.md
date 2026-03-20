# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

GeoTrack is a real-time maritime vessel tracking platform powered by AIS data. It visualizes shipping movements, port activity, and voyage patterns using Deck.gl on top of Supabase/PostgreSQL.

## Commands

### Frontend (from `frontend/`)
```bash
npm install            # Install dependencies
npm run dev            # Dev server at localhost:3000
npm run build          # Production build
npm run lint           # ESLint
```

### Data Pipeline (from `data_pipeline/`)
```bash
pip install -r requirements.txt
dbt deps               # Install dbt packages
dbt seed               # Load world_ports.csv into DuckDB
dbt run                # Run all models (staging → intermediate → marts)
dbt test               # Data quality checks
```

### Scripts (from root)
```bash
python scripts/download_ais.py --months 2023-01 2023-02
python scripts/prepare_duckdb.py           # Load CSV into DuckDB
python scripts/load_to_supabase.py         # Export marts to Supabase (REST)
python scripts/load_to_supabase.py --mode direct  # Direct PostgreSQL
python scripts/simulate_realtime.py --vessels 100 --interval 1 --loop
```

### Docker (optional local PostgreSQL)
```bash
docker-compose up -d   # PostgreSQL+PostGIS on :5432, pgAdmin on :5050
```

## Architecture

### Data Flow
1. AIS CSV data downloaded from DMA/NOAA → loaded into DuckDB
2. dbt transforms through 8 SQL models: `staging/` (parse/validate) → `intermediate/` (H3 indexing, port detection, voyages) → `marts/` (5 visualization-ready tables)
3. Python scripts export marts to Supabase PostgreSQL
4. Next.js frontend queries via Supabase client and API routes (`app/api/`)
5. Realtime vessel updates stream via Supabase Realtime subscriptions

### Frontend (Next.js 14 + TypeScript)
- **Map rendering:** Deck.gl 9.0 with H3HexagonLayer (density), ArcLayer (voyages), ScatterplotLayer (vessels) over MapLibre basemap
- **State:** Zustand store (`lib/store.ts`) manages map view, layer visibility, filters, playback
- **Data fetching:** TanStack React Query with 30-60s stale times; Supabase Realtime for live position updates (`lib/supabase.ts`)
- **API routes:** `app/api/{vessels,arcs,ports,analytics}/route.ts` — server-side Supabase queries with filtering
- **Styling:** Tailwind CSS dark theme (bg-primary: #050A14, accent-cyan: #00F5FF)
- **Charts:** Recharts + Nivo heatmap in sidebar dashboard
- **Path alias:** `@/*` maps to project root

### Data Pipeline (dbt + DuckDB)
- DuckDB for local processing; Supabase PostgreSQL for production
- H3 spatial indexing (resolution 8) for efficient density aggregation
- Key intermediate models: `int_vessel_movements` (H3 enrichment), `int_port_arrivals` (entry/exit detection), `int_voyage_legs` (O-D pairing)
- Key marts: `mart_vessel_positions`, `mart_voyage_arcs`, `mart_port_activity`, `mart_fleet_summary`, `mart_route_performance`

### Environment Variables
- Frontend: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Root: `SUPABASE_DB_URL` (PostgreSQL connection string)
- See `frontend/.env.example` for template

### Deployment
- Frontend: Vercel (config in `vercel.json`)
- Database: Supabase managed PostgreSQL + PostGIS
- No test framework (Jest/Vitest) is configured; only ESLint
