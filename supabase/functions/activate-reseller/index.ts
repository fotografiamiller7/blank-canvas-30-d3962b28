import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify user
    const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Usuário inválido" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    // Check if there's an existing subscription
    const { data: existing } = await supabase
      .from("reseller_subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .single();

    const now = new Date();
    let expiresAt: Date;

    if (existing && existing.status === "active" && new Date(existing.expires_at) > now) {
      // Extend from current expiry
      expiresAt = new Date(new Date(existing.expires_at).getTime() + 30 * 24 * 60 * 60 * 1000);
      await supabase
        .from("reseller_subscriptions")
        .update({ expires_at: expiresAt.toISOString(), status: "active" })
        .eq("id", existing.id);
    } else if (existing) {
      // Reactivate expired/cancelled subscription
      expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      await supabase
        .from("reseller_subscriptions")
        .update({
          expires_at: expiresAt.toISOString(),
          started_at: now.toISOString(),
          status: "active",
        })
        .eq("id", existing.id);
    } else {
      // Create new subscription
      expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      await supabase.from("reseller_subscriptions").insert({
        user_id: user.id,
        status: "active",
        started_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        expires_at: expiresAt.toISOString(),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("activate-reseller error:", err);
    return new Response(JSON.stringify({ error: "Erro interno" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
