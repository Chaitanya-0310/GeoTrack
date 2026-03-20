#!/usr/bin/env python3
"""
load_to_supabase.py — Export dbt mart tables from DuckDB → Supabase

Supports two modes:
  1. REST API (default) — Uses HTTPS, works everywhere, needs service role key
  2. Direct DB — Uses psycopg2, needs SUPABASE_DB_URL (IPv4 connectivity required)

Prerequisites:
    pip install duckdb python-dotenv requests

Usage:
    python scripts/load_to_supabase.py                          # REST API mode
    python scripts/load_to_supabase.py --mode direct             # Direct DB mode
    python scripts/load_to_supabase.py --tables mart_vessel_positions mart_voyage_arcs

Environment variables (in .env or frontend/.env):
    NEXT_PUBLIC_SUPABASE_URL    — Project URL (required for REST mode)
    SUPABASE_SERVICE_ROLE_KEY   — Service role key (required for REST mode)
    SUPABASE_DB_URL             — PostgreSQL connection string (required for direct mode)
"""

import argparse
import json
import os
import sys
import time
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path

import duckdb
from dotenv import load_dotenv

# Load env from both project root and frontend
_root = Path(__file__).resolve().parent.parent
load_dotenv(_root / ".env")
load_dotenv(_root / "frontend" / ".env")

DUCKDB_PATH = _root / "data" / "geotrack.duckdb"

# DuckDB schema → Supabase public table name mapping
TABLE_CONFIG = {
    "stg_world_ports":       {"schemas": ["staging", "main_staging"], "target": "world_ports"},
    "mart_vessel_positions": {"schemas": ["marts", "main_marts"],     "target": "mart_vessel_positions"},
    "mart_port_activity":    {"schemas": ["marts", "main_marts"],     "target": "mart_port_activity"},
    "mart_voyage_arcs":      {"schemas": ["marts", "main_marts"],     "target": "mart_voyage_arcs"},
    "mart_fleet_summary":    {"schemas": ["marts", "main_marts"],     "target": "mart_fleet_summary"},
    "mart_route_performance":{"schemas": ["marts", "main_marts"],     "target": "mart_route_performance"},
}

EXPORT_TABLES = list(TABLE_CONFIG.keys())


def get_duckdb_conn() -> duckdb.DuckDBPyConnection:
    if not DUCKDB_PATH.exists():
        print(f"ERROR: DuckDB file not found at {DUCKDB_PATH}")
        print("Run: cd data_pipeline && dbt run --profiles-dir .")
        sys.exit(1)
    return duckdb.connect(str(DUCKDB_PATH), read_only=True)


def read_duckdb_table(duck_conn, table_name: str):
    """Read a table from DuckDB, trying multiple schema prefixes."""
    config = TABLE_CONFIG.get(table_name, {"schemas": ["marts", "staging", "main_marts", "main_staging"], "target": table_name})
    schemas_to_try = [f"{s}.{table_name}" for s in config["schemas"]] + [table_name]

    for schema in schemas_to_try:
        try:
            rows = duck_conn.execute(f"SELECT * FROM {schema}").fetchall()
            cols = [d[0] for d in duck_conn.description]
            return cols, rows
        except duckdb.CatalogException:
            continue

    return None, None


def json_serial(obj):
    """JSON serializer for types not serializable by default."""
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    if isinstance(obj, Decimal):
        return float(obj)
    raise TypeError(f"Type {type(obj)} not serializable")


def rows_to_dicts(cols, rows):
    """Convert DuckDB rows to list of dicts for JSON serialization."""
    result = []
    for row in rows:
        d = {}
        for col, val in zip(cols, row):
            if isinstance(val, (datetime, date)):
                d[col] = val.isoformat()
            elif isinstance(val, Decimal):
                d[col] = float(val)
            elif val is None:
                d[col] = None
            else:
                d[col] = val
            # Convert NaN/Inf floats to None (JSON doesn't support them)
            if isinstance(d[col], float):
                import math
                if math.isnan(d[col]) or math.isinf(d[col]):
                    d[col] = None
        result.append(d)
    return result


# ─── REST API Mode ───────────────────────────────────────────────────────────

