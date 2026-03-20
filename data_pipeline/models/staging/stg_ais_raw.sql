-- stg_ais_raw: Parse and validate raw AIS CSV data
-- Source: Danish Maritime Authority AIS data (aisdata.csv)
-- Filters: valid coordinates, plausible speeds, North Sea + Atlantic corridor

WITH source AS (
    SELECT *
    FROM {{ source('raw', 'raw_ais') }}
),

typed AS (
    SELECT
        CAST("MMSI" AS VARCHAR)              AS mmsi,
        TRY_CAST("BaseDateTime" AS TIMESTAMPTZ)
                                             AS timestamp,
        TRY_CAST("LAT" AS DOUBLE)            AS lat,
        TRY_CAST("LON" AS DOUBLE)            AS lon,
        TRY_CAST("SOG" AS DOUBLE)            AS speed_kn,   -- Speed Over Ground
        TRY_CAST("COG" AS DOUBLE)            AS course_deg, -- Course Over Ground
        TRY_CAST("Heading" AS INTEGER)       AS heading,
        CAST(NULL AS DOUBLE)                 AS rot,        -- Rate of Turn (not in this dataset)
        CAST("Status" AS VARCHAR)            AS nav_status,
        CAST("VesselType" AS VARCHAR)        AS vessel_type_raw,
        CAST("VesselName" AS VARCHAR)        AS vessel_name_raw
    FROM source
),

cleaned AS (
    SELECT
        mmsi,
        timestamp,
        ROUND(lat, 6)        AS lat,
        ROUND(lon, 6)        AS lon,
        speed_kn,
        course_deg,
        heading,
        nav_status,
        -- Normalize vessel types
        CASE
            WHEN vessel_type_raw IN ('70','71','72','73','74','75','76','77','78','79') THEN 'Cargo'
            WHEN vessel_type_raw IN ('80','81','82','83','84','85','86','87','88','89') THEN 'Tanker'
            WHEN vessel_type_raw IN ('60','61','62','63','64','65','66','67','68','69') THEN 'Passenger'
            WHEN vessel_type_raw IN ('30') THEN 'Fishing'
            WHEN vessel_type_raw IN ('21','22') THEN 'Tug'
            ELSE 'Other'
        END                  AS vessel_type,
        NULLIF(TRIM(vessel_name_raw), '') AS vessel_name
    FROM typed
    WHERE
        -- Valid coordinate bounds
        lat BETWEEN -90 AND 90
        AND lon BETWEEN -180 AND 180
        -- Plausible AIS speed (vessels don't go > 50 knots)
        AND speed_kn BETWEEN 0 AND 50
        -- Non-null MMSI (9 digits)
        AND mmsi IS NOT NULL
        AND LENGTH(mmsi) = 9
        -- Valid timestamp
        AND timestamp IS NOT NULL
        -- North Sea / Atlantic area focus
        AND lat BETWEEN 47 AND 62
        AND lon BETWEEN -15 AND 15
)

SELECT * FROM cleaned
