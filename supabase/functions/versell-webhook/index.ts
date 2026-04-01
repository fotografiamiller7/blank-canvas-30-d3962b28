import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function sendEmailNotification(email: string, username: string, tokenType: string, key: string, amount: number, gateway: string): Promise<boolean> {
  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) return false;

    const gatewayLabel = gateway === "mercadopago" ? "Mercado Pago" : "VersellPay";
    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:520px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);">
    <div style="background:#18181b;padding:32px 24px;text-align:center;">
      <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">✅ Compra Confirmada</h1>
    </div>
    <div style="padding:32px 24px;">
      <p style="margin:0 0 20px;color:#3f3f46;font-size:15px;">Olá, <strong>${username || "cliente"}</strong>!</p>
      <div style="background:#f4f4f5;border-radius:8px;padding:20px;margin:0 0 20px;">
        <p style="margin:0 0 4px;color:#71717a;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Resumo do Pedido</p>
        <table style="width:100%;border-collapse:collapse;margin-top:12px;">
          <tr><td style="padding:6px 0;color:#71717a;font-size:14px;">Plano</td><td style="padding:6px 0;text-align:right;color:#18181b;font-size:14px;font-weight:600;">Token ${tokenType === "basic" ? "PREMIUM" : tokenType.toUpperCase()}</td></tr>
          <tr><td style="padding:6px 0;color:#71717a;font-size:14px;">Valor</td><td style="padding:6px 0;text-align:right;color:#18181b;font-size:14px;font-weight:600;">R$${amount.toFixed(2).replace('.', ',')}</td></tr>
          <tr><td style="padding:6px 0;color:#71717a;font-size:14px;">Gateway</td><td style="padding:6px 0;text-align:right;color:#18181b;font-size:14px;">${gatewayLabel}</td></tr>
        </table>
      </div>
      <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:20px;margin:0 0 20px;text-align:center;">
        <p style="margin:0 0 8px;color:#065f46;font-size:12px;text-transform:uppercase;letter-spacing:1px;">🔑 Sua Chave de Acesso</p>
        <p style="margin:0;font-size:18px;font-weight:700;color:#065f46;letter-spacing:1px;word-break:break-all;">${key}</p>
      </div>
      <div style="background:#fef2f2;border:1px solid #fca5a5;border-radius:8px;padding:20px;margin:0 0 20px;text-align:center;">
        <p style="margin:0 0 8px;color:#991b1b;font-size:12px;text-transform:uppercase;letter-spacing:1px;">📺 Vídeo Tutorial</p>
        <p style="margin:0 0 12px;color:#3f3f46;font-size:13px;">Veja como instalar e ativar a extensão:</p>
        <a href="https://youtu.be/0iw4_KjQ82w" style="display:inline-block;background:#ef4444;color:#ffffff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:600;font-size:13px;">▶ Assistir Vídeo</a>
      </div>
      <a href="https://nexxus-pro.online/dashboard" style="display:block;text-align:center;background:#18181b;color:#ffffff;padding:14px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
        Acessar Painel →
      </a>
      <p style="margin:20px 0 0;color:#a1a1aa;font-size:13px;text-align:center;">Obrigado pela compra! 🚀</p>
    </div>
    <div style="padding:16px 24px;background:#fafafa;text-align:center;border-top:1px solid #e4e4e7;">
      <p style="margin:0;color:#a1a1aa;font-size:11px;">© Nexus Pro — Não responda este e-mail.</p>
    </div>
  </div>
</body>
</html>`;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: "Nexus Pro <noreply@eazylistas.com>",
        to: [email],
        subject: "✅ Compra confirmada — Nexus Pro",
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

async function sendPurchaseNotification(
  supabase: any,
  userId: string,
  tokenType: string,
  key: string,
  amount: number,
  gateway: string
) {
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", userId)
      .single();

    if (!profile) return;

    const { data: authUser } = await supabase.auth.admin.getUserById(userId);
    const email = authUser?.user?.email;

    if (email) {
      const emailOk = await sendEmailNotification(email, profile.username || "", tokenType, key, amount, gateway);
      if (emailOk) console.log(`Purchase notification sent via email to ${email}`);
      else console.error("Email notification failed");
    }
  } catch (err) {
    console.error("Purchase notification error:", err);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    console.log("VersellPay webhook received:", JSON.stringify(body));

    const { idTransaction, statusTransaction } = body;

    if (!idTransaction) {
      console.log("No idTransaction in webhook, ignoring");
      return new Response(JSON.stringify({ received: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    console.log(`VersellPay transaction ${idTransaction} status: ${statusTransaction}`);

    if (statusTransaction === "PAID_OUT") {
      // Verify the payment exists in our DB with pending status before processing
      const { data: payment, error: paymentError } = await supabase
        .from("payments")
        .select("id, status, user_id, payment_gateway")
        .eq("order_id", String(idTransaction))
        .eq("payment_gateway", "versellpay")
        .single();

      if (paymentError || !payment) {
        console.error("Payment not found for idTransaction:", idTransaction);
        return new Response(JSON.stringify({ received: true, error: "Payment not found" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (payment.status === "approved") {
        console.log("Payment already approved for idTransaction:", idTransaction);
        return new Response(JSON.stringify({ received: true, already_processed: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (payment.status !== "pending") {
        console.error("Payment in unexpected status:", payment.status, "for idTransaction:", idTransaction);
        return new Response(JSON.stringify({ received: true, error: "Invalid payment status" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Re-verify with VersellPay API
      const clientId = Deno.env.get("VERSELL_PAY_CLIENT_ID");
      const clientSecret = Deno.env.get("VERSELL_PAY_CLIENT_SECRET");

      if (clientId && clientSecret) {
        try {
          const verifyResponse = await fetch(
            `https://api.versellpay.com/api/v1/gateway/consult-transaction/${idTransaction}`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                "vspi": clientId,
                "vsps": clientSecret,
              },
            }
          );

          if (verifyResponse.ok) {
            const verifyData = await verifyResponse.json();
            console.log("VersellPay verification response:", JSON.stringify(verifyData));

            if (verifyData.statusTransaction !== "PAID_OUT") {
              console.error("VersellPay API says transaction is NOT PAID_OUT:", verifyData.statusTransaction);
              return new Response(JSON.stringify({ received: true, error: "Payment not confirmed by provider" }), {
                headers: { ...corsHeaders, "Content-Type": "application/json" },
              });
            }
          } else {
            console.warn("VersellPay verification request failed, status:", verifyResponse.status);
            // If verification API fails, still proceed with DB-validated payment
            // but log for monitoring
          }
        } catch (verifyErr) {
          console.warn("VersellPay verification error (proceeding with DB validation):", verifyErr);
        }
      }

      const { data: result, error: rpcError } = await supabase.rpc("process_payment_approval", {
        p_order_id: String(idTransaction),
      });

      if (rpcError) {
        console.error("RPC error:", JSON.stringify(rpcError));
      } else if (result?.processed) {
        console.log(`Token ${result.token_type?.toUpperCase()} generated for user ${result.user_id} via VersellPay webhook`);
        await sendPurchaseNotification(
          supabase,
          result.user_id,
          result.token_type,
          result.key,
          Number(result.amount || 0),
          "versellpay"
        );
      } else {
        console.log("Payment already processed or not found for idTransaction:", idTransaction);
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("VersellPay webhook error:", err);
    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
