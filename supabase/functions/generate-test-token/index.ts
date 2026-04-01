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
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Token não fornecido" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await anonClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Usuário não autenticado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse verification code from body
    let verificationCode: string | null = null;
    try {
      const body = await req.json();
      verificationCode = body?.verification_code?.trim()?.toUpperCase() || null;
    } catch {
      // no body
    }

    if (!verificationCode) {
      return new Response(JSON.stringify({ error: "Código de verificação é obrigatório." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate: max 20 chars, alphanumeric only
    if (verificationCode.length > 20 || !/^[A-Z0-9]+$/.test(verificationCode)) {
      return new Response(JSON.stringify({ error: "Código de verificação inválido." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const serviceClient = createClient(supabaseUrl, serviceRoleKey);

    // Validate verification code against user's affiliate_code
    const { data: profile, error: profileError } = await serviceClient
      .from("profiles")
      .select("affiliate_code, username")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return new Response(JSON.stringify({ error: "Perfil não encontrado." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!profile.affiliate_code || verificationCode !== profile.affiliate_code.toUpperCase()) {
      return new Response(JSON.stringify({ error: "Código de verificação incorreto." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if user already has a test key
    const { data: existingKeys } = await serviceClient
      .from("keys")
      .select("*")
      .eq("user_id", user.id)
      .eq("type", "test");

    if (existingKeys && existingKeys.length > 0) {
      return new Response(JSON.stringify({ error: "Você já possui um token de teste." }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate test token
    const { data: generatedToken, error: rpcError } = await serviceClient.rpc(
      "generate_token_string",
      { prefix: "TESTE" }
    );

    if (rpcError || !generatedToken) {
      console.error("RPC error:", rpcError);
      return new Response(JSON.stringify({ error: "Falha ao gerar token." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const tokenString = generatedToken;

    const { data: newKey, error: insertError } = await serviceClient
      .from("keys")
      .insert({
        user_id: user.id,
        key: tokenString,
        type: "test",
        credit_limit: 50,
        expires_at: null,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      return new Response(JSON.stringify({ error: "Falha ao salvar token." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch trial duration from settings
    const { data: trialSetting } = await serviceClient
      .from("app_settings")
      .select("value")
      .eq("key", "trial_duration_minutes")
      .single();
    const trialDuration = trialSetting?.value || "20";

    // Send notifications
    let emailSent = false;
    let whatsappSent = false;
    const username = profile.username || "usuário";

    // 1. Send WhatsApp notification via Evolution API
    try {
      const evolutionApiUrl = Deno.env.get("EVOLUTION_API_URL");
      const evolutionApiKey = Deno.env.get("EVOLUTION_API_KEY");
      const evolutionInstance = Deno.env.get("EVOLUTION_INSTANCE_NAME");

      // Get user's phone from profile
      const { data: fullProfile } = await serviceClient
        .from("profiles")
        .select("phone")
        .eq("id", user.id)
        .single();

      const userPhone = fullProfile?.phone?.replace(/\D/g, "");

      if (evolutionApiUrl && evolutionApiKey && evolutionInstance && userPhone) {
        const waMessage = `🔑 *Seu Token de Teste Nexus Pro*\n\nOlá, *${username}*! Seu token de teste foi gerado com sucesso.\n\n✅ *Sua Chave:* \`${tokenString}\`\n✅ *Créditos:* 50 créditos para testar sem pressa\n\nAcesse seu painel para começar a usar:\nhttps://nexxus-pro.online/dashboard\n\n_© Nexus Pro — Todos os direitos reservados._`;

        const waRes = await fetch(`${evolutionApiUrl}/message/sendText/${evolutionInstance}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: evolutionApiKey,
          },
          body: JSON.stringify({
            number: userPhone,
            text: waMessage,
          }),
        });
        whatsappSent = waRes.ok;
        if (!waRes.ok) console.error("Evolution API error:", await waRes.text());
      }
    } catch (waErr) {
      console.error("WhatsApp send error:", waErr);
    }

    // 2. Send email notification via Resend
    try {
      const resendApiKey = Deno.env.get("RESEND_API_KEY");
      if (resendApiKey && user.email) {
        const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);">
    <div style="background:#18181b;padding:32px 24px;text-align:center;">
      <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">🔑 Seu Token de Teste Nexus Pro</h1>
      <p style="margin:8px 0 0;color:#a1a1aa;font-size:13px;">Gerado com sucesso!</p>
    </div>
    <div style="padding:32px 24px;">
      <p style="margin:0 0 20px;color:#3f3f46;font-size:15px;">Olá, <strong>${username}</strong>!</p>
      <p style="margin:0 0 24px;color:#3f3f46;font-size:14px;">Seu token de teste foi gerado. <strong>Você tem 50 créditos para usar como quiser!</strong> Os créditos não expiram.</p>
      <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:20px;margin:0 0 24px;text-align:center;">
        <p style="margin:0 0 8px;color:#065f46;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Sua Chave de Teste (50 Créditos)</p>
        <p style="margin:0;font-size:18px;font-weight:700;color:#065f46;letter-spacing:1px;word-break:break-all;">${tokenString}</p>
      </div>
      <a href="https://nexxus-pro.online/dashboard" style="display:block;text-align:center;background:#18181b;color:#ffffff;padding:14px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">Acessar Meu Painel →</a>
    </div>
    <div style="padding:16px 24px;background:#fafafa;text-align:center;border-top:1px solid #e4e4e7;">
      <p style="margin:0;color:#a1a1aa;font-size:11px;">© Nexus Pro — Todos os direitos reservados.</p>
    </div>
  </div>
</body>
</html>`;
        const emailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${resendApiKey}`,
          },
          body: JSON.stringify({
            from: "Nexus Pro <noreply@eazylistas.com>",
            to: [user.email],
            subject: "🔑 Seu token de teste Nexus Pro",
            html,
          }),
        });
        emailSent = emailRes.ok;
        if (!emailRes.ok) console.error("Resend error:", await emailRes.text());
      }
    } catch (emailErr) {
      console.error("Email send error:", emailErr);
    }

    return new Response(JSON.stringify({ ...newKey, notification_sent: emailSent, whatsapp_sent: whatsappSent }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(
      JSON.stringify({ error: "Erro interno do servidor." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
