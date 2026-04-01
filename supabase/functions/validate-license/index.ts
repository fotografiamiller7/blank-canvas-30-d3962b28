import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-license-key",
};

const templates = [
  { icon: "🔧", label: "Corrigir bugs", prompt: "Analise o código e identifique todos os bugs, erros e falhas. Corrija cada um deles explicando o problema e a solução aplicada." },
  { icon: "📝", label: "Refatorar", prompt: "Elabore um plano completo de refatoração e otimização do sistema em etapas." },
  { icon: "✨", label: "Melhorar UI", prompt: "Sugira e aplique melhorias na interface do usuário (UI) e experiência do usuário (UX), focando em modernidade e usabilidade." },
  { icon: "🔍", label: "Explicar código", prompt: "Explique detalhadamente como este código funciona, o que cada parte faz e qual a lógica por trás dele." },
  { icon: "⚡", label: "Otimizar", prompt: "Otimize este código para melhor performance, reduzindo o consumo de memória e tempo de execução." },
  { icon: "🛡️", label: "Segurança", prompt: "Verifique vulnerabilidades de segurança neste código e sugira correções para torná-lo mais robusto." },
  { icon: "🧪", label: "Criar Testes", prompt: "Escreva testes unitários abrangentes para este código usando as melhores práticas da linguagem." },
  { icon: "📖", label: "Documentar", prompt: "Adicione comentários JSDoc e documentação clara para todas as funções e componentes deste arquivo." },
  { icon: "📱", label: "Responsividade", prompt: "Ajuste este componente ou página para ser totalmente responsivo em dispositivos móveis, tablets e desktops." },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const licenseKey = req.headers.get("x-license-key") || "";
    
    let sessionId: string | null = null;
    try {
      const body = await req.json();
      sessionId = body?.session_id || null;
    } catch {
      // No body or invalid JSON
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data, error } = await supabase.rpc("validar_licenca", {
      chave_token: licenseKey,
      session_id: sessionId,
    });

    if (error) {
      console.error("RPC error:", error.message);
      return new Response(
        JSON.stringify({ valida: false, templates }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("RPC result:", JSON.stringify(data));

    // Build response - pass through ALL fields from validar_licenca including branding
    const response: Record<string, unknown> = { ...data, templates };

    const status = data?.valida ? 200 : 403;

    return new Response(JSON.stringify(response), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(
      JSON.stringify({ valida: false, templates }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
