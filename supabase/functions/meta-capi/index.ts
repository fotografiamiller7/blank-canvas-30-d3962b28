import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// SHA256 hash helper
async function sha256(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(value.trim().toLowerCase());
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sendEvent(
  pixelId: string,
  accessToken: string,
  event: Record<string, any>,
  attempt = 1
): Promise<Response> {
  const url = `https://graph.facebook.com/v18.0/${pixelId}/events?access_token=${accessToken}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: [event] }),
  });

  if (!res.ok && attempt < 3 && res.status >= 500) {
    await res.text(); // consume body to prevent resource leak
    console.warn(`[Meta CAPI] Retry attempt ${attempt} for event ${event.event_name}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
    return sendEvent(pixelId, accessToken, event, attempt + 1);
  }

  return res;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const PIXEL_ID = Deno.env.get("META_PIXEL_ID");
    const ACCESS_TOKEN = Deno.env.get("META_CAPI_ACCESS_TOKEN");

    if (!PIXEL_ID || !ACCESS_TOKEN) {
      console.error("[Meta CAPI] Missing META_PIXEL_ID or META_CAPI_ACCESS_TOKEN");
      return new Response(JSON.stringify({ error: "Missing configuration" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const {
      event_name,
      event_id,
      event_source_url,
      email,
      phone,
      fbp,
      fbc,
      user_agent,
      ...customData
    } = body;

    if (!event_name || !event_id) {
      return new Response(JSON.stringify({ error: "event_name and event_id are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build user_data
    const userData: Record<string, any> = {};
    if (email) userData.em = [await sha256(email)];
    if (phone) userData.ph = [await sha256(phone.replace(/\D/g, ""))];
    if (fbp) userData.fbp = fbp;
    if (fbc) userData.fbc = fbc;
    if (user_agent) userData.client_user_agent = user_agent;

    // Get client IP from headers
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip");
    if (clientIp) userData.client_ip_address = clientIp;

    // Build event payload
    const event: Record<string, any> = {
      event_name,
      event_time: Math.floor(Date.now() / 1000),
      event_id,
      action_source: "website",
      user_data: userData,
    };

    if (event_source_url) event.event_source_url = event_source_url;

    // Add custom_data for commerce events
    const commerceEvents = ["Purchase", "AddToCart", "InitiateCheckout", "ViewContent"];
    if (commerceEvents.includes(event_name)) {
      const cd: Record<string, any> = {};
      if (customData.value !== undefined) cd.value = customData.value;
      if (customData.currency) cd.currency = customData.currency;
      if (customData.content_name) cd.content_name = customData.content_name;
      if (Object.keys(cd).length > 0) event.custom_data = cd;
    }

    console.log(`[Meta CAPI] Sending event: ${event_name} (id: ${event_id})`);

    const res = await sendEvent(PIXEL_ID, ACCESS_TOKEN, event);
    const resText = await res.text();

    let result: any;
    try {
      result = JSON.parse(resText);
    } catch {
      console.error(`[Meta CAPI] Non-JSON response (${res.status}):`, resText.substring(0, 200));
      return new Response(JSON.stringify({ success: false, error: `Meta API returned non-JSON: ${res.status}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!res.ok) {
      console.error(`[Meta CAPI] Error response:`, JSON.stringify(result));
      return new Response(JSON.stringify({ success: false, error: result }), {
        status: res.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`[Meta CAPI] Success: ${event_name}`, JSON.stringify(result));

    return new Response(JSON.stringify({ success: true, result }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[Meta CAPI] Unexpected error:", err);
    return new Response(JSON.stringify({ success: false, error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
