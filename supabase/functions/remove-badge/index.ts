import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-license-key",
};

const LOVABLE_API_BASE = "https://api.lovable.dev";
const LOVABLE_PROXY_BASE = "https://proxy-worker.lovable.run/__l5e/proxy";

function normalizeBearerToken(rawToken: string): string {
  const cleaned = rawToken.trim().replace(/^"+|"+$/g, "");
  const withoutPrefix = cleaned.replace(/^Bearer\s+/i, "").trim();
  return `Bearer ${withoutPrefix}`;
}

async function tryRemoveBadge(token: string, projetoId: string): Promise<{ success: boolean; error?: string; status?: number }> {
  const authHeader = normalizeBearerToken(token);
  
  try {
    const badgeRes = await fetch(
      `${LOVABLE_API_BASE}/projects/${projetoId}/badge/visibility`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify({ hide_badge: true }),
      }
    );

    if (!badgeRes.ok) {
      return { success: false, error: "badge_api_error", status: badgeRes.status };
    }

    const deployRes = await fetch(`${LOVABLE_PROXY_BASE}/new-deployment`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: projetoId }),
    });

    if (!deployRes.ok) {
      return { success: true, error: "deploy_error", status: deployRes.status };
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: "fetch_error" };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const licenseKey = req.headers.get("x-license-key")?.trim();
    if (!licenseKey) {
      return new Response(JSON.stringify({ success: false, error: "missing_license" }), { status: 401, headers: corsHeaders });
    }

    const body = await req.json();
    const { token_lovable, tokens_lovable, projeto_id, session_id } = body;

    if (!projeto_id) {
      return new Response(JSON.stringify({ success: false, error: "missing_projeto_id" }), { status: 400, headers: corsHeaders });
    }

    // Validate license
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const anonClient = createClient(supabaseUrl, supabaseAnonKey);

    const { data: licenseData, error: licenseError } = await anonClient.rpc(
      "validar_licenca",
      { chave_token: licenseKey, session_id: session_id || null }
    );

    if (licenseError || !licenseData?.valida) {
      return new Response(JSON.stringify({ success: false, error: licenseData?.motivo || "invalid_license" }), { status: 403, headers: corsHeaders });
    }

    const tokens = Array.isArray(tokens_lovable) ? tokens_lovable : (token_lovable ? [token_lovable] : []);
    if (tokens.length === 0) {
      return new Response(JSON.stringify({ success: false, error: "missing_token_lovable" }), { status: 400, headers: corsHeaders });
    }

    let lastResult = { success: false, error: "all_tokens_failed" };
    for (const token of tokens) {
      const result = await tryRemoveBadge(token, projeto_id);
      if (result.success) {
        return new Response(JSON.stringify({ 
          success: true, 
          message: result.error === "deploy_error" ? "Badge hidden but deploy failed." : "Badge removed and deployment triggered.",
          note: result.error === "deploy_error" ? "Try deploying manually." : undefined,
          session_id: licenseData.session_id 
        }), { status: 200, headers: corsHeaders });
      }
      lastResult = result;
      if (result.status !== 401) break; // If not 401, don't try other tokens
    }

    return new Response(JSON.stringify({ success: false, ...lastResult }), { status: 502, headers: corsHeaders });

  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: "internal_error" }), { status: 500, headers: corsHeaders });
  }
});