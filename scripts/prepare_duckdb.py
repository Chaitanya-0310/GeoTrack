#!/usr/bin/env python3
"""
prepare_duckdb.py — Create DuckDB views over raw CSV files before running dbt.

Usage:
    python scripts/prepare_duckdb.py

Run this once before `dbt run` whenever:
  - You add new CSV files to data/raw/
  - The DuckDB database is recreated from scratch
"""

import sys
from pathlib import Path

try:
    import duckdb
except ImportError:
    print("ERROR: duckdb not installed. Run: pip install duckdb")
    sys.exit(1)

DB_PATH = Path("data/geotrack.duckdb")
RAW_DIR = Path("data/raw")


def main():
    # Resolve paths relative to project root (one level up from scripts/)
    root = Path(__file__).resolve().parent.parent
    db_path = root / DB_PATH
    raw_dir = root / RAW_DIR

    # Check for CSV files
    csv_files = list(raw_dir.glob("ais_*.csv"))
    if not csv_files:
        print(f"ERROR: No AIS CSV files found in {raw_dir}")
        print("Run: python scripts/download_ais.py --months 2023-01 2023-02 2023-03")
        sys.exit(1)

    print(f"Found {len(csv_files)} CSV file(s) in {raw_dir}:")
    for f in sorted(csv_files):
        print(f"  {f.name}  ({f.stat().st_size / 1e6:.1f} MB)")

    db_path.parent.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect(str(db_path))

    # Use absolute path so the view works regardless of working directory
    glob_pattern = str(raw_dir / "ais_*.csv").replace("\\", "/")

    print(f"\nCreating view raw_ais → {glob_pattern}")
    con.execute(
        f"CREATE OR REPLACE VIEW raw_ais AS "
        f"SELECT * FROM read_csv('{glob_pattern}', header=true, ignore_errors=true)"
    )

    count = con.execute("SELECT COUNT(*) FROM raw_ais").fetchone()[0]
    print(f"  raw_ais: {count:,} rows")

    con.close()
    print("\nDone. You can now run: cd data_pipeline && dbt run")


if __name__ == "__main__":
    main()
