-- Create a function to get analytics data efficiently
CREATE OR REPLACE FUNCTION get_analytics_data(
    p_period TEXT DEFAULT '7d',
    p_exclude_bots BOOLEAN DEFAULT FALSE
)
RETURNS JSON AS $$
DECLARE
    v_days_back INTEGER;
    v_since TIMESTAMP WITH TIME ZONE;
    v_today_start TIMESTAMP WITH TIME ZONE;
    v_result JSON;
BEGIN
    -- Determine days back
    v_days_back := CASE 
        WHEN p_period = '1d' THEN 1
        WHEN p_period = '30d' THEN 30
        WHEN p_period = '90d' THEN 90
        ELSE 7
    END;
    
    v_since := now() - (v_days_back || ' days')::INTERVAL;
    v_today_start := date_trunc('day', now());

    WITH base_views AS (
        SELECT *
        FROM page_views
        WHERE created_at >= v_since
        AND (NOT p_exclude_bots OR is_bot = FALSE)
    ),
    summary AS (
        SELECT 
            COUNT(*) as total_views,
            COUNT(DISTINCT ip_hash) as unique_visitors,
            COUNT(*) FILTER (WHERE is_bot) as bot_count,
            COUNT(*) FILTER (WHERE NOT is_bot) as human_count,
            COUNT(*) FILTER (WHERE created_at >= v_today_start) as today_views
        FROM base_views
    ),
    by_day AS (
        SELECT 
            date_trunc('day', created_at)::date as date,
            COUNT(*) as total,
            COUNT(*) FILTER (WHERE NOT is_bot) as humans,
            COUNT(*) FILTER (WHERE is_bot) as bots
        FROM base_views
        GROUP BY 1
        ORDER BY 1 ASC
    ),
    device_breakdown AS (
        SELECT 
            COALESCE(device_type, 'unknown') as name,
            COUNT(*) as value
        FROM base_views
        GROUP BY 1
        ORDER BY 2 DESC
    ),
    top_pages AS (
        SELECT 
            path as page,
            COUNT(*) as views
        FROM base_views
        GROUP BY 1
        ORDER BY 2 DESC
        LIMIT 10
    ),
    browser_breakdown AS (
        SELECT 
            COALESCE(browser, 'Unknown') as name,
            COUNT(*) as value
        FROM base_views
        GROUP BY 1
        ORDER BY 2 DESC
    ),
    os_breakdown AS (
        SELECT 
            COALESCE(os, 'Unknown') as name,
            COUNT(*) as value
        FROM base_views
        GROUP BY 1
        ORDER BY 2 DESC
    ),
    top_referrers AS (
        SELECT 
            COALESCE(
                CASE 
                    WHEN referrer ~ '^https?://' THEN split_part(split_part(referrer, '/', 3), ':', 1)
                    ELSE referrer 
                END, 
                'Direct'
            ) as source,
            COUNT(*) as views
        FROM base_views
        WHERE referrer IS NOT NULL AND referrer != ''
        GROUP BY 1
        ORDER BY 2 DESC
        LIMIT 10
    )
    SELECT json_build_object(
        'totalViews', (SELECT total_views FROM summary),
        'uniqueVisitors', (SELECT unique_visitors FROM summary),
        'botCount', (SELECT bot_count FROM summary),
        'humanCount', (SELECT human_count FROM summary),
        'todayViews', (SELECT today_views FROM summary),
        'trafficByDay', (SELECT json_agg(t) FROM by_day t),
        'deviceBreakdown', (SELECT json_agg(t) FROM device_breakdown t),
        'topPages', (SELECT json_agg(t) FROM top_pages t),
        'browserBreakdown', (SELECT json_agg(t) FROM browser_breakdown t),
        'osBreakdown', (SELECT json_agg(t) FROM os_breakdown t),
        'topReferrers', (SELECT json_agg(t) FROM top_referrers t)
    ) INTO v_result;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
