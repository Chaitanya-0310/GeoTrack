-- stg_world_ports: Clean World Port Index seed data
-- Source: NGIA World Port Index (loaded via seeds/world_ports.csv)

SELECT
    CAST(port_id AS VARCHAR)              AS port_id,
    TRIM(port_name)                      AS port_name,
    UPPER(TRIM(country_code))            AS country,
    TRY_CAST(lat AS DOUBLE)              AS lat,
    TRY_CAST(lon AS DOUBLE)              AS lon,
    COALESCE(
        NULLIF(TRIM(port_type), ''),
        'General'
    )                                     AS port_type,
    TRY_CAST(max_vessel_length AS INTEGER) AS max_vessel_length_m,
    TRY_CAST(max_draught AS DOUBLE)       AS max_draught_m
FROM {{ ref('world_ports') }}
WHERE
    port_name IS NOT NULL
    AND lat BETWEEN -90 AND 90
    AND lon BETWEEN -180 AND 180
