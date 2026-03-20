-- mart_fleet_summary: Fleet-level KPI aggregations by vessel type

SELECT
    vessel_type,
    COUNT(DISTINCT mmsi)                              AS count,
    ROUND(AVG(speed_kn), 2)                           AS avg_speed,
    COUNT(DISTINCT flag_country)                      AS countries_visited,
    ROUND(MIN(speed_kn), 2)                           AS min_speed,
    ROUND(MAX(speed_kn), 2)                           AS max_speed,
    COUNT(CASE WHEN movement_state = 'anchored' THEN 1 END) AS anchored_count,
    COUNT(CASE WHEN movement_state = 'underway'  THEN 1 END) AS underway_count
FROM {{ ref('mart_vessel_positions') }}
GROUP BY vessel_type
ORDER BY count DESC
