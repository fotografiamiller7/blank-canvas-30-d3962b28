import React from "react";
import { Link } from "react-router-dom";
import { Shield, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const LandingGuarantee = React.forwardRef<HTMLDivElement>((_, ref) => (
  <div ref={ref}>
    <section className="py-16 sm:py-20 bg-secondary/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl bg-gradient-to-br from-primary to-primary/80 p-8 sm:p-12 text-primary-foreground text-center">
          <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-6">
            <Shield className="w-7 h-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-heading mb-4">Risco zero. Se não gostar, devolvemos seu dinheiro.</h2>
          <p className="text-white/85 max-w-lg mx-auto mb-6 leading-relaxed text-sm sm:text-base">
            Sabemos que confiar em algo novo nem sempre é fácil. Por isso, oferecemos <strong>15 dias de garantia total</strong>. 
            Se a extensão não funcionar como esperado, devolvemos cada centavo — sem burocracia, sem enrolação.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            {["50 créditos grátis para testar", "Reembolso em até 24h", "Suporte das 10h às 22h"].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-white/80 shrink-0" />
                <span className="text-white/90 text-sm sm:text-base">{item}</span>
              </div>
            ))}
          </div>
          <Link to="/auth">
            <Button size="lg" className="bg-white text-primary hover:bg-white/90 text-base px-8" aria-label="Criar conta grátis">
              Criar Conta Grátis <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  </div>
));

LandingGuarantee.displayName = "LandingGuarantee";
export default LandingGuarantee;
