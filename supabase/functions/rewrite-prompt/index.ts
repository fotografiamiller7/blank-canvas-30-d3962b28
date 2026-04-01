import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-license-key",
};

const N8N_WEBHOOK_URL = "https://n8n-n8n.fmup3l.easypanel.host/webhook/nexxuspro";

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
    const { text, projeto_id, token_lovable, session_id } = body;

    if (!text || !projeto_id || !token_lovable) {
      return new Response(JSON.stringify({ success: false, error: "missing_fields" }), { status: 400, headers: corsHeaders });
    }

    // 1. Validate license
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

    // 2. Prepare rewrite instruction
    const rewriteInstruction = `Reescreva o seguinte prompt de forma mais clara, detalhada e profissional para obter melhores resultados. Retorne APENAS o prompt reescrito, sem explicações:\n\n${text}`;

    // 3. Forward to n8n (same as proxy-command)
    const n8nPayload = {
      token_lovable,
      projeto_id,
      mensagem: rewriteInstruction,
      modo_pensar: true,
      session_id: licenseData.session_id,
      // Metadata can be empty or we can pass whatever we have
      rota_atual: "/", 
      files: [],
    };

    const n8nResponse = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(n8nPayload),
    });

    const n8nResult = await n8nResponse.json().catch(() => ({}));

    if (!n8nResponse.ok) {
      return new Response(JSON.stringify({ success: false, error: "n8n_error", details: n8nResult }), { status: 502, headers: corsHeaders });
    }

    return new Response(JSON.stringify({
      success: true,
      session_id: licenseData.session_id,
      ...n8nResult
    }), { status: 200, headers: corsHeaders });

  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: "internal_error" }), { status: 500, headers: corsHeaders });
  }
});