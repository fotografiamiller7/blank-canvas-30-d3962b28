import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MAX_WALL_CLOCK_MS = 140_000;

function safeSend(controller: ReadableStreamDefaultController, encoder: TextEncoder, data: Record<string, unknown>) {
  try {
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
  } catch {
    // Client disconnected
  }
}

async function sendEmail(resendApiKey: string, to: string, subject: string, html: string): Promise<boolean> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendApiKey}` },
      body: JSON.stringify({
        from: "Nexus Pro <noreply@eazylistas.com>",
        to: [to],
        subject,
        html,
      }),
    });
    if (!response.ok) {
      console.error("Resend error:", await response.text());
      return false;
    }
    await response.json();
    return true;
  } catch (err) {
    console.error("Resend send error:", err);
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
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
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Check admin role
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .single();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { message, subject, user_ids } = await req.json();

    if (!message || typeof message !== "string" || message.trim().length === 0) {
      return new Response(JSON.stringify({ error: "message is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch target profiles
    let query = supabase
      .from("profiles")
      .select("id, username, affiliate_code");

    if (user_ids && Array.isArray(user_ids) && user_ids.length > 0) {
      query = query.in("id", user_ids);
    }

    const { data: profiles, error: profilesError } = await query;
    if (profilesError) {
      return new Response(JSON.stringify({ error: profilesError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!profiles || profiles.length === 0) {
      return new Response(JSON.stringify({ error: "No users found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get emails from auth
    const { data: { users: authUsers } } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    const emailMap = new Map<string, string>();
    authUsers?.forEach((u: any) => emailMap.set(u.id, u.email || ""));

    const emailSubject = subject || "Nexus Pro — Notificação";

    // SSE stream
    const encoder = new TextEncoder();
    const startTime = Date.now();

    const stream = new ReadableStream({
      async start(controller) {
        const total = profiles.length;
        let sent = 0;
        let errors = 0;

        for (let i = 0; i < profiles.length; i++) {
          if (Date.now() - startTime > MAX_WALL_CLOCK_MS) {
            safeSend(controller, encoder, {
              done: true, sent, errors, total, timeout: true,
              message: `Tempo limite atingido. Enviados ${sent}/${total}. Reenvie para os restantes.`,
            });
            controller.close();
            return;
          }

          const profile = profiles[i];
          const username = profile.username || "Usuário";
          const email = emailMap.get(profile.id) || "";

          if (!email) {
            errors++;
            safeSend(controller, encoder, { current: i + 1, total, username, status: "error", error: "Sem e-mail" });
            continue;
          }

          const affiliateLink = profile.affiliate_code
            ? `https://nexxus-pro.online/?ref=${profile.affiliate_code}`
            : "https://nexxus-pro.online";

          const messageText = (message || "")
            .replace(/\{nome\}/gi, username)
            .replace(/\{email\}/gi, email)
            .replace(/\{link_afiliado\}/gi, affiliateLink);

          const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;"><div style="max-width:520px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);"><div style="background:#18181b;padding:32px 24px;text-align:center;"><h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">Nexus Pro</h1></div><div style="padding:32px 24px;"><p style="margin:0 0 20px;color:#3f3f46;font-size:15px;">${messageText.replace(/\n/g, "<br>")}</p></div><div style="padding:16px 24px;background:#fafafa;text-align:center;border-top:1px solid #e4e4e7;"><p style="margin:0;color:#a1a1aa;font-size:11px;">© Nexus Pro — Não responda este e-mail.</p></div></div></body></html>`;

          const ok = await sendEmail(resendApiKey, email, emailSubject, html);

          if (ok) {
            sent++;
            safeSend(controller, encoder, { current: i + 1, total, username, status: "sent" });
          } else {
            errors++;
            safeSend(controller, encoder, { current: i + 1, total, username, status: "error", error: "Falha no envio" });
          }

          // Delay between sends
          if (i < profiles.length - 1) {
            const delay = Math.floor(Math.random() * 1000) + 500;
            await new Promise((r) => setTimeout(r, delay));
          }
        }

        safeSend(controller, encoder, { done: true, sent, errors, total });
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("send-bulk-notification error:", err);
    return new Response(
      JSON.stringify({ error: "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
