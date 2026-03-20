-- int_voyage_legs: Build origin-destination voyage records
-- Pairs consecutive port arrivals for the same vessel to form O-D legs

WITH ordered_arrivals AS (
    SELECT
        mmsi,
        arrival_time,
        port_id,
        port_name,
        country,
        vessel_type,
        vessel_name,
        ROW_NUMBER() OVER (PARTITION BY mmsi ORDER BY arrival_time) AS arrival_seq
    FROM {{ ref('int_port_arrivals') }}
),

voyage_pairs AS (
    SELECT
        a.mmsi,
        a.vessel_type,
        a.vessel_name,
        -- Origin port
        a.port_id      AS origin_port_id,
        a.port_name    AS origin_port_name,
        a.country      AS origin_country,
        a.arrival_time AS departure_time,
        -- Destination port (next arrival)
        b.port_id      AS dest_port_id,
        b.port_name    AS dest_port_name,
        b.country      AS dest_country,
        b.arrival_time AS arrival_time,
        -- Duration in hours
        EXTRACT(EPOCH FROM (b.arrival_time - a.arrival_time)) / 3600.0 AS duration_h
    FROM ordered_arrivals a
    JOIN ordered_arrivals b
      ON a.mmsi = b.mmsi
     AND b.arrival_seq = a.arrival_seq + 1
),

with_port_coords AS (
    SELECT
        vp.*,
        op.lat AS origin_lat,
        op.lon AS origin_lon,
        dp.lat AS dest_lat,
        dp.lon AS dest_lon,
        -- Approximate distance in nautical miles using Euclidean approx
        SQRT(
            POWER((op.lat - dp.lat) * 111320.0, 2) +
            POWER((op.lon - dp.lon) * 111320.0 * COS(RADIANS((op.lat + dp.lat) / 2.0)), 2)
        ) / 1852.0 AS distance_nm
    FROM voyage_pairs vp
    JOIN {{ ref('stg_world_ports') }} op ON op.port_id = vp.origin_port_id
    JOIN {{ ref('stg_world_ports') }} dp ON dp.port_id = vp.dest_port_id
    WHERE
        -- Filter plausible voyages
        vp.duration_h BETWEEN 0.5 AND 720  -- 30 min to 30 days
        AND vp.origin_port_id != vp.dest_port_id
)

SELECT
    mmsi,
    vessel_type,
    vessel_name,
    origin_port_id,
    origin_port_name,
    origin_country,
    origin_lat,
    origin_lon,
    dest_port_id,
    dest_port_name,
    dest_country,
    dest_lat,
    dest_lon,
    departure_time,
    arrival_time,
    ROUND(duration_h, 2)     AS duration_h,
    ROUND(distance_nm, 1)    AS distance_nm,
    -- Derived speed (nm / h = knots)
    ROUND(distance_nm / NULLIF(duration_h, 0), 1) AS avg_speed_kn
FROM with_port_coords
