import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Gift, BadgeDollarSign, Share2, UserPlus, ShoppingCart, Star, Crown, Trophy, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";

const howItWorks = [
  { step: 1, icon: Share2, title: "Compartilhe seu link", desc: "Envie seu link exclusivo para amigos, grupos, redes sociais ou onde preferir.", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400", border: "border-blue-500/20" },
  { step: 2, icon: UserPlus, title: "Eles se cadastram", desc: "Cada pessoa que criar uma conta pelo seu link vira seu indicado.", color: "bg-green-500/10 text-green-600 dark:text-green-400", border: "border-green-500/20" },
  { step: 3, icon: ShoppingCart, title: "Eles compram", desc: "Quando seu indicado comprar um pacote, você recebe 25% de comissão.", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400", border: "border-amber-500/20" },
];

const perks = [
  "Sem limite de indicações",
  "Sem teto de ganhos",
  "Link exclusivo e rastreável",
  "Painel completo com métricas",
  "Packs de créditos grátis por marcos",
];

const LandingAffiliate = React.forwardRef<HTMLDivElement>((_, ref) => (
  <div ref={ref}>
    <section className="py-16 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Hero banner */}
        <div className="relative rounded-2xl bg-gradient-to-br from-primary via-primary/90 to-primary/70 p-8 sm:p-12 mb-12 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(255,255,255,0.12),transparent_60%)]" />
          <div className="relative z-10 text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm text-primary-foreground text-xs font-semibold px-4 py-1.5 rounded-full mb-5">
              <BadgeDollarSign className="w-4 h-4" /> Programa de Afiliados
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-heading text-primary-foreground mb-4 leading-tight">
              Indique amigos e ganhe<br className="hidden sm:block" /> dinheiro de verdade
            </h2>
            <p className="text-primary-foreground/80 text-base sm:text-lg max-w-2xl mx-auto mb-8">
              Compartilhe seu link exclusivo, ganhe 25% de comissão em cada venda e packs de créditos gratuitos ao atingir marcos de indicações.
            </p>
            <Link to="/auth">
              <Button size="lg" variant="secondary" className="text-base px-8 font-semibold shadow-lg" aria-label="Quero ser afiliado">
                Quero ser Afiliado <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>

        {/* How it works */}
        <div className="text-center mb-8">
          <h3 className="text-xl sm:text-2xl font-bold font-heading text-foreground">Como funciona?</h3>
          <p className="text-muted-foreground text-sm mt-2">3 passos simples para começar a ganhar</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-14">
          {howItWorks.map((item) => (
            <div key={item.step} className={`relative rounded-xl border ${item.border} bg-card p-6 text-center transition-all hover:shadow-lg hover:-translate-y-1`}>
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shadow-md">{item.step}</div>
              <div className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center mx-auto mb-4 mt-2`}>
                <item.icon className="w-6 h-6" />
              </div>
              <h4 className="font-semibold text-foreground mb-2">{item.title}</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Reward cards */}
        <div className="text-center mb-8">
          <h3 className="text-xl sm:text-2xl font-bold font-heading text-foreground">Quanto você ganha?</h3>
        </div>
        <div className="max-w-2xl mx-auto mb-8">
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-8 text-center transition-all hover:shadow-lg hover:border-primary/50">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Percent className="w-8 h-8 text-primary" />
            </div>
            <div className="text-5xl font-extrabold text-primary mb-2">25%</div>
            <div className="text-lg font-semibold text-foreground mb-3">de comissão em cada venda</div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-md mx-auto">
              Válido para <strong className="text-foreground">todos os pacotes de créditos</strong>. Quanto maior o pacote que seu indicado comprar, maior sua comissão!
            </p>
          </div>
        </div>

        {/* Milestone rewards */}
        <div className="text-center mb-8">
          <h3 className="text-xl sm:text-2xl font-bold font-heading text-foreground flex items-center justify-center gap-2">
            <Trophy className="w-6 h-6 text-primary" /> Recompensas por Indicações
          </h3>
          <p className="text-muted-foreground text-sm mt-2">Ganhe packs de créditos gratuitos ao convidar amigos de verdade</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl mx-auto mb-10">
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-6 text-center transition-all hover:shadow-lg hover:border-blue-500/50">
            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center mx-auto mb-4">
              <Star className="w-7 h-7 text-blue-500" />
            </div>
            <div className="text-3xl font-extrabold text-blue-500 mb-1">5 Convites</div>
             <div className="text-sm font-semibold text-foreground mb-2">Ganhe um Pack de 100 créditos</div>
             <p className="text-xs text-muted-foreground leading-relaxed">Ao atingir <strong className="text-foreground">5 convites reais</strong> (convidados ativos), você recebe um <strong className="text-blue-500">Pack de 100 créditos</strong> automaticamente.</p>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6 text-center transition-all hover:shadow-lg hover:border-amber-500/50">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
              <Crown className="w-7 h-7 text-amber-500" />
            </div>
            <div className="text-3xl font-extrabold text-amber-500 mb-1">10 Convites</div>
             <div className="text-sm font-semibold text-foreground mb-2">Ganhe um Pack de 250 créditos</div>
             <p className="text-xs text-muted-foreground leading-relaxed">Ao atingir <strong className="text-foreground">10 convites reais</strong>, você ganha um <strong className="text-amber-500">Pack de 250 créditos</strong> — o mais generoso!</p>
          </div>
        </div>

        <p className="text-center text-sm text-muted-foreground max-w-2xl mx-auto mb-10">
          💰 Seus ganhos ficam disponíveis no painel de afiliado e podem ser sacados via <strong className="text-foreground">PIX</strong> a partir de <strong className="text-foreground">R$20</strong> — sem burocracia e sem taxas.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mb-10">
          {perks.map((text) => (
            <div key={text} className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              <span className="text-sm font-medium text-foreground">{text}</span>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Link to="/auth">
            <Button size="lg" className="text-base px-10 font-semibold" aria-label="Começar como afiliado">
              Começar agora — é grátis <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          <p className="text-xs text-muted-foreground mt-3">Cadastre-se e acesse seu painel de afiliado instantaneamente</p>
        </div>
      </div>
    </section>
  </div>
));

LandingAffiliate.displayName = "LandingAffiliate";
export default LandingAffiliate;