def load_table_rest(supabase_url: str, service_key: str, duck_conn, table_name: str, batch_size: int = 500):
    """Load a table via Supabase REST API (PostgREST)."""
    import urllib.request
    import urllib.error

    cols, rows = read_duckdb_table(duck_conn, table_name)
    if cols is None:
        print(f"  WARNING: Table {table_name} not found in DuckDB, skipping")
        return 0
    if not rows:
        print(f"  Table {table_name}: 0 rows (empty)")
        return 0

    target = TABLE_CONFIG.get(table_name, {}).get("target", table_name)
    print(f"  Loading {len(rows):,} rows → {target}...")

    # Delete existing rows first (truncate via REST)
    delete_url = f"{supabase_url}/rest/v1/{target}?select=*"
    req = urllib.request.Request(
        delete_url,
        method="DELETE",
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Prefer": "return=minimal",
        },
    )
    # Add a filter that matches all rows (PostgREST requires a filter for DELETE)
    # We use the trick of filtering on a column that always exists
    # Actually for a clean truncate, we filter with a tautology
    delete_url = f"{supabase_url}/rest/v1/{target}"
    req = urllib.request.Request(
        delete_url,
        method="DELETE",
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Prefer": "return=minimal",
            # Delete all rows by not filtering (requires RLS off or service role)
        },
    )
    try:
        urllib.request.urlopen(req, timeout=30)
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        if "permission denied" not in body.lower():
            print(f"    Warning: Could not clear table: {body[:200]}")

    # Insert in batches
    insert_url = f"{supabase_url}/rest/v1/{target}"
    total_inserted = 0

    for i in range(0, len(rows), batch_size):
        batch = rows[i : i + batch_size]
        batch_dicts = rows_to_dicts(cols, batch)
        body = json.dumps(batch_dicts, default=json_serial).encode("utf-8")

        req = urllib.request.Request(
            insert_url,
            data=body,
            method="POST",
            headers={
                "apikey": service_key,
                "Authorization": f"Bearer {service_key}",
                "Content-Type": "application/json",
                "Prefer": "return=minimal,resolution=merge-duplicates",
            },
        )

        try:
            urllib.request.urlopen(req, timeout=60)
            total_inserted += len(batch)
            pct = min(100, (i + batch_size) / len(rows) * 100)
            print(f"\r    {pct:.0f}% ({min(i + batch_size, len(rows)):,}/{len(rows):,})", end="", flush=True)
        except urllib.error.HTTPError as e:
            body = e.read().decode()
            print(f"\n    ERROR inserting batch: {e.code} — {body[:300]}")
            return total_inserted

    print(f"\r    ✓ {total_inserted:,} rows loaded")
    return total_inserted


# ─── Direct DB Mode ──────────────────────────────────────────────────────────

def load_table_direct(pg_conn, duck_conn, table_name: str, batch_size: int = 5000):
    """Load a table via direct PostgreSQL connection."""
    import psycopg2.extras

    cols, rows = read_duckdb_table(duck_conn, table_name)
    if cols is None:
        print(f"  WARNING: Table {table_name} not found in DuckDB, skipping")
        return 0
    if not rows:
        print(f"  Table {table_name}: 0 rows (empty)")
        return 0

    target = TABLE_CONFIG.get(table_name, {}).get("target", table_name)
    print(f"  Loading {len(rows):,} rows → {target}...")

    with pg_conn.cursor() as cur:
        cur.execute(f"TRUNCATE TABLE {target} CASCADE")
        col_placeholders = ", ".join(["%s"] * len(cols))
        col_names = ", ".join(cols)
        insert_sql = f"INSERT INTO {target} ({col_names}) VALUES ({col_placeholders})"

        for i in range(0, len(rows), batch_size):
            batch = rows[i : i + batch_size]
            psycopg2.extras.execute_batch(cur, insert_sql, batch, page_size=batch_size)
            pct = min(100, (i + batch_size) / len(rows) * 100)
            print(f"\r    {pct:.0f}% ({min(i + batch_size, len(rows)):,}/{len(rows):,})", end="")

    pg_conn.commit()
    print(f"\r    ✓ {len(rows):,} rows loaded")
    return len(rows)


def create_tables_direct(pg_conn):
    """Create tables via direct DB connection."""
    import psycopg2

    sql_file = Path(__file__).resolve().parent / "supabase_setup.sql"
    if sql_file.exists():
        sql = sql_file.read_text()
        # Split on semicolons and execute each statement
        with pg_conn.cursor() as cur:
            for stmt in sql.split(";"):
                stmt = stmt.strip()
                if stmt and not stmt.startswith("--"):
                    try:
                        cur.execute(stmt)
                    except psycopg2.Error as e:
                        print(f"  WARNING: {e}")
                        pg_conn.rollback()
        pg_conn.commit()
        print("  Schema setup complete")
    else:
        print("  WARNING: supabase_setup.sql not found, skipping schema setup")


