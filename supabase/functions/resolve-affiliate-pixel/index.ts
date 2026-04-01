import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { affiliate_code } = await req.json();

    if (!affiliate_code || typeof affiliate_code !== "string") {
      return new Response(JSON.stringify({ pixel_id: null }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data } = await supabase
      .from("profiles")
      .select("meta_pixel_id")
      .eq("affiliate_code", affiliate_code)
      .single();

    return new Response(JSON.stringify({ pixel_id: data?.meta_pixel_id || null }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("resolve-affiliate-pixel error:", err);
    return new Response(JSON.stringify({ pixel_id: null }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
