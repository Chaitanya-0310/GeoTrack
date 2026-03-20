#!/usr/bin/env python3
"""
simulate_realtime.py — Replay historical AIS positions via Supabase Realtime

Reads vessel positions from mart_vessel_positions and inserts them into
realtime_positions at configurable intervals, triggering Supabase Realtime
events that the frontend dashboard subscribes to.

Usage:
    python scripts/simulate_realtime.py
    python scripts/simulate_realtime.py --interval 0.5 --vessels 50
    python scripts/simulate_realtime.py --loop  # Replay continuously

Environment:
    SUPABASE_URL — Your Supabase project URL
    SUPABASE_SERVICE_KEY — Service role key (not anon key)
    SUPABASE_DB_URL — Direct PostgreSQL connection string
"""

import argparse
import math
import os
import random
import sys
import time
from dataclasses import dataclass
from typing import Generator
from typing import List

import psycopg2
import psycopg2.extras
from dotenv import load_dotenv
from pathlib import Path


# Load env from both project root and frontend
_root = Path(__file__).resolve().parent.parent
load_dotenv(_root / ".env")
load_dotenv(_root / "frontend" / ".env")

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")


@dataclass
class VesselState:
    mmsi: str
    lat: float
    lon: float
    speed_kn: float
    course_deg: float
    vessel_type: str


def load_vessel_positions(pg_conn: psycopg2.extensions.connection) -> List[VesselState]:
    """Load latest vessel positions from Supabase as simulation seed."""
    with pg_conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
        cur.execute("""
            SELECT mmsi, latest_lat, latest_lon, speed_kn, course_deg, vessel_type
            FROM mart_vessel_positions
            WHERE latest_lat IS NOT NULL
            ORDER BY RANDOM()
            LIMIT 200
        """)
        rows = cur.fetchall()

    return [
        VesselState(
            mmsi=r["mmsi"],
            lat=r["latest_lat"],
            lon=r["latest_lon"],
            speed_kn=r["speed_kn"] or random.uniform(5, 15),
            course_deg=r["course_deg"] or random.uniform(0, 360),
            vessel_type=r["vessel_type"] or "Cargo",
        )
        for r in rows
    ]


def advance_position(vessel: VesselState, dt_seconds: float) -> VesselState:
    """Move vessel along its current heading by dt_seconds of travel."""
    # Speed in degrees per second (1 knot ≈ 0.000005144 deg/s at equator)
    speed_deg_per_sec = vessel.speed_kn * 0.000514444 / 111_320 * 3600

    # Convert course to radians (0° = North, clockwise)
    rad = math.radians(vessel.course_deg)

    dlat = speed_deg_per_sec * math.cos(rad) * dt_seconds
    dlon = speed_deg_per_sec * math.sin(rad) * dt_seconds / max(
        math.cos(math.radians(vessel.lat)), 0.01
    )

    # Apply random walk to speed and course
    new_speed = max(0.5, vessel.speed_kn + random.gauss(0, 0.3))
    new_course = (vessel.course_deg + random.gauss(0, 2)) % 360

    # Reflect off boundaries (simplified)
    new_lat = vessel.lat + dlat
    new_lon = vessel.lon + dlon

    if not (-90 < new_lat < 90):
        new_lat = vessel.lat - dlat
        new_course = (180 - new_course) % 360
    if not (-180 < new_lon < 180):
        new_lon = vessel.lon - dlon
        new_course = (360 - new_course) % 360

    return VesselState(
        mmsi=vessel.mmsi,
        lat=round(new_lat, 6),
        lon=round(new_lon, 6),
        speed_kn=round(new_speed, 2),
        course_deg=round(new_course, 1),
        vessel_type=vessel.vessel_type,
    )


def insert_positions(
    pg_conn: psycopg2.extensions.connection,
    vessels: List[VesselState],
):
    """Insert current vessel positions into realtime_positions table."""
    rows = [
        (v.mmsi, v.lat, v.lon, v.speed_kn, v.course_deg)
        for v in vessels
    ]
    with pg_conn.cursor() as cur:
        psycopg2.extras.execute_batch(
            cur,
            """
            INSERT INTO realtime_positions (mmsi, lat, lon, speed_kn, course_deg, timestamp)
            VALUES (%s, %s, %s, %s, %s, NOW())
            """,
            rows,
        )
    pg_conn.commit()


def simulate(
    pg_conn: psycopg2.extensions.connection,
    interval: float = 1.0,
    vessel_count: int = 100,
    loop: bool = False,
    max_iterations: int = 3600,
):
    """Main simulation loop."""
    print("Loading vessel positions from Supabase...")
    vessels = load_vessel_positions(pg_conn)

    if not vessels:
        print("WARNING: No vessels found in mart_vessel_positions.")
        print("Creating synthetic vessels for demo...")
        vessels = [
            VesselState(
                mmsi=f"2{i:08d}",
                lat=random.uniform(50, 60),
                lon=random.uniform(-5, 10),
                speed_kn=random.uniform(5, 20),
                course_deg=random.uniform(0, 360),
                vessel_type=random.choice(["Cargo", "Tanker", "Passenger"]),
            )
            for i in range(vessel_count)
        ]

    vessels = vessels[:vessel_count]
    print(f"Simulating {len(vessels)} vessels at {interval}s intervals")
    print("Press Ctrl+C to stop\n")

    iteration = 0
    while loop or iteration < max_iterations:
        t0 = time.time()

        # Advance positions
        vessels = [advance_position(v, interval) for v in vessels]

        # Insert to Supabase (triggers Realtime events)
        try:
            insert_positions(pg_conn, vessels)
        except psycopg2.Error as e:
            print(f"  DB error: {e}")
            pg_conn.rollback()

        iteration += 1
        elapsed = time.time() - t0

        # Status every 10 iterations
        if iteration % 10 == 0:
            sample = vessels[0]
            print(
                f"  t={iteration*interval:.0f}s | "
                f"{len(vessels)} vessels | "
                f"Sample: MMSI={sample.mmsi} "
                f"({sample.lat:.4f}, {sample.lon:.4f}) "
                f"{sample.speed_kn:.1f}kn"
            )

        # Sleep for remaining interval
        sleep_time = max(0, interval - elapsed)
        time.sleep(sleep_time)


def main():
    parser = argparse.ArgumentParser(description="Simulate realtime vessel positions")
    parser.add_argument("--interval", type=float, default=1.0, help="Update interval in seconds")
    parser.add_argument("--vessels", type=int, default=100, help="Number of vessels to simulate")
    parser.add_argument("--loop", action="store_true", help="Loop indefinitely")
    parser.add_argument("--max-iter", type=int, default=3600, help="Max iterations (if not looping)")
    parser.add_argument(
        "--db-url",
        default=os.getenv("SUPABASE_DB_URL"),
        help="Supabase PostgreSQL connection URL",
    )
    args = parser.parse_args()

    if not args.db_url:
        print("ERROR: Set SUPABASE_DB_URL environment variable")
        sys.exit(1)

    try:
        pg_conn = psycopg2.connect(args.db_url)
    except psycopg2.OperationalError as e:
        print(f"ERROR connecting to Supabase: {e}")
        sys.exit(1)

    print("GeoTrack — Realtime Vessel Simulator")
    print("=" * 40)

    try:
        simulate(
            pg_conn,
            interval=args.interval,
            vessel_count=args.vessels,
            loop=args.loop,
            max_iterations=args.max_iter,
        )
    except KeyboardInterrupt:
        print("\nSimulation stopped")
    finally:
        pg_conn.close()


if __name__ == "__main__":
    main()
