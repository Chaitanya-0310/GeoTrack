-- mart_route_performance: O-D route performance matrix
-- Aggregates voyage legs by origin/destination for heatmap visualization

SELECT
    origin_port_name,
    origin_country,
    dest_port_name,
    dest_country,
    vessel_type,
    COUNT(*)                              AS voyage_count,
    ROUND(AVG(duration_h), 2)             AS avg_duration_h,
    ROUND(AVG(distance_nm), 1)            AS avg_distance_nm,
    ROUND(AVG(avg_speed_kn), 2)           AS avg_speed_kn,
    ROUND(MIN(duration_h), 2)             AS min_duration_h,
    ROUND(MAX(duration_h), 2)             AS max_duration_h
FROM {{ ref('int_voyage_legs') }}
GROUP BY 1, 2, 3, 4, 5
HAVING COUNT(*) >= 3  -- Only routes with meaningful traffic
ORDER BY voyage_count DESC
