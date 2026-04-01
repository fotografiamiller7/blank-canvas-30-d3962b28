import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const generateTokenString = (prefix: string) => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const segment = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${prefix}-${segment()}-${segment()}-${segment()}`;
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
    const userEmail = (claimsData.claims.email as string) || "user@example.com";

    const { token_type, credit_amount, is_reseller } = await req.json();
    const isTimed = typeof token_type === "string" && /^timed_\d+[hd]$/.test(token_type);
    const isPack = token_type === "pack" || (typeof token_type === "string" && token_type.startsWith("pack_"));
    const isResellerSubscription = token_type === "reseller_subscription";
    const resolvedTokenType = isResellerSubscription ? "reseller_subscription" : isTimed ? token_type : isPack ? "pack" : token_type === "basic" ? "basic" : "pro";

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get dynamic price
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

    const clientId = Deno.env.get("VERSELL_PAY_CLIENT_ID")!;
    const clientSecret = Deno.env.get("VERSELL_PAY_CLIENT_SECRET")!;
    const requestNumber = crypto.randomUUID();
    const callbackUrl = `${Deno.env.get("SUPABASE_URL")!}/functions/v1/versell-webhook`;

    const versellBody = {
      requestNumber,
      amount: priceNum,
      callbackUrl,
      client: userEmail,
    };

    console.log("VersellPay request:", JSON.stringify(versellBody));

    const versellResponse = await fetch("https://api.versellpay.com/api/v1/gateway/request-qrcode", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "vspi": clientId,
        "vsps": clientSecret,
      },
      body: JSON.stringify(versellBody),
    });

    const versellData = await versellResponse.json();
    console.log("VersellPay response:", JSON.stringify(versellData));

    if (!versellResponse.ok || !versellData.idTransaction) {
      console.error("VersellPay error:", JSON.stringify(versellData));
      return new Response(JSON.stringify({ error: "VersellPay payment creation failed", details: versellData }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Save payment record
    const { error: insertError } = await supabase.from("payments").insert({
      user_id: userId,
      order_id: versellData.idTransaction,
      status: "pending",
      payment_method: "pix",
      amount: priceNum,
      token_type: resolvedTokenType === "pack" ? `pack_${Number(credit_amount) || 50}` : resolvedTokenType,
      payment_gateway: "versellpay",
    });

    if (insertError) {
      console.error("Insert error:", insertError);
    }

    const result = {
      order_id: versellData.idTransaction,
      status: "pending",
      qr_code: versellData.paymentCode || "",
      qr_code_base64: versellData.paymentCodeBase64 || "",
      gateway: "versellpay",
    };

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
