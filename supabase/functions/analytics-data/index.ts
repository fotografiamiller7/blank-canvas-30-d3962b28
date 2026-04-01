import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = claimsData.claims.sub;
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Check admin
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { period = "7d", exclude_bots = false } = await req.json().catch(() => ({}));

    let daysBack = 7;
    if (period === "1d") daysBack = 1;
    else if (period === "30d") daysBack = 30;
    else if (period === "90d") daysBack = 90;

    const since = new Date();
    since.setDate(since.getDate() - daysBack);
    const sinceISO = since.toISOString();

    // Fetch all rows with automatic pagination (Supabase limits to 1000 per query)
    const PAGE_SIZE = 1000;
    let views: any[] = [];
    let offset = 0;
    while (true) {
      let query = supabase
        .from("page_views")
        .select("*")
        .gte("created_at", sinceISO)
        .order("created_at", { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);
      if (exclude_bots) query = query.eq("is_bot", false);

      const { data, error } = await query;
      if (error) throw error;
      if (!data || data.length === 0) break;
      views = views.concat(data);
      if (data.length < PAGE_SIZE) break;
      offset += PAGE_SIZE;
    }

    // Aggregate
    const totalViews = views.length;
    const uniqueIPs = new Set(views.map((v: any) => v.ip_hash)).size;
    const botCount = views.filter((v: any) => v.is_bot).length;
    const humanCount = totalViews - botCount;

    // Today stats
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayViews = views.filter((v: any) => new Date(v.created_at) >= todayStart).length;

    // By day
    const byDay: Record<string, { total: number; humans: number; bots: number }> = {};
    views.forEach((v: any) => {
      const day = v.created_at.substring(0, 10);
      if (!byDay[day]) byDay[day] = { total: 0, humans: 0, bots: 0 };
      byDay[day].total++;
      if (v.is_bot) byDay[day].bots++;
      else byDay[day].humans++;
    });
    const trafficByDay = Object.entries(byDay).map(([date, d]) => ({ date, ...d }));

    // By device
    const byDevice: Record<string, number> = {};
    views.forEach((v: any) => {
      const d = v.device_type || "unknown";
      byDevice[d] = (byDevice[d] || 0) + 1;
    });
    const deviceBreakdown = Object.entries(byDevice).map(([name, value]) => ({ name, value }));

    // By page
    const byPage: Record<string, number> = {};
    views.forEach((v: any) => {
      byPage[v.path] = (byPage[v.path] || 0) + 1;
    });
    const topPages = Object.entries(byPage)
      .map(([page, views]) => ({ page, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    // By browser
    const byBrowser: Record<string, number> = {};
    views.forEach((v: any) => {
      const b = v.browser || "Unknown";
      byBrowser[b] = (byBrowser[b] || 0) + 1;
    });
    const browserBreakdown = Object.entries(byBrowser).map(([name, value]) => ({ name, value }));

    // By OS
    const byOS: Record<string, number> = {};
    views.forEach((v: any) => {
      const o = v.os || "Unknown";
      byOS[o] = (byOS[o] || 0) + 1;
    });
    const osBreakdown = Object.entries(byOS).map(([name, value]) => ({ name, value }));

    // Top referrers
    const byRef: Record<string, number> = {};
    views.forEach((v: any) => {
      if (v.referrer) {
        try {
          const host = new URL(v.referrer).hostname || v.referrer;
          byRef[host] = (byRef[host] || 0) + 1;
        } catch {
          byRef[v.referrer] = (byRef[v.referrer] || 0) + 1;
        }
      }
    });
    const topReferrers = Object.entries(byRef)
      .map(([source, views]) => ({ source, views }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    return new Response(JSON.stringify({
      totalViews,
      uniqueVisitors: uniqueIPs,
      botCount,
      humanCount,
      todayViews,
      trafficByDay,
      deviceBreakdown,
      topPages,
      browserBreakdown,
      osBreakdown,
      topReferrers,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
