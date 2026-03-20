-- GeoTrack: Supabase Table Setup
-- Run this in your Supabase Dashboard → SQL Editor
-- https://supabase.com/dashboard/project/ppbmshxyvhuevtfvctxz/sql

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- World ports reference table
CREATE TABLE IF NOT EXISTS world_ports (
    port_id VARCHAR PRIMARY KEY,
    port_name VARCHAR NOT NULL,
    country VARCHAR(3),
    lat DOUBLE PRECISION,
    lon DOUBLE PRECISION,
    port_type VARCHAR,
    max_vessel_length_m INTEGER,
    max_draught_m DOUBLE PRECISION
);

-- Latest vessel positions
CREATE TABLE IF NOT EXISTS mart_vessel_positions (
    mmsi VARCHAR PRIMARY KEY,
    vessel_name VARCHAR,
    vessel_type VARCHAR,
    flag_country VARCHAR,
    latest_lat DOUBLE PRECISION,
    latest_lon DOUBLE PRECISION,
    speed_kn DOUBLE PRECISION,
    course_deg DOUBLE PRECISION,
    h3_index_res8 VARCHAR,
    movement_state VARCHAR,
    updated_at TIMESTAMPTZ
);

-- Port activity hourly
CREATE TABLE IF NOT EXISTS mart_port_activity (
    port_id VARCHAR,
    port_name VARCHAR,
    country VARCHAR,
    hour TIMESTAMPTZ,
    vessel_count INTEGER,
    avg_dwell_hours DOUBLE PRECISION,
    tonnage_in DOUBLE PRECISION,
    PRIMARY KEY (port_id, hour)
);

-- Voyage arcs
CREATE TABLE IF NOT EXISTS mart_voyage_arcs (
    mmsi VARCHAR,
    vessel_type VARCHAR,
    vessel_name VARCHAR,
    origin_port_name VARCHAR,
    origin_country VARCHAR,
    origin_lat DOUBLE PRECISION,
    origin_lon DOUBLE PRECISION,
    dest_port_name VARCHAR,
    dest_country VARCHAR,
    dest_lat DOUBLE PRECISION,
    dest_lon DOUBLE PRECISION,
    duration_h DOUBLE PRECISION,
    distance_nm DOUBLE PRECISION,
    avg_speed_kn DOUBLE PRECISION,
    departure_time TIMESTAMPTZ,
    arrival_time TIMESTAMPTZ
);

-- Fleet summary
CREATE TABLE IF NOT EXISTS mart_fleet_summary (
    vessel_type VARCHAR PRIMARY KEY,
    count INTEGER,
    avg_speed DOUBLE PRECISION,
    countries_visited INTEGER,
    min_speed DOUBLE PRECISION,
    max_speed DOUBLE PRECISION,
    anchored_count INTEGER,
    underway_count INTEGER
);

-- Route performance
CREATE TABLE IF NOT EXISTS mart_route_performance (
    origin_port_name VARCHAR,
    origin_country VARCHAR,
    dest_port_name VARCHAR,
    dest_country VARCHAR,
    vessel_type VARCHAR,
    voyage_count INTEGER,
    avg_duration_h DOUBLE PRECISION,
    avg_distance_nm DOUBLE PRECISION,
    avg_speed_kn DOUBLE PRECISION,
    min_duration_h DOUBLE PRECISION,
    max_duration_h DOUBLE PRECISION
);

-- Realtime positions table (for Supabase Realtime subscriptions)
CREATE TABLE IF NOT EXISTS realtime_positions (
    id BIGSERIAL PRIMARY KEY,
    mmsi VARCHAR NOT NULL,
    lat DOUBLE PRECISION NOT NULL,
    lon DOUBLE PRECISION NOT NULL,
    speed_kn DOUBLE PRECISION,
    course_deg DOUBLE PRECISION,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (allow read access with anon key)
ALTER TABLE world_ports ENABLE ROW LEVEL SECURITY;
ALTER TABLE mart_vessel_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mart_port_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE mart_voyage_arcs ENABLE ROW LEVEL SECURITY;
ALTER TABLE mart_fleet_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE mart_route_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE realtime_positions ENABLE ROW LEVEL SECURITY;

-- Allow anonymous read access to all tables
CREATE POLICY "Allow anonymous read" ON world_ports FOR SELECT USING (true);
CREATE POLICY "Allow anonymous read" ON mart_vessel_positions FOR SELECT USING (true);
CREATE POLICY "Allow anonymous read" ON mart_port_activity FOR SELECT USING (true);
CREATE POLICY "Allow anonymous read" ON mart_voyage_arcs FOR SELECT USING (true);
CREATE POLICY "Allow anonymous read" ON mart_fleet_summary FOR SELECT USING (true);
CREATE POLICY "Allow anonymous read" ON mart_route_performance FOR SELECT USING (true);
CREATE POLICY "Allow anonymous read" ON realtime_positions FOR SELECT USING (true);

-- Enable Realtime on the positions table
ALTER PUBLICATION supabase_realtime ADD TABLE realtime_positions;
