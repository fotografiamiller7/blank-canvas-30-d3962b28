import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-license-key, x-layout-mode",
};

// Rate limiting simples em memória (por token)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 30; // máximo de requests
const RATE_LIMIT_WINDOW = 60_000; // por minuto

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return false;
  }
  
  entry.count++;
  if (entry.count > RATE_LIMIT_MAX) {
    return true;
  }
  return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const licenseKey = req.headers.get("x-license-key")?.trim();
    if (!licenseKey) {
      return new Response("console.error('[NexxusPRO] Chave de licença não fornecida.');", {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/javascript" },
      });
    }

    // Rate limiting por token
    if (isRateLimited(licenseKey)) {
      return new Response("console.warn('[NexxusPRO] Muitas requisições. Tente novamente em 1 minuto.');", {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/javascript" },
      });
    }

    // Validate license without rotating session (do NOT call validar_licenca here)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: keyData, error: keyError } = await adminClient
      .from("keys")
      .select("user_id, expires_at, credit_limit, command_count")
      .eq("key", licenseKey)
      .maybeSingle();

    if (keyError || !keyData) {
      return new Response("console.error('[NexxusPRO] Chave de licença inválida.');", {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/javascript" },
      });
    }

    const { data: profileData } = await adminClient
      .from("profiles")
      .select("banned")
      .eq("id", keyData.user_id)
      .maybeSingle();

    if (profileData?.banned) {
      return new Response("console.error('[NexxusPRO] Sua conta foi banida. Contate o suporte.');", {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/javascript" },
      });
    }

    if (keyData.expires_at && new Date(keyData.expires_at) < new Date()) {
      return new Response("console.error('[NexxusPRO] Chave expirada.');", {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/javascript" },
      });
    }

    if (keyData.credit_limit !== null && keyData.credit_limit !== undefined && keyData.command_count >= keyData.credit_limit) {
      return new Response("console.error('[NexxusPRO] Créditos esgotados.');", {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/javascript" },
      });
    }
    const layoutMode = req.headers.get("x-layout-mode") || "floating";
    const fileName = layoutMode === "sidebar" ? "extensao-core-sidebar.js" : "extensao-core-floating.js";
    console.log(`Serving layout=${layoutMode}, file=${fileName}`);
    
    let fileData: Blob | null = null;
    let fileError: unknown = null;

    // Try layout-specific file first
    const result1 = await adminClient.storage.from("extensions").download(fileName);
    fileData = result1.data;
    fileError = result1.error;

    // Fallback to extensao-core.js if layout-specific file not found
    if (fileError || !fileData) {
      console.log("Layout file not found, falling back to extensao-core.js");
      const result2 = await adminClient.storage.from("extensions").download("extensao-core.js");
      fileData = result2.data;
      fileError = result2.error;
    }

    if (fileError || !fileData) {
      console.error("Storage error:", fileError);
      return new Response(JSON.stringify({ error: "Extension not found" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const code = await fileData.text();

    return new Response(code, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/javascript",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (err) {
    console.error("serve-extension error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