def main():
    parser = argparse.ArgumentParser(description="Load DuckDB marts into Supabase")
    parser.add_argument(
        "--tables", nargs="+", default=EXPORT_TABLES, help="Tables to export",
    )
    parser.add_argument(
        "--mode", choices=["rest", "direct"], default="rest",
        help="Connection mode: 'rest' (HTTPS, default) or 'direct' (psycopg2)",
    )
    parser.add_argument(
        "--batch-size", type=int, default=500,
        help="Rows per insert batch (default: 500 for REST, use --batch-size 5000 for direct)",
    )
    args = parser.parse_args()

    print("GeoTrack — DuckDB → Supabase Loader")
    print("=" * 50)

    duck_conn = get_duckdb_conn()

    if args.mode == "rest":
        supabase_url = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
        service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

        if not supabase_url or not service_key:
            print("ERROR: REST mode requires these environment variables:")
            print("  NEXT_PUBLIC_SUPABASE_URL    — Your Supabase project URL")
            print("  SUPABASE_SERVICE_ROLE_KEY   — Service role key (NOT the anon key)")
            print()
            print("Find them at: Supabase Dashboard → Settings → API")
            print()
            print("Also make sure you've created the tables first:")
            print("  Run scripts/supabase_setup.sql in the Supabase SQL Editor")
            sys.exit(1)

        if service_key.endswith("..."):
            print("ERROR: SUPABASE_SERVICE_ROLE_KEY is a placeholder, not a real key")
            print("  Get your real key from: Supabase Dashboard → Settings → API")
            sys.exit(1)

        print(f"\n  Mode: REST API (HTTPS)")
        print(f"  URL:  {supabase_url}")

        print(f"\n[1/2] Loading {len(args.tables)} tables...")
        total_rows = 0
        start = time.time()

        for table in args.tables:
            print(f"\n  → {table}")
            rows = load_table_rest(supabase_url, service_key, duck_conn, table, args.batch_size)
            total_rows += rows

        elapsed = time.time() - start

        print(f"\n{'=' * 50}")
        print(f"✓ Complete: {total_rows:,} total rows in {elapsed:.1f}s")
        if elapsed > 0:
            print(f"  Rate: {total_rows / elapsed:.0f} rows/sec")

    else:  # direct mode
        import psycopg2

        db_url = os.getenv("SUPABASE_DB_URL")
        if not db_url:
            print("ERROR: Set SUPABASE_DB_URL environment variable")
            print("  Find it in: Supabase Dashboard → Settings → Database → Connection string")
            sys.exit(1)

        try:
            pg_conn = psycopg2.connect(db_url)
            pg_conn.autocommit = False
        except psycopg2.OperationalError as e:
            print(f"ERROR: Cannot connect to Supabase: {e}")
            print("\nTip: If you're on IPv4-only network, use REST mode instead:")
            print("  python scripts/load_to_supabase.py --mode rest")
            sys.exit(1)

        print("\n[1/3] Setting up Supabase schema...")
        create_tables_direct(pg_conn)

        print(f"\n[2/3] Loading {len(args.tables)} tables...")
        total_rows = 0
        start = time.time()

        for table in args.tables:
            print(f"\n  → {table}")
            rows = load_table_direct(pg_conn, duck_conn, table, args.batch_size)
            total_rows += rows

        elapsed = time.time() - start

        print(f"\n[3/3] Enabling Supabase Realtime...")
        try:
            with pg_conn.cursor() as cur:
                cur.execute("ALTER PUBLICATION supabase_realtime ADD TABLE realtime_positions")
            pg_conn.commit()
            print("  ✓ Realtime enabled on realtime_positions")
        except psycopg2.Error:
            pg_conn.rollback()
            print("  (Realtime already enabled or requires manual setup)")

        print(f"\n{'=' * 50}")
        print(f"✓ Complete: {total_rows:,} total rows in {elapsed:.1f}s")
        if elapsed > 0:
            print(f"  Rate: {total_rows / elapsed:.0f} rows/sec")
        pg_conn.close()

    print(f"\nNext step: cd frontend && npm run dev")
    duck_conn.close()


if __name__ == "__main__":
    main()
