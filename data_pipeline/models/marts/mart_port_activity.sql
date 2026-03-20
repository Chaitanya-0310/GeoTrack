-- mart_port_activity: Hourly port congestion aggregations
-- One row per port per hour with vessel counts and traffic metrics

WITH with_dwell AS (
    -- Calculate dwell time per arrival using LEAD
    SELECT
        port_id,
        port_name,
        country,
        mmsi,
        arrival_time,
        EXTRACT(EPOCH FROM (
            LEAD(arrival_time) OVER (PARTITION BY port_id, mmsi ORDER BY arrival_time)
            - arrival_time
        )) / 3600.0 AS dwell_hours
    FROM {{ ref('int_port_arrivals') }}
),

hourly_arrivals AS (
    SELECT
        port_id,
        port_name,
        country,
        DATE_TRUNC('hour', arrival_time) AS hour,
        COUNT(DISTINCT mmsi)             AS vessel_count,
        AVG(dwell_hours)                 AS avg_dwell_hours
    FROM with_dwell
    GROUP BY 1, 2, 3, 4
),

with_tonnage AS (
    SELECT
        ha.*,
        -- Approximate tonnage from voyage legs terminating at this port
        COALESCE(SUM(vl.distance_nm * 100), 0) AS tonnage_in  -- Proxy metric
    FROM hourly_arrivals ha
    LEFT JOIN {{ ref('int_voyage_legs') }} vl
      ON vl.dest_port_id = ha.port_id
     AND DATE_TRUNC('hour', vl.arrival_time) = ha.hour
    GROUP BY
        ha.port_id, ha.port_name, ha.country, ha.hour,
        ha.vessel_count, ha.avg_dwell_hours
)

SELECT
    port_id,
    port_name,
    country,
    hour,
    vessel_count,
    ROUND(COALESCE(avg_dwell_hours, 0), 2) AS avg_dwell_hours,
    ROUND(tonnage_in, 0)                   AS tonnage_in
FROM with_tonnage
ORDER BY hour DESC, vessel_count DESC
