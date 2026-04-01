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
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub;
    const userEmail = claimsData.claims.email as string || "user@example.com";

    const { payment_method, card_token, installments, token_type, credit_amount, is_reseller } = await req.json();
    const isTimed = typeof token_type === "string" && /^timed_\d+[hd]$/.test(token_type);
    const isPack = token_type === "pack" || (typeof token_type === "string" && token_type.startsWith("pack_"));
    const isResellerSubscription = token_type === "reseller_subscription";
    const resolvedTokenType = isResellerSubscription ? "reseller_subscription" : isTimed ? token_type : isPack ? "pack" : token_type === "basic" ? "basic" : "pro";
    const accessToken = Deno.env.get("MERCADO_PAGO_ACCESS_TOKEN")!;

    // Get dynamic price from app_settings
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );
    
    let priceKey: string;
    let defaultPrice: string;
    if (isResellerSubscription) {
      priceKey = "reseller_monthly_price";
      defaultPrice = "50";
    } else if (isTimed) {
      priceKey = `${token_type}_price`;
      defaultPrice = "50";
    } else if (resolvedTokenType === "basic") {
      priceKey = "basic_token_price";
      defaultPrice = "80";
    } else if (resolvedTokenType === "pack") {
      const ca = Number(credit_amount) || (typeof token_type === "string" && token_type.startsWith("pack_") ? Number(token_type.split("_")[1]) : 50) || 50;
      priceKey = `pack_${ca}_price`;
      defaultPrice = "30";
    } else {
      priceKey = "pro_token_price";
      defaultPrice = "150";
    }
    
    const { data: priceSetting } = await serviceClient
      .from("app_settings")
      .select("value")
      .eq("key", priceKey)
      .single();
    let price = priceSetting?.value || defaultPrice;
    let priceNum = Number(price);

    // Apply reseller discount if applicable
    if (is_reseller && !isResellerSubscription) {
      const { data: resellerSub } = await serviceClient
        .from("reseller_subscriptions")
        .select("id, expires_at")
        .eq("user_id", userId)
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (resellerSub) {
        const { data: discountSetting } = await serviceClient
          .from("app_settings")
          .select("value")
          .eq("key", "reseller_discount_percentage")
          .single();
        
        if (discountSetting?.value) {
          const discount = Number(discountSetting.value);
          priceNum = Math.round(priceNum * (1 - discount / 100) * 100) / 100;
        }
      }
    }

    const priceStr = priceNum.toFixed(2);

    const payer = { email: userEmail };

    let orderBody: Record<string, unknown>;

    if (payment_method === "pix") {
      orderBody = {
        type: "online",
        payer,
        total_amount: priceStr,
        external_reference: userId,
        transactions: {
          payments: [
            {
              amount: priceStr,
              payment_method: {
                id: "pix",
                type: "bank_transfer",
              },
            },
          ],
        },
      };
    } else if (payment_method === "credit_card") {
      if (!card_token) {
        return new Response(JSON.stringify({ error: "card_token is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      orderBody = {
        type: "online",
        payer,
        total_amount: priceStr,
        external_reference: userId,
        transactions: {
          payments: [
            {
              amount: priceStr,
              payment_method: {
                id: "master",
                type: "credit_card",
                token: card_token,
                installments: installments || 1,
              },
            },
          ],
        },
      };
    } else {
      return new Response(JSON.stringify({ error: "Invalid payment_method" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const mpResponse = await fetch("https://api.mercadopago.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": crypto.randomUUID(),
      },
      body: JSON.stringify(orderBody),
    });

    const mpData = await mpResponse.json();
    console.log("MP response:", JSON.stringify(mpData));

    if (!mpResponse.ok) {
      console.error("Mercado Pago error:", JSON.stringify(mpData));
      return new Response(JSON.stringify({ error: "Payment creation failed", details: mpData }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Save payment record via service client to bypass RLS
    const { error: insertError } = await serviceClient.from("payments").insert({
      user_id: userId,
      order_id: mpData.id,
      status: "pending",
      payment_method,
      amount: priceNum,
      token_type: resolvedTokenType === "pack" ? `pack_${Number(credit_amount) || 50}` : resolvedTokenType,
      payment_gateway: "mercadopago",
    });

    if (insertError) {
      console.error("Insert error:", insertError);
    }

    // Build response
    const result: Record<string, unknown> = {
      order_id: mpData.id,
      status: mpData.status,
    };

    if (payment_method === "pix") {
      const payment = mpData.transactions?.payments?.[0];
      const pixData = payment?.payment_method;
      if (pixData) {
        result.qr_code = pixData.qr_code;
        result.qr_code_base64 = pixData.qr_code_base64;
      }
    }

    // If immediately approved (credit card), use atomic RPC
    if (mpData.status === "paid" || mpData.status === "approved") {
      const { data: rpcResult, error: rpcError } = await serviceClient.rpc("process_payment_approval", {
        p_order_id: mpData.id,
        p_user_id: userId,
      });

      if (rpcError) {
        console.error("RPC error:", JSON.stringify(rpcError));
      } else if (rpcResult?.processed) {
        result.key = {
          id: rpcResult.key_id,
          key: rpcResult.key,
          type: rpcResult.token_type,
        };
      }
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
