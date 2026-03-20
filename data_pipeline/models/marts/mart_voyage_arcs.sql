-- mart_voyage_arcs: Voyage arc data for ArcLayer visualization
-- Each row is a completed O-D voyage suitable for deck.gl ArcLayer

SELECT
    mmsi,
    vessel_type,
    vessel_name,
    origin_port_name,
    origin_country,
    CAST(origin_lat AS DOUBLE) AS origin_lat,
    CAST(origin_lon AS DOUBLE) AS origin_lon,
    dest_port_name,
    dest_country,
    CAST(dest_lat AS DOUBLE)   AS dest_lat,
    CAST(dest_lon AS DOUBLE)   AS dest_lon,
    duration_h,
    distance_nm,
    avg_speed_kn,
    departure_time,
    arrival_time
FROM {{ ref('int_voyage_legs') }}
WHERE
    -- Only include plausible long-haul voyages for visual impact
    distance_nm > 50
    AND origin_lat IS NOT NULL
    AND dest_lat IS NOT NULL
ORDER BY distance_nm DESC
