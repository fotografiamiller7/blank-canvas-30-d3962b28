import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-license-key",
};

// Rate limiting in memory per license key
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW = 60_000;

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT_MAX;
}

const promptTemplates = [
  { icon: "🔧", label: "Corrigir bugs", prompt: "Analise o código e identifique todos os bugs, erros e falhas. Corrija cada um deles explicando o problema e a solução aplicada." },
  { icon: "📝", label: "Refatorar", prompt: "Elabore um plano completo de refatoração e otimização do sistema em etapas." },
  { icon: "✨", label: "Melhorar UI", prompt: "Sugira e aplique melhorias na interface do usuário (UI) e experiência do usuário (UX), focando em modernidade e usabilidade." },
  { icon: "🔍", label: "Explicar código", prompt: "Explique detalhadamente como este código funciona, o que cada parte faz e qual a lógica por trás dele." },
  { icon: "⚡", label: "Otimizar", prompt: "Otimize este código para melhor performance, reduzindo o consumo de memória e tempo de execução." },
  { icon: "🛡️", label: "Segurança", prompt: "Verifique vulnerabilidades de segurança neste código e sugira correções para torná-lo mais robusto." },
  { icon: "🧪", label: "Criar Testes", prompt: "Escreva testes unitários abrangentes para este código usando as melhores práticas da linguagem." },
  { icon: "📖", label: "Documentar", prompt: "Adicione comentários JSDoc e documentação clara para todas as funções e componentes deste arquivo." },
  { icon: "📱", label: "Responsividade", prompt: "Ajuste este componente ou página para ser totalmente responsivo em dispositivos móveis, tablets e desktops." }
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const licenseKey = req.headers.get("x-license-key")?.trim();
    if (!licenseKey) {
      return new Response(
        JSON.stringify({ success: false, error: "missing_license" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (isRateLimited(licenseKey)) {
      return new Response(
        JSON.stringify({ success: false, error: "rate_limited" }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { session_id, include_templates } = await req.json().catch(() => ({}));

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const anonClient = createClient(supabaseUrl, supabaseAnonKey);

    const { data: licenseData, error: licenseError } = await anonClient.rpc(
      "validar_licenca",
      { chave_token: licenseKey, session_id: session_id || null }
    );

    if (licenseError) {
      console.error("RPC validation error:", licenseError);
      return new Response(
        JSON.stringify({ success: false, error: "validation_error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const response: any = {
      ...licenseData
    };

    if (include_templates) {
      response.templates = promptTemplates;
    }

    return new Response(
      JSON.stringify(response),
      {
        status: licenseData.valida ? 200 : 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  } catch (err) {
    console.error("validate-license error:", err);
    return new Response(
      JSON.stringify({ success: false, error: "internal_error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});