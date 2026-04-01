import { memo, useState } from "react";
import { Check, Copy, ArrowRight, Star, Crown, Trophy, Percent, CheckCircle2, Share2, UserPlus, ShoppingCart, ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useNavigate } from "react-router-dom";

interface Props {
  affiliateCode: string;
}

const howItWorks = [
  { icon: Share2, title: "Compartilhe", desc: "Envie seu link exclusivo para amigos e redes sociais." },
  { icon: UserPlus, title: "Eles se cadastram", desc: "Quem criar conta pelo seu link vira seu indicado." },
  { icon: ShoppingCart, title: "Eles compram", desc: "Quando comprarem, você recebe 25% de comissão." },
];

const perks = [
  "Sem limite de indicações",
  "Sem teto de ganhos",
  "Link exclusivo e rastreável",
];

const DashboardAffiliateSection = memo(({ affiliateCode }: Props) => {
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();
  const link = `https://nexxus-pro.online/?ref=${affiliateCode}`;

  const copyLink = () => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section aria-labelledby="affiliate-heading" className="animate-fade-in">
      <Collapsible defaultOpen={true}>
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <CollapsibleTrigger className="group w-full px-4 sm:px-6 py-4 bg-secondary/40 flex items-center justify-between cursor-pointer hover:bg-secondary/60 transition-colors">
            <div className="text-left">
              <h2 id="affiliate-heading" className="text-sm font-semibold text-foreground flex items-center gap-2">
                <span aria-hidden="true">🎁</span> Programa de Afiliados
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-2.5 group-data-[state=open]:hidden">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                  💰 25% de comissão
                </span>
                <span className="text-xs text-muted-foreground">• Indique amigos e ganhe dinheiro via PIX</span>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 flex-shrink-0 ml-3" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="p-4 sm:p-6 space-y-6">
          {/* Commission highlight */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-6 text-center hover:bg-primary/10 transition-colors">
            <Percent className="w-8 h-8 text-primary mx-auto mb-2" aria-hidden="true" />
            <div className="text-4xl font-extrabold text-primary">25%</div>
            <div className="text-base font-semibold text-foreground mt-1">de comissão em cada venda</div>
            <p className="text-sm text-muted-foreground mt-2">
              Válido para <strong className="text-foreground">todos os pacotes de créditos</strong>. Quanto maior o pacote, maior sua comissão!
            </p>
          </div>

          {/* How it works */}
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3 text-center">Como funciona?</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {howItWorks.map((step, i) => (
                <div key={step.title} className="text-center border border-border rounded-xl p-4 bg-secondary/20">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
                    <step.icon className="w-5 h-5 text-primary" aria-hidden="true" />
                  </div>
                  <div className="text-sm font-bold text-foreground mb-1">{step.title}</div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Milestones */}
          <div className="rounded-xl border border-border bg-secondary/30 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Trophy className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Recompensas por Indicações</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Ganhe packs de créditos gratuitos ao convidar amigos de verdade
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-center">
                <Star className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                <div className="text-lg font-extrabold text-blue-500">5 Convites</div>
                <div className="text-sm font-semibold text-foreground mt-1">Pack de 100 créditos</div>
                <p className="text-xs text-muted-foreground mt-1">Convidados ativos e não banidos</p>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-center">
                <Crown className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                <div className="text-lg font-extrabold text-amber-500">10 Convites</div>
                <div className="text-sm font-semibold text-foreground mt-1">Pack de 250 créditos</div>
                <p className="text-xs text-muted-foreground mt-1">O mais generoso!</p>
              </div>
            </div>
          </div>

          {/* Perks */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {perks.map((text) => (
              <div key={text} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="text-xs font-medium text-foreground">{text}</span>
              </div>
            ))}
          </div>

          <p className="text-xs text-center text-muted-foreground">
            💰 Saque seus ganhos via <strong className="text-foreground">PIX</strong> a partir de <strong className="text-foreground">R$20</strong> — sem burocracia e sem taxas
          </p>

          {/* Link & CTA */}
          <div className="flex flex-col items-center gap-3">
            <code className="text-xs sm:text-sm font-mono bg-secondary/50 border border-border rounded-lg px-4 py-2.5 text-foreground break-all text-center select-all w-full sm:w-auto">
              {link}
            </code>
            <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
              <button
                onClick={copyLink}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-border bg-secondary hover:bg-secondary/80 text-secondary-foreground px-5 py-2.5 rounded-xl transition-colors text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                aria-label="Copiar link de afiliado"
              >
                {copied ? <><Check className="w-4 h-4 text-primary" /> Copiado!</> : <><Copy className="w-4 h-4" /> Copiar Link</>}
              </button>
              <button
                onClick={() => navigate("/affiliates")}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-xl transition-all text-sm font-medium hover:shadow-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                aria-label="Ver painel de afiliado"
              >
                Ver Painel de Afiliado
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
          </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </section>
  );
});

DashboardAffiliateSection.displayName = "DashboardAffiliateSection";
export default DashboardAffiliateSection;
