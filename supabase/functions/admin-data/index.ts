import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

// ─── CORS & Helpers ────────────────────────────────────────
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const err = (message: string, status = 400) => json({ error: message }, status);

type Ctx = { supabase: SupabaseClient; userId: string; value: any };

// ─── Helper: build profile name/email maps ─────────────────
async function buildMaps(supabase: SupabaseClient) {
  const { data: profiles } = await supabase.from("profiles").select("id, username");
  const { data: { users: authUsers } } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const nameMap = new Map<string, string>();
  const emailMap = new Map<string, string>();
  profiles?.forEach((p: any) => nameMap.set(p.id, p.username || ""));
  authUsers?.forEach((u: any) => emailMap.set(u.id, u.email || ""));
  return { nameMap, emailMap };
}

// ─── Handlers ──────────────────────────────────────────────

async function handleListUsers({ supabase }: Ctx) {
  const { data: profiles } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
  const { data: { users: authUsers } } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const { data: keys } = await supabase.from("keys").select("user_id, type");

  const emailMap = new Map<string, string>();
  authUsers?.forEach((u: any) => emailMap.set(u.id, u.email || ""));

  const keyCountMap = new Map<string, { test: number; pro: number; pack: number; basic: number }>();
  keys?.forEach((k: any) => {
    const entry = keyCountMap.get(k.user_id) || { test: 0, pro: 0, pack: 0, basic: 0 };
    if (k.type in entry) entry[k.type as keyof typeof entry]++;
    keyCountMap.set(k.user_id, entry);
  });


  const allowedDomains = ["gmail.com", "hotmail.com", "icloud.com"];

  const users = profiles?.map((p: any) => {
    const email = emailMap.get(p.id) || "";
    const domain = email.split("@")[1]?.toLowerCase() || "";
    const reasons: string[] = [];
    if (p.reward_blocked) {
      reasons.push("Atividade suspeita detectada");
    }
    return {
      id: p.id, username: p.username, email,
      phone: p.phone || null,
      created_at: p.created_at,
      keys_test: keyCountMap.get(p.id)?.test || 0, keys_pro: keyCountMap.get(p.id)?.pro || 0,
      keys_pack: keyCountMap.get(p.id)?.pack || 0, keys_basic: keyCountMap.get(p.id)?.basic || 0,
      affiliate_code: p.affiliate_code || null,
      banned: p.banned || false,
      banned_reason: p.banned_reason || null,
      reward_blocked: p.reward_blocked || false,
      suspicion_reason: reasons.length > 0 ? reasons.join(" · ") : null,
      recovery_email_sent_at: p.recovery_email_sent_at || null,
      whatsapp_support_link_sent_at: p.whatsapp_support_link_sent_at || null,
      afiliados_update_email_sent_at: p.afiliados_update_email_sent_at || null,
      affiliate_email_sent_at: p.affiliate_email_sent_at || null,
      youtube_email_sent_at: p.youtube_email_sent_at || null,
      news_email_sent_at: p.news_email_sent_at || null,
      promo_email_sent_at: p.promo_email_sent_at || null,
      maintenance_email_sent_at: p.maintenance_email_sent_at || null,
      last_login_at: p.last_login_at || null,
      commission_balance: p.commission_balance || 0,
      total_earned_commissions: p.total_earned_commissions || 0,
      total_withdrawn_commissions: p.total_withdrawn_commissions || 0,
      is_admin: p.is_admin || false,
    };
  });
  return json({ users });
}

async function handleListKeys({ supabase }: Ctx) {
  const { data: keys } = await supabase.from("keys").select("*").order("created_at", { ascending: false });
  const { data: profiles } = await supabase.from("profiles").select("id, username, phone");
  const profileMap = new Map<string, { username: string; phone: string | null }>();
  profiles?.forEach((p: any) => profileMap.set(p.id, { username: p.username || "", phone: p.phone || null }));
  return json({ keys: keys?.map((k: any) => ({ ...k, username: profileMap.get(k.user_id)?.username || "", phone: profileMap.get(k.user_id)?.phone || null })) });
}

async function handleListPayments({ supabase }: Ctx) {
  const { data: payments } = await supabase.from("payments").select("*").order("created_at", { ascending: false });
  const { data: profiles } = await supabase.from("profiles").select("id, username");
  const nameMap = new Map<string, string>();
  profiles?.forEach((p: any) => nameMap.set(p.id, p.username || ""));
  return json({ payments: payments?.map((p: any) => ({ ...p, username: nameMap.get(p.user_id) || "" })) });
}

