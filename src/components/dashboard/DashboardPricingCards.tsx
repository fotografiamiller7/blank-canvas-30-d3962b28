import { memo } from "react";
import { Check, Clock, Package, Shield, Info, Sparkles, Star, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import type { PackOption, TimedOption } from "./types";
import { loadMercadoPagoSDK } from "./types";

interface Props {
  packOptions: PackOption[];
  timedOptions?: TimedOption[];
  trialDuration?: number;
  hasTestKey: boolean;
  generating: boolean;
  onGenerateTest: () => void;
  onOpenPackModal: (pack: { credits?: number; price: number; tokenType?: string }) => void;
  defaultCollapsed?: boolean;
}

const allFeatures = [
  "Chat",
  "Atalhos Rápidos",
  "Modo Pensar",
  "Captura de Texto",
  "Upload de Arquivos",
  "Digitação por Voz",
  "Reescrever Prompt",
];

const packNames: Record<number, { name: string; highlight?: boolean }> = {
  50: { name: "Starter" },
  150: { name: "Popular", highlight: true },
  400: { name: "Pro" },
  1000: { name: "Mega" },
  5000: { name: "Ultra" },
};

const DashboardPricingCards = memo(({
  packOptions, timedOptions = [], trialDuration = 20, hasTestKey, generating,
  onGenerateTest, onOpenPackModal, defaultCollapsed,
}: Props) => (
  <section aria-labelledby="pricing-heading" className="animate-fade-in">
    <Collapsible defaultOpen={true}>
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        <CollapsibleTrigger className="group w-full px-4 sm:px-6 py-4 bg-secondary/40 flex items-center justify-between cursor-pointer hover:bg-secondary/60 transition-colors">
          <div className="text-left">
            <h2 id="pricing-heading" className="text-sm font-semibold text-foreground flex items-center gap-2">
              <span aria-hidden="true">🔑</span> Créditos da Extensão Nexus
            </h2>
            <p className="text-xs text-muted-foreground mt-1">Esses créditos são usados pela extensão — seus créditos do Lovable ficam intactos.</p>
            <div className="flex flex-wrap items-center gap-2 mt-2.5 group-data-[state=open]:hidden">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                <Sparkles className="w-3 h-3" /> Teste grátis disponível
              </span>
              <span className="text-xs text-muted-foreground">• 5 pacotes • A partir de R$29,90</span>
            </div>
          </div>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180 flex-shrink-0 ml-3" />
        </CollapsibleTrigger>
        <CollapsibleContent>
        <div className="p-4 sm:p-6 space-y-10">
          {/* Categoria 1: Teste Grátis */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-1">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Clock className="w-4 h-4 text-green-500" />
              </div>
              <h3 className="font-bold text-foreground">Teste Grátis</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              <div className="rounded-xl border border-dashed border-border bg-card p-5 sm:p-6 flex flex-col transition-all duration-200 hover:shadow-lg hover:border-border/80 group">
                <div className="w-11 h-11 rounded-xl bg-green-500/10 flex items-center justify-center mb-4 group-hover:bg-green-500/15 transition-colors">
                  <Clock className="w-5 h-5 text-green-500" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-foreground text-lg mb-1">Grátis</h3>
                <p className="text-sm text-muted-foreground mb-4">{trialDuration} minutos para testar à vontade.</p>
                <div className="mb-1">
                  <span className="text-3xl font-bold text-green-500">R$0</span>
                </div>
                <p className="text-xs text-muted-foreground mb-6">{trialDuration} min • comandos ilimitados • 1 por conta</p>
                <ul className="space-y-2.5 mb-6 text-sm flex-1" role="list">
                  {allFeatures.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-foreground">
                      <Check className="w-4 h-4 text-green-500 flex-shrink-0" aria-hidden="true" /> {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={onGenerateTest}
                  disabled={generating || hasTestKey}
                  className="w-full inline-flex items-center justify-center gap-2 border border-green-500/50 text-green-600 hover:bg-green-500/10 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2.5 rounded-xl transition-colors text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  aria-label={hasTestKey ? "Teste já resgatado" : "Gerar token de teste grátis"}
                >
                  <Clock className={`w-4 h-4 ${generating ? "animate-spin" : ""}`} aria-hidden="true" />
                  {hasTestKey ? "Teste já resgatado" : generating ? "Gerando..." : "TESTE GRÁTIS"}
                </button>
              </div>
            </div>
          </div>

          {/* Categoria 2: Pacotes de Créditos */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-1">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Package className="w-4 h-4 text-primary" />
              </div>
              <h3 className="font-bold text-foreground">Pacotes de Créditos</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {packOptions.map((pack) => {
                const meta = packNames[pack.credits] || { name: `${pack.credits} créditos` };
                const isHighlight = meta.highlight;
                return (
                  <div
                    key={pack.key}
                    className={`rounded-xl p-5 sm:p-6 flex flex-col transition-all duration-200 hover:shadow-xl group relative ${
                      isHighlight
                        ? "border-2 border-primary bg-card"
                        : "border border-border bg-card hover:border-border/80"
                    }`}
                  >
                    {isHighlight && (
                      <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs px-3.5 py-0.5 shadow-sm">
                        Mais vendido
                      </Badge>
                    )}
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 transition-colors ${
                      isHighlight ? "bg-primary/10 group-hover:bg-primary/20 mt-2" : "bg-primary/10 group-hover:bg-primary/20"
                    }`}>
                      {isHighlight ? (
                        <Star className="w-5 h-5 text-primary" aria-hidden="true" />
                      ) : (
                        <Package className="w-5 h-5 text-primary" aria-hidden="true" />
                      )}
                    </div>
                    <h3 className="font-bold text-foreground text-lg mb-1">{meta.name}</h3>
                    <p className="text-sm text-muted-foreground mb-4">{pack.credits} créditos • Todas as funções</p>
                    <div className="mb-1">
                      <span className="text-3xl font-bold text-foreground">
                        R${pack.price.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                    <p className="text-sm italic text-muted-foreground mb-6">Pagamento único</p>
                    <ul className="space-y-2.5 mb-6 text-sm flex-1" role="list">
                      {allFeatures.map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-foreground">
                          <Check className="w-4 h-4 text-green-500 flex-shrink-0" aria-hidden="true" /> {f}
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => {
                        loadMercadoPagoSDK();
                        onOpenPackModal({ credits: pack.credits, price: pack.price });
                      }}
                      disabled={generating}
                      className={`w-full inline-flex items-center justify-center gap-2 disabled:opacity-40 px-4 py-2.5 rounded-xl transition-all text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
                        isHighlight
                          ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm hover:shadow-md"
                          : "border border-border hover:bg-secondary text-foreground"
                      }`}
                      aria-label={`Comprar ${meta.name} com ${pack.credits} créditos`}
                    >
                      Comprar {meta.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Categoria 3: Acesso Ilimitado */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-1">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <h3 className="font-bold text-foreground">Acesso Ilimitado</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {timedOptions.map((pack) => {
                const durationFormatted = pack.duration.replace('h', ' Horas').replace('d', ' Dias');
                return (
                  <div
                    key={pack.key}
                    className="rounded-xl border border-border bg-card p-5 sm:p-6 flex flex-col transition-all duration-200 hover:shadow-xl group relative"
                  >
                    <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                      <Clock className="w-5 h-5 text-primary" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-foreground text-lg mb-1">{durationFormatted} Ilimitado</h3>
                    <p className="text-sm text-muted-foreground mb-4">Uso 100% ilimitado por {durationFormatted}</p>
                    <div className="mb-1">
                      <span className="text-3xl font-bold text-foreground">
                        R${pack.price.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                    <p className="text-sm italic text-muted-foreground mb-6">Tempo corrido</p>
                    <ul className="space-y-2.5 mb-6 text-sm flex-1" role="list">
                      {allFeatures.map((f) => (
                        <li key={f} className="flex items-center gap-2.5 text-foreground">
                          <Check className="w-4 h-4 text-green-500 flex-shrink-0" aria-hidden="true" /> {f}
                        </li>
                      ))}
                      <li className="flex items-center gap-2.5 text-primary font-medium italic">
                        <Sparkles className="w-4 h-4" /> Comandos infinitos!
                      </li>
                    </ul>
                    <button
                      onClick={() => {
                        loadMercadoPagoSDK();
                        onOpenPackModal({ price: pack.price, tokenType: pack.key.replace('_price', '') });
                      }}
                      disabled={generating}
                      className="w-full inline-flex items-center justify-center gap-2 border border-border hover:bg-secondary text-foreground disabled:opacity-40 px-4 py-2.5 rounded-xl transition-all text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                      aria-label={`Comprar acesso ilimitado por ${durationFormatted}`}
                    >
                      Comprar {durationFormatted}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-start gap-3 text-emerald-400 text-sm" role="note">
          <Shield className="h-5 w-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Garantia Incondicional de 15 Dias</strong><br />
            Sabemos que confiar em algo novo nem sempre é fácil. Por isso, oferecemos 15 dias de garantia total. Se a extensão não funcionar como esperado ou se você não sentir que economizou mais do que pagou, devolvemos cada centavo — sem burocracia, sem enrolação. A gente só quer que você ganhe com isso.
          </span>
        </div>

        </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  </section>
));

DashboardPricingCards.displayName = "DashboardPricingCards";
export default DashboardPricingCards;
