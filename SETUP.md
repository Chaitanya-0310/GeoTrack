# GeoTrack Setup Guide

## Quick Start

### Prerequisites
- Node.js 20+
- Python 3.11+
- Supabase account (free tier works)

---

## Phase 1: Data Pipeline

```bash
# 1. Install Python dependencies
cd geotrack
pip install -r data_pipeline/requirements.txt

# 2. Download AIS data (Jan-Mar 2023, ~600MB total)
python scripts/download_ais.py --months 2023-01 2023-02 2023-03

# 3. Run dbt pipeline (DuckDB local processing)
cd data_pipeline
dbt deps
dbt seed          # Load world_ports.csv
dbt run           # Run all 8 models
dbt test          # Validate data quality

# 4. Check row counts
duckdb ../data/geotrack.duckdb "SELECT 'mart_vessel_positions' AS t, COUNT(*) FROM marts.mart_vessel_positions
UNION ALL SELECT 'mart_voyage_arcs', COUNT(*) FROM marts.mart_voyage_arcs
UNION ALL SELECT 'mart_port_activity', COUNT(*) FROM marts.mart_port_activity;"
```

---

## Phase 2: Supabase Setup

1. Create a project at https://supabase.com
2. Enable PostGIS: SQL Editor → `CREATE EXTENSION postgis;`
3. Get connection string: Settings → Database → Connection string (URI)

```bash
# Load data to Supabase
export SUPABASE_DB_URL="postgresql://postgres:[PASSWORD]@db.[PROJECT].supabase.co:5432/postgres"
python scripts/load_to_supabase.py

# Enable Realtime: Supabase Dashboard → Database → Replication
# Add table: realtime_positions
```

---

## Phase 3: Frontend

```bash
cd frontend
cp .env.example .env.local
# Edit .env.local with your Supabase URL and anon key

npm install
npm run dev
# → http://localhost:3000
```

---

## Phase 4: Realtime Simulation

```bash
# In a separate terminal
export SUPABASE_DB_URL="postgresql://..."
python scripts/simulate_realtime.py --vessels 100 --interval 1 --loop
```

Watch vessel dots move on the dashboard!

---

## Phase 5: Deploy to Vercel

```bash
cd frontend
npx vercel deploy

# Set environment variables in Vercel dashboard:
# NEXT_PUBLIC_SUPABASE_URL
# NEXT_PUBLIC_SUPABASE_ANON_KEY
```

---

## Architecture Overview

```
AIS CSV Data (DMA)
      ↓
download_ais.py
      ↓
data/raw/ais_*.csv
      ↓
dbt + DuckDB (local)
  stg_ais_raw → int_vessel_movements → int_port_arrivals → int_voyage_legs
                                                                    ↓
                                          mart_vessel_positions  mart_voyage_arcs
                                          mart_port_activity     mart_fleet_summary
      ↓
load_to_supabase.py
      ↓
Supabase PostgreSQL + PostGIS
      ↓
Next.js API Routes → React Frontend
      ↓
Deck.gl WebGL Map (H3HexagonLayer + ArcLayer + ScatterplotLayer)
```

---

## dbt Lineage

```
stg_ais_raw ──────────────────────────────────────────────→ int_vessel_movements
                                                                     ↓
stg_world_ports ──────────────────────→ int_port_arrivals ──→ int_voyage_legs
                                               ↓                     ↓
                                    mart_port_activity      mart_voyage_arcs
                                                            mart_route_performance
int_vessel_movements ──────────────────────────────────────→ mart_vessel_positions
                                                                     ↓
                                                           mart_fleet_summary
```

---

## Key Files

| File | Purpose |
|------|---------|
| `frontend/app/page.tsx` | Main dashboard layout |
| `frontend/components/map/DeckGLMap.tsx` | WebGL map with all layers |
| `frontend/lib/store.ts` | Zustand state (filters, layers, playback) |
| `frontend/lib/supabase.ts` | Supabase client + Realtime subscription |
| `data_pipeline/models/intermediate/int_voyage_legs.sql` | Core voyage computation |
| `data_pipeline/models/marts/mart_voyage_arcs.sql` | Arc visualization data |
| `scripts/simulate_realtime.py` | Live vessel simulation |