async function handleGetSettings({ supabase }: Ctx) {
  const { data: settings } = await supabase.from("app_settings").select("*");
  return json({ settings });
}

async function handleUpdatePrice({ supabase, value }: Ctx) {
  const priceKey = typeof value === "object" ? value.key : "pro_token_price";
  const priceValue = typeof value === "object" ? value.price : value;

  const staticKeys = ["pro_token_price", "basic_token_price", "active_payment_gateway", "pix_payment_gateway", "card_payment_gateway", "trial_duration_minutes", "affiliate_commission_percentage", "reseller_discount_percentage", "reseller_monthly_price"];
  const isPackKey = /^pack_\d+_price$/.test(priceKey);
  const isTimedKey = /^timed_\d+[hd]_price$/.test(priceKey);
  if (!staticKeys.includes(priceKey) && !isPackKey && !isTimedKey) return err("Invalid setting key");

  if (priceKey === "active_payment_gateway" || priceKey === "pix_payment_gateway") {
    if (!["mercadopago", "versellpay", "hybrid"].includes(String(priceValue))) return err("Invalid gateway value");
  } else if (priceKey === "card_payment_gateway") {
    if (!["mercadopago", "stripe", "none"].includes(String(priceValue))) return err("Card gateway only supports: mercadopago, stripe, none");
  } else if (!priceValue || isNaN(Number(priceValue))) {
    return err("Invalid price value");
  }

  const { error } = await supabase.from("app_settings").upsert(
    { key: priceKey, value: String(priceValue), updated_at: new Date().toISOString() },
    { onConflict: "key" }
  );
  return error ? err(error.message, 500) : json({ success: true });
}

async function handleCreatePack({ supabase, value }: Ctx) {
  const credits = Number(value?.credits);
  const price = Number(value?.price);
  if (!credits || credits <= 0 || !price || price <= 0) return err("Valid credits and price required");

  const packKey = `pack_${credits}_price`;
  const { data: existing } = await supabase.from("app_settings").select("id").eq("key", packKey).single();
  if (existing) return err("Pack with this credit amount already exists");

  const { error } = await supabase.from("app_settings").insert({ key: packKey, value: String(price) });
  return error ? err(error.message, 500) : json({ success: true });
}

async function handleDeletePack({ supabase, value }: Ctx) {
  const packKey = value?.key;
  if (!packKey || !/^pack_\d+_price$/.test(packKey)) return err("Valid pack key required");
  const { error } = await supabase.from("app_settings").delete().eq("key", packKey);
  return error ? err(error.message, 500) : json({ success: true });
}

async function handleToggleKeyStatus({ supabase, value }: Ctx) {
  const keyId = value?.key_id;
  if (!keyId) return err("key_id required");

  const { data: keyData, error: keyErr } = await supabase.from("keys").select("*").eq("id", keyId).single();
  if (keyErr || !keyData) return err("Key not found", 404);

  const isActive = !keyData.expires_at || new Date(keyData.expires_at) > new Date();
  let newExpiresAt: string | null;
  if (isActive) {
    newExpiresAt = new Date().toISOString();
  } else {
    newExpiresAt = keyData.type === "test" ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : null;
  }

  const { error } = await supabase.from("keys").update({ expires_at: newExpiresAt }).eq("id", keyId);
  return error ? err(error.message, 500) : json({ success: true });
}

async function handleCreateKey({ supabase, value }: Ctx) {
  const targetUserId = value?.user_id;
  const keyType = value?.type;
  if (!targetUserId || !keyType || !["pro", "test", "basic", "pack"].includes(keyType))
    return err("user_id and type (pro/test/basic/pack) required");

  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const seg = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  const prefix = keyType === "pro" ? "PRO" : keyType === "basic" ? "BASIC" : keyType === "pack" ? "PAKC" : "TESTE";
  const newKey = `${prefix}-${seg()}-${seg()}-${seg()}`;
  const expiresAt = keyType === "test" ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : null;

  const insertData: Record<string, any> = { key: newKey, type: keyType, user_id: targetUserId, expires_at: expiresAt };
  if (keyType === "pack") insertData.credit_limit = value?.credit_limit || 50;

  const { error: insErr } = await supabase.from("keys").insert(insertData);
  if (insErr) return err(insErr.message, 500);

  return json({ success: true, key: newKey });
}

async function handleMarkField({ supabase, value }: Ctx, field: string) {
  const keyId = value?.key_id;
  if (!keyId) return err("key_id required");
  const { error } = await supabase.from("keys").update({ [field]: new Date().toISOString() }).eq("id", keyId);
  return error ? err(error.message, 500) : json({ success: true });
}

