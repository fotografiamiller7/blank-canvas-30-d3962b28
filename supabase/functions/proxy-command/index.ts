import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-license-key",
};

// Rate limiting em memória por license key
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW = 60_000;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT_MAX;
}

const N8N_WEBHOOK_URL =
  "https://n8n-n8n.fmup3l.easypanel.host/webhook/nexxuspro";

// Input validation helpers
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MENSAGEM_LENGTH = 10_000;
const MAX_PROJETO_DETALHES_LENGTH = 20_000; // kept but unused
const MAX_FILES = 10;

function validateInputs(body: Record<string, unknown>): string | null {
  const { token_lovable, projeto_id, mensagem, files, projeto_detalhes } = body;

  if (!token_lovable || typeof token_lovable !== "string") {
    return "missing_token_lovable";
  }

  if (!projeto_id || typeof projeto_id !== "string" || projeto_id.trim() === "") {
    return "missing_projeto_id";
  }

  // Validate projeto_id format (UUID or Lovable project ID format)
  if (projeto_id.length > 100 || projeto_id.length < 5) {
    return "invalid_projeto_id";
  }

  if (mensagem !== undefined && mensagem !== null) {
    if (typeof mensagem !== "string") {
      return "invalid_mensagem";
    }
    if (mensagem.length > MAX_MENSAGEM_LENGTH) {
      return "mensagem_too_long";
    }
  }

  // projeto_detalhes is intentionally ignored — not needed

  if (files !== undefined && files !== null) {
    if (!Array.isArray(files)) {
      return "invalid_files";
    }
    if (files.length > MAX_FILES) {
      return "too_many_files";
    }
  }

  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Validate license key header
    const licenseKey = req.headers.get("x-license-key")?.trim();
    if (!licenseKey) {
      return new Response(
        JSON.stringify({ success: false, error: "missing_license" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Rate limit
    if (isRateLimited(licenseKey)) {
      return new Response(
        JSON.stringify({ success: false, error: "rate_limited" }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Parse body
    const body = await req.json();
    
    // 4. Validate inputs
    const validationError = validateInputs(body);
    if (validationError) {
      return new Response(
        JSON.stringify({ success: false, error: validationError }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { token_lovable, projeto_id, mensagem, files, modo_pensar, session_id, projeto_nome, projeto_visibilidade, projeto_publicado, projeto_url, projeto_screenshot } = body;

    // 5. Validate license via RPC (checks expiry, credits, ban status)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const anonClient = createClient(supabaseUrl, supabaseAnonKey);

    const { data: licenseData, error: licenseError } = await anonClient.rpc(
      "validar_licenca",
      { chave_token: licenseKey, session_id: session_id || null }
    );

    if (licenseError || !licenseData?.valida) {
      const motivo = licenseData?.motivo || "invalid_license";

      // Send WhatsApp community invite when test token time expires
      if (motivo === "tempo_esgotado") {
        const adminClient = createClient(supabaseUrl, serviceRoleKey);
        try {
          const { data: keyRow } = await adminClient
            .from("keys")
            .select("id, user_id, feedback_sent_at, type")
            .eq("key", licenseKey)
            .single();

          if (keyRow && keyRow.type === "test" && !keyRow.feedback_sent_at) {
            await adminClient
              .from("keys")
              .update({ feedback_sent_at: new Date().toISOString() })
              .eq("id", keyRow.id);

            const { data: profile } = await adminClient
              .from("profiles")
              .select("phone, username")
              .eq("id", keyRow.user_id)
              .single();

            const userPhone = profile?.phone?.replace(/\D/g, "");
            const evolutionApiUrl = Deno.env.get("EVOLUTION_API_URL");
            const evolutionApiKey = Deno.env.get("EVOLUTION_API_KEY");
            const evolutionInstance = Deno.env.get("EVOLUTION_INSTANCE_NAME");

            if (evolutionApiUrl && evolutionApiKey && evolutionInstance && userPhone) {
              const userName = profile?.username || "usuário";
              const msg = "👋 Olá, *" + userName + "*!\n\nSeu *tempo de teste* do Nexus Pro acabou! Esperamos que tenha gostado da experiência. 🚀\n\n💬 Entre na nossa *comunidade oficial* no WhatsApp para tirar dúvidas, receber novidades e promoções exclusivas:\n\n👉 https://chat.whatsapp.com/EL2QrCvwXHTKdtUzFCwMHM\n\nPara continuar usando o Nexus Pro, adquira um pacote de créditos no seu painel:\n🔗 https://nexxus-pro.online/dashboard\n\n_© Nexus Pro — Todos os direitos reservados._";
              await fetch(`${evolutionApiUrl}/message/sendText/${evolutionInstance}`, {
                method: "POST",
                headers: { "Content-Type": "application/json", apikey: evolutionApiKey },
                body: JSON.stringify({ number: userPhone, text: msg }),
              });
            }
          }
        } catch (e) {
          console.error("Test token expiry invite error:", e);
        }
      }

      return new Response(
        JSON.stringify({ success: false, error: motivo }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 6. Server-side: Increment command count (using service role to prevent client abuse)
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: creditData } = await adminClient.rpc("increment_command_count", {
      chave_token: licenseKey,
    });

    // Check for test token time expiry (motivo from validar_licenca handles this now)
    // credits_exhausted still applies for pack tokens with credit limits
    if (creditData?.credits_exhausted) {
      // Send WhatsApp community invite (only once per key)
      try {
        const { data: keyRow } = await adminClient
          .from("keys")
          .select("id, user_id, feedback_sent_at, type")
          .eq("key", licenseKey)
          .single();

        if (keyRow && !keyRow.feedback_sent_at) {
          // Mark as sent immediately to prevent duplicates
          await adminClient
            .from("keys")
            .update({ feedback_sent_at: new Date().toISOString() })
            .eq("id", keyRow.id);

          const { data: profile } = await adminClient
            .from("profiles")
            .select("phone, username")
            .eq("id", keyRow.user_id)
            .single();

          const userPhone = profile?.phone?.replace(/\D/g, "");
          const evolutionApiUrl = Deno.env.get("EVOLUTION_API_URL");
          const evolutionApiKey = Deno.env.get("EVOLUTION_API_KEY");
          const evolutionInstance = Deno.env.get("EVOLUTION_INSTANCE_NAME");

          if (evolutionApiUrl && evolutionApiKey && evolutionInstance && userPhone) {
            const userName = profile?.username || "usuário";
            const msg = "👋 Olá, *" + userName + "*!\n\nSeu *tempo de teste* do Nexus Pro acabou! Esperamos que tenha gostado da experiência. 🚀\n\n💬 Entre na nossa *comunidade oficial* no WhatsApp para tirar dúvidas, receber novidades e promoções exclusivas:\n\n👉 https://chat.whatsapp.com/EL2QrCvwXHTKdtUzFCwMHM\n\nPara continuar usando o Nexus Pro, adquira um pacote de créditos no seu painel:\n🔗 https://nexxus-pro.online/dashboard\n\n_© Nexus Pro — Todos os direitos reservados._";

            await fetch(`${evolutionApiUrl}/message/sendText/${evolutionInstance}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                apikey: evolutionApiKey,
              },
              body: JSON.stringify({ number: userPhone, text: msg }),
            });
          }
        }
      } catch (e) {
        console.error("Community invite send error:", e);
      }

      return new Response(
        JSON.stringify({ success: false, error: "creditos_esgotados" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 7. Forward to n8n webhook
    const n8nPayload = {
      token_lovable,
      projeto_id,
      projeto_nome: projeto_nome || null,
      projeto_visibilidade: projeto_visibilidade || null,
      projeto_publicado: projeto_publicado ?? null,
      projeto_url: projeto_url || null,
      projeto_screenshot: projeto_screenshot || null,
      mensagem: mensagem || "",
      files: files || [],
      modo_pensar: modo_pensar === true,
      session_id: licenseData?.session_id || session_id || null,
    };

    const n8nResponse = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(n8nPayload),
    });

    const n8nResult = await n8nResponse.json().catch(() => ({}));

    if (!n8nResponse.ok) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "n8n_error",
          details: n8nResult,
        }),
        {
          status: n8nResponse.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // 9. Return success with credit info
    return new Response(
      JSON.stringify({
        success: true,
        session_id: licenseData?.session_id || session_id || null,
        command_count: creditData?.command_count,
        credit_limit: creditData?.credit_limit,
        ...n8nResult,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("proxy-command error:", err);
    return new Response(
      JSON.stringify({ success: false, error: "internal_error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
