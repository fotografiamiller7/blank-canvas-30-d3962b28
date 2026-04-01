import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@18.5.0";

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
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;
    const userEmail = userData.user.email || "";

    const { token_type, credit_amount, currency, is_reseller } = await req.json();
    const isTimed = typeof token_type === "string" && /^timed_\d+[hd]$/.test(token_type);
    const isPack = token_type === "pack" || (typeof token_type === "string" && token_type.startsWith("pack_"));
    const isResellerSubscription = token_type === "reseller_subscription";
    const resolvedTokenType = isResellerSubscription ? "reseller_subscription" : isTimed ? token_type : isPack ? "pack" : token_type === "basic" ? "basic" : "pro";
    const resolvedCurrency = (currency || "brl").toLowerCase();

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get dynamic price from app_settings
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

    // Convert to cents for Stripe
    const amountInCents = Math.round(priceNum * 100);

    // Build product name
    let productName = "Token PRO — Nexus Pro";
    if (isTimed) {
      const dur = token_type.replace("timed_", "").replace("h", " Horas").replace("d", " Dias");
      productName = `Token ${dur} Ilimitado — Nexus Pro`;
    } else if (resolvedTokenType === "basic") {
      productName = "Token Premium — Nexus Pro";
    } else if (resolvedTokenType === "pack") {
      productName = `Pacote ${Number(credit_amount) || 50} créditos — Nexus Pro`;
    }

    // Initialize Stripe
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil",
    });

    // Check for existing Stripe customer
    let customerId: string | undefined;
    if (userEmail) {
      const customers = await stripe.customers.list({ email: userEmail, limit: 1 });
      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      }
    }

    // Build metadata for webhook processing
    const metadata: Record<string, string> = {
      user_id: userId,
      token_type: resolvedTokenType === "pack" ? `pack_${Number(credit_amount) || 50}` : resolvedTokenType,
      amount_brl: String(priceNum),
    };

    const origin = req.headers.get("origin") || "https://nexxus-pro.online";

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      customer: customerId,
      customer_email: customerId ? undefined : userEmail || undefined,
      line_items: [
        {
          price_data: {
            currency: resolvedCurrency,
            unit_amount: amountInCents,
            product_data: { name: productName },
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      metadata,
      success_url: `${origin}/dashboard?stripe_success=true`,
      cancel_url: `${origin}/dashboard?stripe_canceled=true`,
    });

    // Save payment record
    const orderId = session.id;
    const { error: insertError } = await supabase.from("payments").insert({
      user_id: userId,
      order_id: orderId,
      status: "pending",
      payment_method: "credit_card",
      amount: priceNum,
      token_type: metadata.token_type,
      payment_gateway: "stripe",
    });

    if (insertError) {
      console.error("Insert payment error:", insertError);
    }

    return new Response(JSON.stringify({
      checkout_url: session.url,
      order_id: orderId,
      gateway: "stripe",
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Stripe create-payment error:", err);
    return new Response(JSON.stringify({ error: err.message || "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
