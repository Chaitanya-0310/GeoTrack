-- mart_vessel_positions: Latest position for each vessel
-- One row per MMSI with most recent AIS fix

WITH ranked AS (
    SELECT
        m.mmsi,
        m.timestamp,
        m.lat        AS latest_lat,
        m.lon        AS latest_lon,
        m.speed_kn,
        m.course_deg,
        m.vessel_type,
        m.vessel_name,
        m.h3_index_res8,
        m.movement_state,
        ROW_NUMBER() OVER (PARTITION BY m.mmsi ORDER BY m.timestamp DESC) AS rn
    FROM {{ ref('int_vessel_movements') }} m
),

latest AS (
    SELECT
        mmsi,
        timestamp AS updated_at,
        latest_lat,
        latest_lon,
        speed_kn,
        course_deg,
        vessel_type,
        COALESCE(vessel_name, 'Unknown') AS vessel_name,
        h3_index_res8,
        movement_state
    FROM ranked
    WHERE rn = 1
),

-- Enrich with flag country from most recent port arrival
latest_port AS (
    SELECT
        a.mmsi,
        a.country,
        ROW_NUMBER() OVER (PARTITION BY a.mmsi ORDER BY a.arrival_time DESC) AS prn
    FROM {{ ref('int_port_arrivals') }} a
)

SELECT
    l.mmsi,
    l.vessel_name,
    l.vessel_type,
    COALESCE(lp.country, 'Unknown') AS flag_country,
    l.latest_lat,
    l.latest_lon,
    l.speed_kn,
    l.course_deg,
    l.h3_index_res8,
    l.movement_state,
    l.updated_at
FROM latest l
LEFT JOIN latest_port lp ON lp.mmsi = l.mmsi AND lp.prn = 1
