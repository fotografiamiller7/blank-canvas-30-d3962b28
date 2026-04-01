import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const COMMISSION_PERCENT = 0.25;
const MILESTONE_5 = 5;
const MILESTONE_10 = 10;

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

    const { action, value } = await req.json();

    if (action === "get_pixel_config") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("meta_pixel_id")
        .eq("id", userId)
        .single();

      return new Response(JSON.stringify({ meta_pixel_id: profile?.meta_pixel_id || "" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "set_pixel_config") {
      const pixelId = (value?.meta_pixel_id || "").trim();

      if (pixelId && !/^\d{10,20}$/.test(pixelId)) {
        return new Response(JSON.stringify({ error: "Pixel ID inválido. Use apenas números (10-20 dígitos)." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error: updateErr } = await supabase
        .from("profiles")
        .update({ meta_pixel_id: pixelId || null })
        .eq("id", userId);

      if (updateErr) {
        return new Response(JSON.stringify({ error: updateErr.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "get_stats") {
      const { data: profile } = await supabase
        .from("profiles")
        .select("affiliate_code")
        .eq("id", userId)
        .single();

      if (!profile?.affiliate_code) {
        return new Response(JSON.stringify({ error: "No affiliate code" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Get referred profiles
      const { data: referredProfiles } = await supabase
        .from("profiles")
        .select("id, username, created_at, banned, reward_blocked")
        .eq("referred_by", profile.affiliate_code);

      const totalReferrals = referredProfiles?.length || 0;

      // Get pre-calculated balances from profile
      const { data: balanceProfile } = await supabase
        .from("profiles")
        .select("commission_balance, total_earned_commissions, total_withdrawn_commissions")
        .eq("id", userId)
        .single();

      const totalCommissions = Number(balanceProfile?.total_earned_commissions || 0);
      const totalWithdrawn = Number(balanceProfile?.total_withdrawn_commissions || 0);
      const availableBalance = Number(balanceProfile?.commission_balance || 0);
      
      // Still need totalPending for the UI if it expects it separately, 
      // but commission_balance already has it subtracted.
      // However, the original code calculated availableBalance = totalCommissions - totalWithdrawn - totalPending.
      // The migration subtracts ALL pending/paid withdrawals.
      const { data: pendingWithdrawals } = await supabase
        .from("withdrawal_requests")
        .select("amount")
        .eq("user_id", userId)
        .eq("status", "pending");
      
      const totalPending = (pendingWithdrawals || []).reduce((sum: number, w: any) => sum + Number(w.amount), 0);

      // Get approved payments from referred users
      const referredIds = (referredProfiles || []).map((p: any) => p.id);
      let referredPayments: any[] = [];
      if (referredIds.length > 0) {
        const { data: payments } = await supabase
          .from("payments")
          .select("user_id, token_type, status, amount")
          .in("user_id", referredIds)
          .eq("status", "approved");
        referredPayments = payments || [];
      }

      const referrals = (referredProfiles || []).map((p: any) => {
        const userPayments = referredPayments.filter((pay: any) => pay.user_id === p.id);
        const commission = userPayments.reduce((sum: number, pay: any) => {
          return sum + Math.round(Number(pay.amount) * COMMISSION_PERCENT * 100) / 100;
        }, 0);
        return {
          username: p.username || "",
          created_at: p.created_at || "",
          has_purchased: userPayments.length > 0,
          commission,
        };
      });

      // Calculate real referrals (not banned, not suspicious, used token)
      const validReferredIds = (referredProfiles || [])
        .filter((p: any) => !p.banned && !p.reward_blocked)
        .map((p: any) => p.id);

      let realReferralCount = 0;
      if (validReferredIds.length > 0) {
        const { data: usedKeys } = await supabase
          .from("keys")
          .select("user_id")
          .in("user_id", validReferredIds)
          .gt("use_count", 0);

        const usedUserIds = new Set((usedKeys || []).map((k: any) => k.user_id));
        realReferralCount = usedUserIds.size;
      }

      // Get existing milestones
      const { data: existingMilestones } = await supabase
        .from("affiliate_milestones")
        .select("milestone, key_id, rewarded_at")
        .eq("user_id", userId);

      const milestoneMap: Record<string, any> = {};
      for (const m of existingMilestones || []) {
        milestoneMap[m.milestone] = m;
      }

      // Auto-grant milestones if reached
      const newMilestones: string[] = [];

      if (realReferralCount >= MILESTONE_5 && !milestoneMap["5_referrals"]) {
        // Grant 100 credits pack
        const keyStr = generateTokenString("PAKC");
        const { data: newKey } = await supabase
          .from("keys")
          .insert({ user_id: userId, key: keyStr, type: "pack", credit_limit: 100, expires_at: null })
          .select("id")
          .single();

        if (newKey) {
          await supabase
            .from("affiliate_milestones")
            .insert({ user_id: userId, milestone: "5_referrals", key_id: newKey.id });
          milestoneMap["5_referrals"] = { milestone: "5_referrals", key_id: newKey.id, rewarded_at: new Date().toISOString() };
          newMilestones.push("5_referrals");
        }
      }

      if (realReferralCount >= MILESTONE_10 && !milestoneMap["10_referrals"]) {
        // Grant 250 credits pack
        const keyStr = generateTokenString("PAKC");
        const { data: newKey } = await supabase
          .from("keys")
          .insert({ user_id: userId, key: keyStr, type: "pack", credit_limit: 250, expires_at: null })
          .select("id")
          .single();

        if (newKey) {
          await supabase
            .from("affiliate_milestones")
            .insert({ user_id: userId, milestone: "10_referrals", key_id: newKey.id });
          milestoneMap["10_referrals"] = { milestone: "10_referrals", key_id: newKey.id, rewarded_at: new Date().toISOString() };
          newMilestones.push("10_referrals");
        }
      }

      return new Response(JSON.stringify({
        affiliate_code: profile.affiliate_code,
        referrals,
        total_referrals: totalReferrals,
        total_commissions: totalCommissions,
        total_withdrawn: totalWithdrawn,
        total_pending: totalPending,
        available_balance: availableBalance,
        real_referral_count: realReferralCount,
        milestones: {
          "5_referrals": milestoneMap["5_referrals"] ? { achieved: true, rewarded_at: milestoneMap["5_referrals"].rewarded_at } : { achieved: false },
          "10_referrals": milestoneMap["10_referrals"] ? { achieved: true, rewarded_at: milestoneMap["10_referrals"].rewarded_at } : { achieved: false },
        },
        new_milestones: newMilestones,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "request_withdrawal") {
      const pixKey = (value?.pix_key || "").trim();
      const amount = Number(value?.amount || 0);

      if (!pixKey) {
        return new Response(JSON.stringify({ error: "Chave PIX é obrigatória" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (amount < 20) {
        return new Response(JSON.stringify({ error: "Valor mínimo para saque é R$20" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Use pre-calculated balance from profiles
      const { data: balProfile } = await supabase
        .from("profiles")
        .select("commission_balance")
        .eq("id", userId)
        .single();

      const balance = Number(balProfile?.commission_balance || 0);

      if (amount > balance) {
        return new Response(JSON.stringify({ error: "Saldo insuficiente" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error: insertErr } = await supabase
        .from("withdrawal_requests")
        .insert({ user_id: userId, amount, pix_key: pixKey, status: "pending" });

      if (insertErr) {
        return new Response(JSON.stringify({ error: insertErr.message }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Affiliate error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// Simple token string generator (mirrors DB function)
function generateTokenString(prefix: string): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = prefix + "-";
  for (let seg = 0; seg < 3; seg++) {
    for (let i = 0; i < 4; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
    if (seg < 2) result += "-";
  }
  return result;
}
