#!/usr/bin/env python3
"""
seed_sample_data.py — Insert sample vessel/port/voyage data directly into Supabase
for quick demo purposes (bypasses the full dbt/DuckDB pipeline).

Usage:
    python scripts/seed_sample_data.py
"""

from __future__ import annotations

import json
import os
import random
import sys
import urllib.request
import urllib.error
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv

_root = Path(__file__).resolve().parent.parent
load_dotenv(_root / ".env")
load_dotenv(_root / "frontend" / ".env")

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("NEXT_PUBLIC_SUPABASE_ANON_KEY")

if not SUPABASE_URL or not SERVICE_KEY:
    print("ERROR: Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or ANON_KEY) in .env")
    sys.exit(1)

VESSEL_TYPES = ["Cargo", "Tanker", "Passenger", "Fishing", "Tug", "Bulk Carrier", "Container"]
COUNTRIES = ["DK", "DE", "NL", "GB", "NO", "SE", "FR", "ES", "IT", "US"]
VESSEL_NAMES = [
    "Nordic Star", "Baltic Spirit", "Ocean Pioneer", "Sea Eagle", "Atlantic Dawn",
    "Fjord King", "Harbor Quest", "Wave Runner", "Coastal Dream", "Storm Chaser",
    "Northern Light", "Deep Blue", "Silver Tide", "Iron Hull", "Golden Anchor",
    "Arctic Breeze", "Crystal Bay", "Emerald Sea", "Ruby Crest", "Pearl Diver",
    "Coral Reef", "Amber Wind", "Sapphire Sky", "Diamond Spray", "Jade Current",
    "Mystic Voyage", "Thunder Wake", "Polar Bear", "Sun Seeker", "Moon Rider",
]

PORTS = [
    {"port_id": "DKCPH", "port_name": "Copenhagen", "country": "DK", "lat": 55.6761, "lon": 12.5683, "port_type": "Major"},
    {"port_id": "DEHAM", "port_name": "Hamburg", "country": "DE", "lat": 53.5511, "lon": 9.9937, "port_type": "Major"},
    {"port_id": "NLRTM", "port_name": "Rotterdam", "country": "NL", "lat": 51.9225, "lon": 4.4792, "port_type": "Major"},
    {"port_id": "GBLON", "port_name": "London", "country": "GB", "lat": 51.5074, "lon": -0.1278, "port_type": "Major"},
    {"port_id": "NOSVG", "port_name": "Stavanger", "country": "NO", "lat": 58.9700, "lon": 5.7331, "port_type": "Medium"},
    {"port_id": "SEGOT", "port_name": "Gothenburg", "country": "SE", "lat": 57.7089, "lon": 11.9746, "port_type": "Major"},
    {"port_id": "FRLEH", "port_name": "Le Havre", "country": "FR", "lat": 49.4944, "lon": 0.1079, "port_type": "Major"},
    {"port_id": "ESALG", "port_name": "Algeciras", "country": "ES", "lat": 36.1408, "lon": -5.4536, "port_type": "Major"},
    {"port_id": "ITGOA", "port_name": "Genoa", "country": "IT", "lat": 44.4056, "lon": 8.9463, "port_type": "Major"},
    {"port_id": "BEANR", "port_name": "Antwerp", "country": "BE", "lat": 51.2194, "lon": 4.4025, "port_type": "Major"},
    {"port_id": "FIOUL", "port_name": "Oulu", "country": "FI", "lat": 65.0121, "lon": 25.4651, "port_type": "Medium"},
    {"port_id": "PLGDY", "port_name": "Gdynia", "country": "PL", "lat": 54.5189, "lon": 18.5305, "port_type": "Medium"},
    {"port_id": "EETAL", "port_name": "Tallinn", "country": "EE", "lat": 59.4370, "lon": 24.7536, "port_type": "Medium"},
    {"port_id": "LVRIX", "port_name": "Riga", "country": "LV", "lat": 56.9496, "lon": 24.1052, "port_type": "Medium"},
    {"port_id": "DKAAL", "port_name": "Aalborg", "country": "DK", "lat": 57.0488, "lon": 9.9217, "port_type": "Medium"},
]

H3_INDICES = [
    "881f1d4e07fffff", "881f1d4e0bfffff", "881f1d4e0dfffff",
    "881f1d4e11fffff", "881f1d4e13fffff", "881f1d4e15fffff",
    "881f1d4e17fffff", "881f1d4e19fffff", "881f1d4e1bfffff",
    "881f1d4e1dfffff",
]


def supabase_upsert(table: str, rows: list[dict]):
    """Insert rows into a Supabase table via REST API."""
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    body = json.dumps(rows, default=str).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={
            "apikey": SERVICE_KEY,
            "Authorization": f"Bearer {SERVICE_KEY}",
            "Content-Type": "application/json",
            "Prefer": "return=minimal,resolution=merge-duplicates",
        },
    )
    try:
        urllib.request.urlopen(req, timeout=30)
        print(f"  {table}: {len(rows)} rows inserted")
    except urllib.error.HTTPError as e:
        body = e.read().decode()
        print(f"  ERROR {table}: {e.code} — {body[:300]}")
        return False
    return True