async function handleDeleteKey({ supabase, value }: Ctx) {
  const keyId = value?.key_id;
  if (!keyId) return err("key_id required");
  const { error } = await supabase.from("keys").delete().eq("id", keyId);
  return error ? err(error.message, 500) : json({ success: true });
}

async function handleListAffiliates({ supabase }: Ctx) {
  const { data: profiles } = await supabase.from("profiles").select("id, username, affiliate_code, referred_by, created_at, afiliados_update_email_sent_at");
  const { data: { users: authUsers } } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  const emailMap = new Map<string, string>();
  authUsers?.forEach((u: any) => emailMap.set(u.id, u.email || ""));

  const referralMap = new Map<string, { username: string; email: string; created_at: string }[]>();
  profiles?.forEach((p: any) => {
    if (p.referred_by) {
      const list = referralMap.get(p.referred_by) || [];
      list.push({ username: p.username || "", email: emailMap.get(p.id) || "", created_at: p.created_at || "" });
      referralMap.set(p.referred_by, list);
    }
  });

  const affiliates = profiles?.filter((p: any) => p.affiliate_code).map((p: any) => {
    const referrals = referralMap.get(p.affiliate_code) || [];
    return { id: p.id, username: p.username || "", email: emailMap.get(p.id) || "", affiliate_code: p.affiliate_code, referrals_count: referrals.length, referrals, afiliados_update_email_sent_at: p.afiliados_update_email_sent_at || null };
  }).sort((a: any, b: any) => b.referrals_count - a.referrals_count);

  return json({ affiliates });
}

async function handleListWithdrawals({ supabase }: Ctx) {
  const { data: withdrawals } = await supabase.from("withdrawal_requests").select("*").order("created_at", { ascending: false });
  const { nameMap, emailMap } = await buildMaps(supabase);
  return json({ withdrawals: withdrawals?.map((w: any) => ({ ...w, username: nameMap.get(w.user_id) || "", email: emailMap.get(w.user_id) || "" })) });
}

async function handleUpdateWithdrawal({ supabase, value }: Ctx) {
  const { withdrawal_id, status, notes, rejection_reason } = value || {};
  if (!withdrawal_id || !["approved", "rejected", "paid"].includes(status)) return err("withdrawal_id and valid status required");
  const { error } = await supabase.from("withdrawal_requests").update({ 
    status, 
    reviewed_at: new Date().toISOString(), 
    notes: notes || null,
    rejection_reason: status === "rejected" ? (rejection_reason || null) : null
  }).eq("id", withdrawal_id);
  return error ? err(error.message, 500) : json({ success: true });
}

async function handleListTickets({ supabase }: Ctx) {
  const { data: tickets } = await supabase.from("support_tickets").select("*").order("updated_at", { ascending: false });
  const { nameMap, emailMap } = await buildMaps(supabase);
  return json({ tickets: tickets?.map((t: any) => ({ ...t, username: nameMap.get(t.user_id) || "", email: emailMap.get(t.user_id) || "" })) });
}

async function handleListTicketMessages({ supabase, value }: Ctx) {
  const ticketId = value?.ticket_id;
  if (!ticketId) return err("ticket_id required");
  const { data: messages } = await supabase.from("support_messages").select("*").eq("ticket_id", ticketId).order("created_at", { ascending: true });
  return json({ messages: messages || [] });
}

async function handleSendAdminMessage({ supabase, userId, value }: Ctx) {
  const { ticket_id, content, attachment_url, attachment_type, attachment_name } = value || {};
  if (!ticket_id || !content) return err("ticket_id and content required");

  const insertData: Record<string, any> = { ticket_id, sender_id: userId, content, is_admin: true };
  if (attachment_url) insertData.attachment_url = attachment_url;
  if (attachment_type) insertData.attachment_type = attachment_type;
  if (attachment_name) insertData.attachment_name = attachment_name;

  const { error } = await supabase.from("support_messages").insert(insertData);
  if (error) return err(error.message, 500);

  await supabase.from("support_tickets").update({ status: "waiting_customer", updated_at: new Date().toISOString() }).eq("id", ticket_id);
  return json({ success: true });
}

async function handleUpdateTicketStatus({ supabase, value }: Ctx) {
  const { ticket_id, status } = value || {};
  if (!ticket_id || !["open", "in_progress", "waiting_customer", "resolved", "closed"].includes(status)) return err("ticket_id and valid status required");
  const { error } = await supabase.from("support_tickets").update({ status, updated_at: new Date().toISOString() }).eq("id", ticket_id);
  return error ? err(error.message, 500) : json({ success: true });
}

