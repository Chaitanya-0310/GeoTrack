#!/usr/bin/env python3
"""
download_ais.py — Download AIS data from Danish Maritime Authority (DMA)

Usage:
    python scripts/download_ais.py --months 2023-01 2023-02 2023-03
    python scripts/download_ais.py --year 2023 --quarter 1

Source: https://web.ais.dk/aisdata/
Format: ZIP containing CSV, ~100-300MB per month compressed
"""

import argparse
import os
import sys
import zipfile
import time
from pathlib import Path
from typing import List
from urllib.request import urlretrieve
from urllib.error import URLError

# DMA AIS data base URL
DMA_BASE_URL = "https://web.ais.dk/aisdata/aisdk-{year}-{month:02d}.zip"

# Fallback: NOAA Marine Cadastre (US waters)
MARINECADASTRE_BASE = "https://coast.noaa.gov/htdata/CMSP/AISDataHandler/{year}/AIS_{year}_{month:02d}_Zone{zone}.zip"

OUTPUT_DIR = Path("data/raw")


def download_file(url: str, dest: Path, retries: int = 3) -> bool:
    """Download a file with progress display and retry logic."""
    for attempt in range(retries):
        try:
            print(f"  Downloading: {url}")
            print(f"  Destination: {dest}")

            def progress(block_num, block_size, total_size):
                if total_size > 0:
                    pct = block_num * block_size / total_size * 100
                    mb = block_num * block_size / 1_000_000
                    total_mb = total_size / 1_000_000
                    print(f"\r  Progress: {pct:.1f}% ({mb:.1f}/{total_mb:.1f} MB)", end="")

            urlretrieve(url, dest, progress)
            print()  # newline after progress
            return True

        except URLError as e:
            print(f"\n  Attempt {attempt + 1}/{retries} failed: {e}")
            if attempt < retries - 1:
                wait = 2 ** attempt
                print(f"  Retrying in {wait}s...")
                time.sleep(wait)

    return False


def extract_zip(zip_path: Path, output_dir: Path) -> List[Path]:
    """Extract ZIP and return list of extracted CSV files."""
    extracted = []
    with zipfile.ZipFile(zip_path, "r") as zf:
        for name in zf.namelist():
            if name.endswith(".csv"):
                print(f"  Extracting: {name}")
                zf.extract(name, output_dir)
                extracted.append(output_dir / name)
    return extracted


def download_dma_month(year: int, month: int, output_dir: Path) -> bool:
    """Download one month of DMA AIS data."""
    url = DMA_BASE_URL.format(year=year, month=month)
    zip_path = output_dir / f"aisdk-{year}-{month:02d}.zip"
    csv_path = output_dir / f"aisdk-{year}-{month:02d}.csv"

    # Skip if CSV already exists
    if csv_path.exists():
        print(f"  Skipping {year}-{month:02d}: CSV already exists ({csv_path.stat().st_size / 1e6:.1f} MB)")
        return True

    # Download ZIP
    if not download_file(url, zip_path):
        print(f"  ERROR: Failed to download {url}")
        return False

    # Extract CSV
    print(f"  Extracting ZIP...")
    try:
        extracted = extract_zip(zip_path, output_dir)
        print(f"  Extracted {len(extracted)} file(s)")

        # Rename to standard naming
        for f in extracted:
            if f.suffix == ".csv":
                target = output_dir / f"ais_{year}_{month:02d}.csv"
                f.rename(target)
                print(f"  Renamed to: {target.name} ({target.stat().st_size / 1e6:.1f} MB)")

        # Clean up ZIP
        zip_path.unlink()
        print(f"  Removed ZIP archive")
        return True

    except Exception as e:
        print(f"  ERROR extracting ZIP: {e}")
        return False


def main():
    parser = argparse.ArgumentParser(description="Download DMA AIS vessel tracking data")
    parser.add_argument(
        "--months",
        nargs="+",
        help="Months to download in YYYY-MM format (e.g. 2023-01 2023-02)",
        default=["2023-01", "2023-02", "2023-03"],
    )
    parser.add_argument(
        "--output",
        default=str(OUTPUT_DIR),
        help="Output directory for CSV files",
    )
    args = parser.parse_args()

    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)

    print(f"GeoTrack AIS Data Downloader")
    print(f"{'='*50}")
    print(f"Output directory: {output_dir.absolute()}")
    print(f"Months to download: {', '.join(args.months)}")
    print()

    success_count = 0
    for month_str in args.months:
        try:
            year, month = map(int, month_str.split("-"))
        except ValueError:
            print(f"ERROR: Invalid month format '{month_str}'. Use YYYY-MM.")
            continue

        print(f"[{month_str}] Downloading DMA AIS data...")
        if download_dma_month(year, month, output_dir):
            success_count += 1
            print(f"[{month_str}] ✓ Done\n")
        else:
            print(f"[{month_str}] ✗ Failed\n")

    print(f"{'='*50}")
    print(f"Downloaded {success_count}/{len(args.months)} months successfully")

    if success_count == 0:
        print("\nAll downloads failed. Check your internet connection or try the fallback:")
        print("  https://marinecadastre.gov/ais/ (US waters)")
        sys.exit(1)

    print(f"\nNext step: cd data_pipeline && dbt run --profiles-dir .")


if __name__ == "__main__":
    main()
