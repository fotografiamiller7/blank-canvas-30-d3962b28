import { useEffect, useState, lazy, Suspense, useRef } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { ArrowRight, Shield, Clock, Sparkles, Users, TrendingUp, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import SEOHead from "@/components/SEOHead";
import LandingGuarantee from "@/components/landing/LandingGuarantee";
import { trackViewContent, trackInitiateCheckout } from "@/lib/metaTracking";

const LandingPricingSection = lazy(() => import("@/components/LandingPricingSection"));
const LandingPurchaseModal = lazy(() => import("@/components/LandingPurchaseModal"));

const Campaign = () => {
  const [searchParams] = useSearchParams();
  const refCode = searchParams.get("ref");
  const navigate = useNavigate();
  const pricingRef = useRef<HTMLElement>(null);

  const [purchaseModal, setPurchaseModal] = useState<{
    open: boolean;
    tokenType: "pack";
    price: number;
    creditAmount?: number;
    freeMode?: boolean;
  }>({ open: false, tokenType: "pack", price: 39.90 });

  useEffect(() => {
    trackViewContent({ content_name: "Campaign Page", content_category: "ads" });
  }, []);

  const scrollToPlans = () => {
    pricingRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <SEOHead
        title="Nexus Pro — Créditos Ilimitados no Lovable"
        description="Pare de gastar com créditos. Use o Lovable sem limites com o Nexus Pro. Pagamento único, sem mensalidade."
      />
      <div className="min-h-screen bg-background">
        {/* Hero — high-impact, conversion-focused */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-[hsl(250,90%,40%)] text-primary-foreground">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-1/2 -right-1/4 w-[600px] h-[600px] rounded-full bg-white/5 blur-3xl" />
            <div className="absolute -bottom-1/3 -left-1/4 w-[500px] h-[500px] rounded-full bg-white/5 blur-3xl" />
          </div>

          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 sm:py-24 relative z-10">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 text-sm font-medium mb-6 border border-white/10">
                <Sparkles className="w-4 h-4" />
                +2.000 usuários já economizaram
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-heading leading-tight mb-6">
                Pare de <span className="text-yellow-300">queimar dinheiro</span> com créditos no Lovable
              </h1>

              <p className="text-lg sm:text-xl text-white/80 leading-relaxed mb-8 max-w-2xl mx-auto">
                Seus créditos acabam, seu projeto para no meio e você precisa pagar de novo. 
                Com o <strong className="text-white">Nexus Pro</strong>, isso nunca mais acontece.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center mb-8">
                <Button
                  size="lg"
                  className="bg-white text-primary hover:bg-white/90 text-base px-8 font-semibold shadow-lg"
                  onClick={scrollToPlans}
                >
                  Ver Planos <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
                <Link to={refCode ? `/auth?ref=${refCode}` : "/auth"}>
                  <Button
                    size="lg"
                    className="w-full sm:w-auto bg-white/15 backdrop-blur-sm border border-white/40 text-white hover:bg-white/25 text-base px-8 font-medium"
                  >
                    Teste Grátis por 1h
                  </Button>
                </Link>
              </div>

              {/* Social proof */}
              <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-white/70">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>+2.000 usuários</span>
                </div>
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4" />
                  <span>Pagamento único</span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  <span>Créditos ilimitados</span>
                </div>
              </div>
            </div>

            {/* Scroll indicator */}
            <div className="flex justify-center mt-12 animate-bounce">
              <button onClick={scrollToPlans} className="text-white/50 hover:text-white/80 transition-colors" aria-label="Ver planos">
                <ChevronDown className="w-6 h-6" />
              </button>
            </div>
          </div>
        </section>

        {/* Video tutorial */}
        <section className="py-12 sm:py-16 bg-card">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-6">
              Veja como funciona em 2 minutos
            </h2>
            <div className="rounded-xl overflow-hidden border border-border shadow-lg" style={{ aspectRatio: '21/9' }}>
              <iframe
                className="w-full h-full block"
                src="https://reidoliso5.publit.io/file/TUTORIAL-4K.html?player=default"
                title="Como instalar a extensão Nexus Pro"
                allow="autoplay; fullscreen"
                allowFullScreen
                frameBorder="0"
              />
            </div>
          </div>
        </section>

        {/* Pain points */}
        <section className="py-12 sm:py-16 bg-secondary/30">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center mb-8">
              Você já passou por isso?
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { emoji: "😤", text: "Créditos acabaram no meio do projeto" },
                { emoji: "💸", text: "Gastou R$100+ comprando créditos extras" },
                { emoji: "⏳", text: "Perdeu tempo esperando créditos renovarem" },
              ].map((pain) => (
                <div key={pain.text} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
                  <span className="text-2xl" aria-hidden="true">{pain.emoji}</span>
                  <p className="text-sm font-medium text-foreground">{pain.text}</p>
                </div>
              ))}
            </div>
            <p className="text-center text-primary font-semibold mt-6 text-sm sm:text-base">
              ✅ Com o Nexus Pro, esses problemas acabaram. De verdade.
            </p>
          </div>
        </section>

        <Suspense fallback={null}>
          <LandingPricingSection
            ref={pricingRef}
            onSelectPlan={(plan) => {
              trackInitiateCheckout({ value: plan.price, currency: "BRL" });
              setPurchaseModal({
                open: true,
                tokenType: "pack",
                price: plan.price,
                creditAmount: plan.creditAmount,
              });
            }}
            onSelectFree={() => navigate(refCode ? `/auth?ref=${refCode}` : "/auth")}
          />
        </Suspense>

        {/* FAQ mini */}
        <section className="py-12 sm:py-16 bg-secondary/30">
          <div className="max-w-3xl mx-auto px-4 sm:px-6">
            <h2 className="text-xl font-bold text-foreground text-center mb-8">Perguntas Frequentes</h2>
            <div className="space-y-4">
              {[
                { q: "O que é o Nexus Pro?", a: "Uma extensão para Chrome que permite usar o Lovable com créditos ilimitados. Você instala, ativa seu token e pronto." },
                { q: "Preciso pagar mensalidade?", a: "Não! O pagamento é único. Você compra uma vez e usa para sempre, sem renovação." },
                { q: "Como funciona o teste grátis?", a: "Você cria uma conta, gera um token de teste e recebe 50 créditos para testar todas as funcionalidades. Sem cartão de crédito." },
                { q: "É seguro?", a: "Sim. A extensão funciona localmente no seu navegador. Seus dados e projetos permanecem seguros." },
              ].map((item) => (
                <details key={item.q} className="rounded-xl border border-border bg-card group">
                  <summary className="px-5 py-4 cursor-pointer text-sm font-semibold text-foreground list-none flex items-center justify-between">
                    {item.q}
                    <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Guarantee */}
        <LandingGuarantee />

        {/* Final CTA */}
        <section className="py-16 sm:py-20">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">
              Pronto para parar de gastar com créditos?
            </h2>
            <p className="text-muted-foreground mb-8">
              Mais de 2.000 pessoas já fizeram a escolha inteligente. Sua vez.
            </p>
            <Button size="lg" className="text-base px-10 font-semibold" onClick={scrollToPlans}>
              Quero Créditos Ilimitados <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-border py-6">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} Nexus Pro. Todos os direitos reservados.
          </div>
        </footer>

        <Suspense fallback={null}>
          <LandingPurchaseModal
            open={purchaseModal.open}
            onClose={() => setPurchaseModal((prev) => ({ ...prev, open: false }))}
            tokenType={purchaseModal.tokenType}
            price={purchaseModal.price}
            freeMode={purchaseModal.freeMode}
          />
        </Suspense>
      </div>
    </>
  );
};

export default Campaign;
