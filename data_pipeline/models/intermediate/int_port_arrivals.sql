-- int_port_arrivals: Detect when vessels enter and exit port zones
-- A vessel is "at port" when: within 5km of port AND speed < 1.5 kn

WITH nearby_ports AS (
    -- Spatial join: vessel positions × port locations
    -- Euclidean distance approximation in degrees → meters
    SELECT
        m.mmsi,
        m.timestamp,
        m.speed_kn,
        m.vessel_type,
        m.vessel_name,
        m.movement_state,
        p.port_id,
        p.port_name,
        p.country,
        -- Approximate distance in meters using lat/lon difference
        SQRT(
            POWER((m.lat - p.lat) * 111320.0, 2) +
            POWER((m.lon - p.lon) * 111320.0 * COS(RADIANS(m.lat)), 2)
        ) AS dist_m
    FROM {{ ref('int_vessel_movements') }} m
    CROSS JOIN {{ ref('stg_world_ports') }} p
    -- Pre-filter with bounding box for performance
    WHERE ABS(m.lat - p.lat) < 0.05  -- ~5.5km
      AND ABS(m.lon - p.lon) < 0.07  -- ~5.5km at mid-latitudes
),

at_port AS (
    SELECT *
    FROM nearby_ports
    WHERE dist_m < 5000      -- Within 5km radius
      AND speed_kn < 1.5     -- Vessel is nearly stopped
),

with_lag AS (
    SELECT
        *,
        LAG(port_id) OVER (PARTITION BY mmsi ORDER BY timestamp)     AS prev_port_id,
        LAG(timestamp) OVER (PARTITION BY mmsi ORDER BY timestamp)   AS prev_timestamp,
        LEAD(port_id) OVER (PARTITION BY mmsi ORDER BY timestamp)    AS next_port_id
    FROM at_port
),

-- Identify arrival events (port_id changes or first record)
arrivals AS (
    SELECT
        mmsi,
        timestamp AS arrival_time,
        port_id,
        port_name,
        country,
        vessel_type,
        vessel_name,
        dist_m
    FROM with_lag
    WHERE prev_port_id IS NULL OR prev_port_id != port_id
)

SELECT
    mmsi,
    arrival_time,
    port_id,
    port_name,
    country,
    vessel_type,
    vessel_name,
    dist_m
FROM arrivals
