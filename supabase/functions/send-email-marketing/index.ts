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

    const { subject, html_body, user_ids, template_type } = await req.json();

    if (!subject || !html_body) {
      return new Response(JSON.stringify({ error: "Subject and body are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (!resendKey) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch users with emails
    const { data: { users: authUsers } } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (!authUsers || authUsers.length === 0) {
      return new Response(JSON.stringify({ error: "No users found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch profiles for variable replacement
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, username, affiliate_code");

    const profileMap = new Map<string, { username: string; affiliate_code: string | null }>();
    profiles?.forEach((p: any) => profileMap.set(p.id, { username: p.username, affiliate_code: p.affiliate_code }));

    // Filter target users
    let targetUsers = authUsers.filter((u: any) => u.email);
    if (user_ids && Array.isArray(user_ids) && user_ids.length > 0) {
      const idSet = new Set(user_ids);
      targetUsers = targetUsers.filter((u: any) => idSet.has(u.id));
    }

    if (targetUsers.length === 0) {
      return new Response(JSON.stringify({ error: "No target users with email found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // SSE stream
    const encoder = new TextEncoder();
    const startTime = Date.now();

    const stream = new ReadableStream({
      async start(controller) {
        const total = targetUsers.length;
        let sent = 0;
        let errors = 0;

        for (let i = 0; i < targetUsers.length; i++) {
          if (Date.now() - startTime > MAX_WALL_CLOCK_MS) {
            safeSend(controller, encoder, {
              done: true, sent, errors, total, timeout: true,
              message: `Tempo limite atingido. Enviados ${sent}/${total}.`,
            });
            controller.close();
            return;
          }

          const user = targetUsers[i];
          const profile = profileMap.get(user.id);
          const username = profile?.username || "Usuário";
          const email = user.email!;
          const affiliateLink = profile?.affiliate_code
            ? `https://nexxus-pro.online/?ref=${profile.affiliate_code}`
            : "https://nexxus-pro.online";

          // Replace variables in subject and body
          const finalSubject = subject
            .replace(/\{nome\}/gi, username)
            .replace(/\{email\}/gi, email)
            .replace(/\{link_afiliado\}/gi, affiliateLink);

          const finalBody = html_body
            .replace(/\{nome\}/gi, username)
            .replace(/\{email\}/gi, email)
            .replace(/\{link_afiliado\}/gi, affiliateLink);

          try {
            const res = await fetch("https://api.resend.com/emails", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${resendKey}`,
              },
              body: JSON.stringify({
                from: "Nexus Pro <noreply@eazylistas.com>",
                to: [email],
                subject: finalSubject,
                html: finalBody,
                headers: {
                  "List-Unsubscribe": `<mailto:unsubscribe@eazylistas.com?subject=unsubscribe>`,
                  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
                },
              }),
            });

            if (!res.ok) {
              const errText = await res.text();
              console.error(`Email error for ${email}:`, errText);
              errors++;
              safeSend(controller, encoder, { current: i + 1, total, username, email, status: "error", error: "Falha no envio" });
            } else {
              await res.json();
              sent++;
              safeSend(controller, encoder, { current: i + 1, total, username, email, status: "sent" });

              // Update tracking columns based on template type
              const templateToColumn: Record<string, string> = {
                "recovery": "recovery_email_sent_at",
                "affiliates": "affiliate_email_sent_at",
                "youtube": "youtube_email_sent_at",
                "novidades": "news_email_sent_at",
                "afiliados_update": "afiliados_update_email_sent_at",
                "promo": "promo_email_sent_at",
                "manutencao": "maintenance_email_sent_at",
              };

              const column = template_type ? templateToColumn[template_type] : null;
              if (column) {
                await supabase.from("profiles").update({ [column]: new Date().toISOString() }).eq("id", user.id);
              }
            }
          } catch (err) {
            console.error(`Exception sending to ${email}:`, err);
            errors++;
            safeSend(controller, encoder, { current: i + 1, total, username, email, status: "error", error: "Erro de conexão" });
          }

          // Small delay between sends to avoid rate limiting
          if (i < targetUsers.length - 1) {
            await new Promise((r) => setTimeout(r, 500));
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
    console.error("send-email-marketing error:", err);
    return new Response(
      JSON.stringify({ error: "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
