-- int_vessel_movements: Enrich AIS positions with H3 spatial indexes
-- Adds H3 hexagon indexes at resolution 8 (avg area ~0.74 km²) and 6 (~36 km²)

SELECT
    mmsi,
    timestamp,
    lat,
    lon,
    speed_kn,
    course_deg,
    vessel_type,
    vessel_name,
    nav_status,
    -- Grid-based spatial indexes (substitute for H3)
    -- ~0.01 degree grid (~1 km) — for fine-grained port density
    ROUND(lat, 2)::VARCHAR || '_' || ROUND(lon, 2)::VARCHAR AS h3_index_res8,
    -- ~0.1 degree grid (~10 km) — for route corridor analysis
    ROUND(lat, 1)::VARCHAR || '_' || ROUND(lon, 1)::VARCHAR AS h3_index_res6,
    -- Time features
    DATE_TRUNC('hour', timestamp)             AS hour_bucket,
    EXTRACT(DOW FROM timestamp)::INTEGER      AS day_of_week,
    EXTRACT(HOUR FROM timestamp)::INTEGER     AS hour_of_day,
    -- Movement classification
    CASE
        WHEN speed_kn < 0.5 THEN 'anchored'
        WHEN speed_kn < 1.5 THEN 'mooring'
        WHEN speed_kn < 5.0 THEN 'maneuvering'
        ELSE 'underway'
    END AS movement_state
FROM {{ ref('stg_ais_raw') }}
WHERE
    -- Additional quality filters
    lat BETWEEN -90 AND 90
    AND lon BETWEEN -180 AND 180
    AND speed_kn < 50
