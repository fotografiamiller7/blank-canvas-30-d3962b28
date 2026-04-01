import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const VALID_DDDS = new Set([
  11,12,13,14,15,16,17,18,19,21,22,24,27,28,
  31,32,33,34,35,37,38,41,42,43,44,45,46,47,48,49,
  51,53,54,55,61,62,63,64,65,66,67,68,69,
  71,73,74,75,77,79,81,82,83,84,85,86,87,88,89,
  91,92,93,94,95,96,97,98,99,
]);

async function sendViaEmail(email: string, otp: string): Promise<boolean> {
  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) { console.error("RESEND_API_KEY not configured"); return false; }
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;"><div style="max-width:480px;margin:40px auto;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.08);"><div style="background:#18181b;padding:32px 24px;text-align:center;"><h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;">Nexus Pro</h1></div><div style="padding:32px 24px;text-align:center;"><p style="margin:0 0 8px;color:#71717a;font-size:14px;">Seu código de verificação é:</p><div style="margin:24px 0;padding:16px;background:#f4f4f5;border-radius:8px;letter-spacing:8px;font-size:32px;font-weight:700;color:#18181b;">${otp}</div><p style="margin:0;color:#a1a1aa;font-size:13px;">Este código expira em <strong>5 minutos</strong>.</p><p style="margin:16px 0 0;color:#a1a1aa;font-size:13px;">Se você não solicitou este código, ignore este e-mail.</p></div><div style="padding:16px 24px;background:#fafafa;text-align:center;border-top:1px solid #e4e4e7;"><p style="margin:0;color:#a1a1aa;font-size:11px;">© Nexus Pro — Não responda este e-mail.</p></div></div></body></html>`;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${resendApiKey}` },
      body: JSON.stringify({ from: "Nexus Pro <noreply@eazylistas.com>", to: [email], subject: "Seu código de verificação Nexus Pro", html }),
    });
    if (!response.ok) { const errText = await response.text(); console.error("Resend email failed:", response.status, errText); return false; }
    await response.json();
    return true;
  } catch (err) { console.error("Resend email error:", err); return false; }
}

function validatePhone(phone: string): { valid: boolean; error?: string } {
  if (!phone || phone.length < 8) return { valid: false, error: "Número de telefone inválido" };
  const digitsOnly = phone.replace(/\D/g, "");
  if (/^(\d)\1+$/.test(digitsOnly)) return { valid: false, error: "Número de telefone inválido" };
  if (phone.startsWith("55")) {
    const brMatch = phone.match(/^55(\d{2})(\d{8,9})$/);
    if (!brMatch) return { valid: false, error: "Número brasileiro inválido. Use: 5511999999999" };
    const ddd = parseInt(brMatch[1], 10);
    if (!VALID_DDDS.has(ddd)) return { valid: false, error: `DDD ${brMatch[1]} inválido` };
    if (brMatch[2].length === 9 && brMatch[2][0] !== "9") return { valid: false, error: "Celular com 9 dígitos deve começar com 9" };
    if (/^(\d)\1+$/.test(brMatch[2])) return { valid: false, error: "Número de telefone inválido" };
    return { valid: true };
  }
  if (digitsOnly.length < 8 || digitsOnly.length > 16) return { valid: false, error: "Número de telefone inválido" };
  return { valid: true };
}

function validateCPF(cpf: string): boolean {
  const digits = cpf.replace(/\D/g, "");
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(digits[i]) * (10 - i);
  let rem = (sum * 10) % 11;
  if (rem === 10) rem = 0;
  if (rem !== parseInt(digits[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(digits[i]) * (11 - i);
  rem = (sum * 10) % 11;
  if (rem === 10) rem = 0;
  if (rem !== parseInt(digits[10])) return false;
  return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phone, email, cpf, target } = await req.json();
    const isEmailTarget = target === "email";

    if (!email || !email.includes("@")) {
      return new Response(JSON.stringify({ error: "E-mail inválido" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (!isEmailTarget) {
      const phoneValidation = validatePhone(phone);
      if (!phoneValidation.valid) {
        return new Response(JSON.stringify({ error: phoneValidation.error }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    if (!isEmailTarget && cpf) {
      if (!validateCPF(cpf)) {
        return new Response(JSON.stringify({ error: "CPF inválido" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (!isEmailTarget) {
      const { data: emailExists } = await supabase.rpc("check_email_exists", { p_email: email });
      if (emailExists) {
        return new Response(JSON.stringify({ error: "Este e-mail já está cadastrado" }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      const { data: existingProfile } = await supabase.from("profiles").select("id").eq("phone", phone).maybeSingle();
      if (existingProfile) {
        return new Response(JSON.stringify({ error: "Este número já está cadastrado" }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }

      if (cpf) {
        const { data: existingCpf } = await supabase.from("profiles").select("id").eq("cpf", cpf).maybeSingle();
        if (existingCpf) {
          return new Response(JSON.stringify({ error: "Este CPF já está cadastrado" }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
      }
    }

    // Generate 6-digit OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const encoder = new TextEncoder();
    const data = encoder.encode(otp);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const otpHash = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    const storePhone = isEmailTarget ? `EMAIL_VERIFY_${email}` : phone;

    const { error: insertError } = await supabase.from("phone_verifications").insert({
      phone: storePhone,
      email,
      otp_hash: otpHash,
      expires_at: expiresAt,
    });
    if (insertError) {
      console.error("Insert error:", insertError);
      return new Response(JSON.stringify({ error: "Erro ao salvar verificação" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Always send OTP via email
    const emailOk = await sendViaEmail(email, otp);
    if (emailOk) {
      return new Response(JSON.stringify({ success: true, channel: "email", target: isEmailTarget ? "email" : "phone" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Não foi possível enviar o código. Tente novamente mais tarde." }), { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    console.error("send-otp error:", err);
    return new Response(JSON.stringify({ error: "Erro interno" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
