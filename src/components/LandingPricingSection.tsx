import React, { useEffect, useState } from "react";
import { Package, Loader2, Gift, Check, Info, Star, Shield, Clock, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";

interface PackOption {
  credits: number;
  price: number;
  key: string;
}

interface TimedOption {
  duration: string;
  price: number;
  key: string;
}

interface PlanSelection {
  tokenType: string;
  price: number;
  creditAmount?: number;
}

interface LandingPricingSectionProps {
  onSelectPlan: (plan: PlanSelection) => void;
  onSelectFree: () => void;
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

const LandingPricingSection = React.forwardRef<HTMLElement, LandingPricingSectionProps>(({ onSelectPlan, onSelectFree }, ref) => {
  const [packs, setPacks] = useState<PackOption[]>([]);
  const [timedOptions, setTimedOptions] = useState<TimedOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPrices = async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("key, value");

      if (data) {
        const packList: PackOption[] = data
          .filter((s) => /^pack_(\d+)_price$/.test(s.key))
          .map((s) => {
            const match = s.key.match(/^pack_(\d+)_price$/);
            return { credits: parseInt(match?.[1] || "0"), price: Number(s.value), key: s.key };
          })
          .sort((a, b) => a.credits - b.credits);

        const timedList: TimedOption[] = data
          .filter((s) => /^timed_(\d+[hd])_price$/.test(s.key))
          .map((s) => {
            const match = s.key.match(/^timed_(\d+[hd])_price$/);
            return { duration: match?.[1] || "", price: Number(s.value), key: s.key };
          })
          .filter((opt) => opt.duration !== '60d' && opt.duration !== '90d')
          .sort((a, b) => {
            const aVal = parseInt(a.duration);
            const bVal = parseInt(b.duration);
            const aUnit = a.duration.slice(-1);
            const bUnit = b.duration.slice(-1);
            if (aUnit === bUnit) return aVal - bVal;
            return aUnit === 'h' ? -1 : 1;
          });

        setPacks(packList);
        setTimedOptions(timedList);
      }
      setLoading(false);
    };
    fetchPrices();
  }, []);

  if (loading) {
    return (
      <section className="py-16 sm:py-20">
        <div className="flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} id="pricing-section" className="py-16 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground mb-3">
            Créditos da Extensão Nexus
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto mb-4">
            Escolha entre pacotes de créditos ou acesso ilimitado por tempo. Seus créditos do Lovable ficam intactos.
          </p>
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium">
            <Info className="w-4 h-4" />
            Créditos Nexus ≠ Créditos Lovable
          </div>
        </div>

        <Tabs defaultValue="credits" className="w-full">
          <div className="flex justify-center mb-10">
            <TabsList className="h-11 p-1 bg-muted/50 border border-border">
              <TabsTrigger value="credits" className="px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Pacotes de Créditos
              </TabsTrigger>
              <TabsTrigger value="timed" className="px-6 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Acesso Ilimitado (Tempo)
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="credits">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
              {/* Free / Test */}
              <div className="rounded-xl border border-dashed border-border bg-card p-6 flex flex-col">
                <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center mb-4">
                  <Gift className="w-5 h-5 text-green-500" />
                </div>
                <h3 className="font-bold text-foreground text-lg mb-1">Grátis</h3>
                <p className="text-sm text-muted-foreground mb-4">50 créditos para testar à vontade.</p>
                <div className="mb-6">
                  <span className="text-3xl font-bold text-green-500">R$0</span>
                  <span className="text-sm text-muted-foreground ml-1">/ teste</span>
                </div>
                <ul className="space-y-2 mb-6 text-sm flex-1">
                  {allFeatures.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-foreground">
                      <Check className="w-4 h-4 text-green-500" /> {f}
                    </li>
                  ))}
                  
                </ul>
                <Button
                  variant="outline"
                  className="w-full border-green-500/50 text-green-600 dark:text-green-400 hover:bg-green-500/10"
                  onClick={onSelectFree}
                >
                  TESTE GRÁTIS
                </Button>
              </div>

              {/* Pack cards */}
              {packs.map((pack) => {
                const meta = packNames[pack.credits] || { name: `${pack.credits} créditos` };
                const isHighlight = meta.highlight;
                return (
                  <div
                    key={pack.key}
                    className={`rounded-xl p-6 flex flex-col relative ${
                      isHighlight
                        ? "border-2 border-primary bg-card"
                        : "border border-border bg-card"
                    }`}
                  >
                    {isHighlight && (
                      <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs px-3 py-0.5 shadow-sm">
                        Mais vendido
                      </Badge>
                    )}
                    <div className={`w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 ${isHighlight ? "mt-2" : ""}`}>
                      {isHighlight ? (
                        <Star className="w-5 h-5 text-primary" />
                      ) : (
                        <Package className="w-5 h-5 text-primary" />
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
                    <ul className="space-y-2 mb-6 text-sm flex-1">
                      {allFeatures.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-foreground">
                          <Check className="w-4 h-4 text-green-500" /> {f}
                        </li>
                      ))}
                    </ul>
                    <Button
                      variant={isHighlight ? "default" : "outline"}
                      className="w-full"
                      onClick={() => onSelectPlan({ tokenType: "pack", price: pack.price, creditAmount: pack.credits })}
                    >
                      Comprar {meta.name}
                    </Button>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="timed">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
              {/* Timed packs */}
              {timedOptions.map((pack) => {
                const durationFormatted = pack.duration.replace('h', ' Horas').replace('d', ' Dias');
                return (
                  <div
                    key={pack.key}
                    className="rounded-xl border border-border bg-card p-6 flex flex-col relative transition-all duration-200 hover:shadow-lg"
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Clock className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-bold text-foreground text-lg mb-1">{durationFormatted} Ilimitado</h3>
                    <p className="text-sm text-muted-foreground mb-4">Uso 100% ilimitado por {durationFormatted}</p>
                    <div className="mb-1">
                      <span className="text-3xl font-bold text-foreground">
                        R${pack.price.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                    <p className="text-sm italic text-muted-foreground mb-6">Tempo corrido</p>
                    <ul className="space-y-2 mb-6 text-sm flex-1">
                      {allFeatures.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-foreground">
                          <Check className="w-4 h-4 text-green-500" /> {f}
                        </li>
                      ))}
                      <li className="flex items-center gap-2 text-primary font-medium italic">
                        <Sparkles className="w-4 h-4" /> Comandos infinitos!
                      </li>
                    </ul>
                    <Button
                      variant="outline"
                      className="w-full hover:bg-primary/5"
                      onClick={() => onSelectPlan({ tokenType: pack.key.replace('_price', ''), price: pack.price })}
                    >
                      Comprar {durationFormatted}
                    </Button>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* Explicação */}
        <div className="max-w-5xl mx-auto mt-10 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-4">
            <Shield className="w-5 h-5 text-emerald-500" />
            <h3 className="text-base sm:text-lg font-bold text-foreground">Sua conta está 100% protegida</h3>
          </div>
          <p className="text-muted-foreground text-sm sm:text-base leading-relaxed mb-2">
            A extensão Nexus <strong className="text-foreground">nunca solicita seu e-mail ou senha do Lovable</strong>. Seus dados de acesso ficam seguros — nós não temos acesso a eles. 
            Os comandos são enviados <strong className="text-foreground">exclusivamente pela extensão</strong>, de forma segura e criptografada.
          </p>
        </div>

      </div>
    </section>
  );
});
LandingPricingSection.displayName = "LandingPricingSection";

export default LandingPricingSection;