async function handleUpdateTicketDetails({ supabase, value }: Ctx) {
  const ticketId = value?.ticket_id;
  if (!ticketId) return err("ticket_id required");

  const updateData: Record<string, any> = { updated_at: new Date().toISOString() };
  if (value?.status && ["open", "in_progress", "waiting_customer", "resolved", "closed"].includes(value.status)) updateData.status = value.status;
  if (value?.priority && ["low", "normal", "high", "urgent"].includes(value.priority)) updateData.priority = value.priority;
  if (value?.is_pinned !== undefined) updateData.is_pinned = !!value.is_pinned;
  if (value?.category !== undefined) {
    if (value.category === null || ["bug", "duvida", "pagamento", "extensao", "conta", "outro"].includes(value.category)) updateData.category = value.category;
  }

  const { error } = await supabase.from("support_tickets").update(updateData).eq("id", ticketId);
  return error ? err(error.message, 500) : json({ success: true });
}

// ─── Ban Handlers ──────────────────────────────────────────

async function handleBanSuspiciousUsers({ supabase }: Ctx) {
  // Step 1: Ban all suspicious users
  const { data: banResult, error: banErr } = await supabase.rpc("ban_suspicious_users");
  if (banErr) return err(banErr.message, 500);

  // Step 2: Purge fraudulent rewards
  const { data: purgeResult, error: purgeErr } = await supabase.rpc("purge_fraud_rewards");
  if (purgeErr) return err(purgeErr.message, 500);

  return json({
    success: true,
    banned_count: banResult?.banned_count || 0,
    purged_count: purgeResult?.purged_count || 0,
    affected_affiliates: purgeResult?.affected_affiliates || [],
  });
}

async function handleToggleUserBan({ supabase, value }: Ctx) {
  const userId = value?.user_id;
  const banned = value?.banned;
  const reason = value?.reason || null;
  if (!userId || typeof banned !== "boolean") return err("user_id and banned (boolean) required");

  const { error } = await supabase
    .from("profiles")
    .update({ banned, banned_reason: banned ? (reason || "Banido pelo administrador") : null })
    .eq("id", userId);

  return error ? err(error.message, 500) : json({ success: true });
}

async function handleTrackWhatsAppLink({ supabase, value }: Ctx) {
  const userId = value?.user_id;
  if (!userId) return err("user_id required");
  const { error } = await supabase.from("profiles").update({ whatsapp_support_link_sent_at: new Date().toISOString() }).eq("id", userId);
  return error ? err(error.message, 500) : json({ success: true });
}

// ─── Action Dispatcher ─────────────────────────────────────
const handlers: Record<string, (ctx: Ctx) => Promise<Response>> = {
  list_users: handleListUsers,
  list_keys: handleListKeys,
  list_payments: handleListPayments,
  get_settings: handleGetSettings,
  update_price: handleUpdatePrice,
  create_pack: handleCreatePack,
  delete_pack: handleDeletePack,
  toggle_key_status: handleToggleKeyStatus,
  create_key: handleCreateKey,
  mark_reminder_sent: (ctx) => handleMarkField(ctx, "reminder_sent_at"),
  mark_feedback_sent: (ctx) => handleMarkField(ctx, "feedback_sent_at"),
  delete_key: handleDeleteKey,
  list_affiliates: handleListAffiliates,
  list_withdrawals: handleListWithdrawals,
  update_withdrawal: handleUpdateWithdrawal,
  list_tickets: handleListTickets,
  list_ticket_messages: handleListTicketMessages,
  send_admin_message: handleSendAdminMessage,
  update_ticket_status: handleUpdateTicketStatus,
  update_ticket_details: handleUpdateTicketDetails,
  ban_suspicious_users: handleBanSuspiciousUsers,
  toggle_user_ban: handleToggleUserBan,
  track_whatsapp_link_sent: handleTrackWhatsAppLink,
};

// ─── Main Entry Point ──────────────────────────────────────
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return err("Unauthorized", 401);

    const anonClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await anonClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) return err("Unauthorized", 401);
    const userId = claimsData.claims.sub;

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").single();
    if (!roleData) return err("Forbidden", 403);

    const { action, value } = await req.json();
    const handler = handlers[action];
    if (!handler) return err("Unknown action");

    return await handler({ supabase, userId, value });
  } catch (e) {
    console.error("Admin error:", e);
    return err("Internal server error", 500);
  }
});