def generate_vessels(n=150):
    now = datetime.now(timezone.utc)
    vessels = []
    for i in range(n):
        vtype = random.choice(VESSEL_TYPES)
        country = random.choice(COUNTRIES)
        # Spread vessels across North Sea / Baltic / Atlantic
        lat = random.uniform(35, 65)
        lon = random.uniform(-10, 30)
        vessels.append({
            "mmsi": f"2{i:08d}",
            "vessel_name": random.choice(VESSEL_NAMES) + f" {i+1}",
            "vessel_type": vtype,
            "flag_country": country,
            "latest_lat": round(lat, 6),
            "latest_lon": round(lon, 6),
            "speed_kn": round(random.uniform(0, 22), 1),
            "course_deg": round(random.uniform(0, 360), 1),
            "h3_index_res8": random.choice(H3_INDICES),
            "movement_state": random.choice(["underway", "anchored", "moored"]),
            "updated_at": (now - timedelta(minutes=random.randint(0, 120))).isoformat(),
        })
    return vessels


def generate_voyage_arcs(vessels, n=80):
    arcs = []
    for i in range(n):
        v = random.choice(vessels)
        origin = random.choice(PORTS)
        dest = random.choice([p for p in PORTS if p["port_id"] != origin["port_id"]])
        dep = datetime.now(timezone.utc) - timedelta(hours=random.randint(6, 240))
        dur = random.uniform(8, 120)
        dist = random.uniform(50, 2000)
        arcs.append({
            "mmsi": v["mmsi"],
            "vessel_type": v["vessel_type"],
            "vessel_name": v["vessel_name"],
            "origin_port_name": origin["port_name"],
            "origin_country": origin["country"],
            "origin_lat": origin["lat"],
            "origin_lon": origin["lon"],
            "dest_port_name": dest["port_name"],
            "dest_country": dest["country"],
            "dest_lat": dest["lat"],
            "dest_lon": dest["lon"],
            "duration_h": round(dur, 1),
            "distance_nm": round(dist, 1),
            "avg_speed_kn": round(dist / dur, 1) if dur > 0 else 0,
            "departure_time": dep.isoformat(),
            "arrival_time": (dep + timedelta(hours=dur)).isoformat(),
        })
    return arcs


def generate_fleet_summary():
    summaries = []
    for vtype in VESSEL_TYPES:
        count = random.randint(10, 40)
        avg_spd = random.uniform(6, 18)
        summaries.append({
            "vessel_type": vtype,
            "count": count,
            "avg_speed": round(avg_spd, 1),
            "countries_visited": random.randint(2, 10),
            "min_speed": round(avg_spd * 0.3, 1),
            "max_speed": round(avg_spd * 1.5, 1),
            "anchored_count": random.randint(1, count // 2),
            "underway_count": random.randint(count // 2, count),
        })
    return summaries


def generate_port_activity():
    activities = []
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    for port in PORTS[:10]:
        for h in range(24):
            hour = now - timedelta(hours=h)
            activities.append({
                "port_id": port["port_id"],
                "port_name": port["port_name"],
                "country": port["country"],
                "hour": hour.isoformat(),
                "vessel_count": random.randint(2, 30),
                "avg_dwell_hours": round(random.uniform(4, 72), 1),
                "tonnage_in": round(random.uniform(5000, 200000), 0),
            })
    return activities


def generate_route_performance():
    routes = []
    for _ in range(30):
        origin = random.choice(PORTS)
        dest = random.choice([p for p in PORTS if p["port_id"] != origin["port_id"]])
        vtype = random.choice(VESSEL_TYPES)
        avg_dur = random.uniform(12, 96)
        routes.append({
            "origin_port_name": origin["port_name"],
            "origin_country": origin["country"],
            "dest_port_name": dest["port_name"],
            "dest_country": dest["country"],
            "vessel_type": vtype,
            "voyage_count": random.randint(1, 50),
            "avg_duration_h": round(avg_dur, 1),
            "avg_distance_nm": round(random.uniform(100, 2000), 1),
            "avg_speed_kn": round(random.uniform(8, 18), 1),
            "min_duration_h": round(avg_dur * 0.7, 1),
            "max_duration_h": round(avg_dur * 1.4, 1),
        })
    return routes


def main():
    print("GeoTrack — Sample Data Seeder")
    print("=" * 40)
    print(f"Supabase: {SUPABASE_URL}\n")

    # Generate data
    vessels = generate_vessels(150)
    arcs = generate_voyage_arcs(vessels, 80)
    fleet = generate_fleet_summary()
    activity = generate_port_activity()
    routes = generate_route_performance()

    # Insert into Supabase
    print("Inserting sample data...\n")
    supabase_upsert("world_ports", PORTS)
    supabase_upsert("mart_vessel_positions", vessels)
    supabase_upsert("mart_voyage_arcs", arcs)
    supabase_upsert("mart_fleet_summary", fleet)
    supabase_upsert("mart_port_activity", activity)
    supabase_upsert("mart_route_performance", routes)

    print(f"\nDone! Refresh http://localhost:3000 to see data.")


if __name__ == "__main__":
    main()
