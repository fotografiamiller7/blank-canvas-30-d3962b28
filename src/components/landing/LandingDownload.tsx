import React from "react";
import { Link } from "react-router-dom";
import { Chrome, Download, FolderOpen, Puzzle, Shield, Zap, Clock, CreditCard, CheckCircle2, ArrowRight, MonitorSmartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LandingDownloadProps {
  onDownload: () => void;
  downloading: boolean;
}

const steps = [
  {
    icon: Download,
    num: "1",
    title: "Baixe o arquivo",
    desc: "Clique no botão abaixo para baixar o arquivo .zip da extensão. É seguro e leve!",
    detail: "Arquivo .zip (~500KB)",
  },
  {
    icon: FolderOpen,
    num: "2",
    title: "Extraia a pasta",
    desc: "Clique com o botão direito no arquivo baixado e escolha \"Extrair tudo\".",
    detail: "Windows, Mac ou Linux",
  },
  {
    icon: Chrome,
    num: "3",
    title: "Instale no Chrome",
    desc: "Abra chrome://extensions, ative o \"Modo desenvolvedor\" e clique em \"Carregar sem compactação\".",
    detail: "Compatível com Chrome e Edge",
  },
];

const benefits = [
  { icon: CreditCard, text: "Seus créditos do Lovable ficam intactos" },
  { icon: Zap, text: "Mesma velocidade e qualidade do Lovable original" },
  { icon: Shield, text: "Extensão segura — sem acesso a dados pessoais" },
  { icon: Clock, text: "Instalação em menos de 2 minutos" },
];

const LandingDownload = React.forwardRef<HTMLDivElement, LandingDownloadProps>(({ onDownload, downloading }, ref) => (
  <div ref={ref}>
    <section id="download-section" className="py-16 sm:py-20 bg-secondary/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-4 py-1.5 rounded-full mb-5">
            <Puzzle className="w-4 h-4" /> Extensão para Chrome
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-heading text-foreground mb-4 leading-tight">
            Instale agora e pare de perder créditos
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-base sm:text-lg leading-relaxed">
            A extensão Nexus PRO intercepta seus comandos no Lovable e usa os créditos do seu pack — 
            seus créditos originais ficam <strong className="text-foreground">100% preservados</strong>.
          </p>
        </div>

        {/* Benefits row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto mb-12">
          {benefits.map((b) => (
            <div key={b.text} className="flex flex-col items-center text-center gap-2 rounded-xl border border-border bg-card p-4 transition-all hover:shadow-md hover:border-primary/30">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <b.icon className="w-5 h-5 text-primary" />
              </div>
              <span className="text-xs sm:text-sm font-medium text-foreground leading-snug">{b.text}</span>
            </div>
          ))}
        </div>

        {/* Steps card */}
        <div className="max-w-3xl mx-auto mb-10">
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border bg-secondary/50">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <MonitorSmartphone className="w-4 h-4 text-primary" />
                Como instalar — 3 passos simples
              </h3>
            </div>
            <div className="p-6 sm:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
                {steps.map((step, i) => (
                  <div key={step.title} className="relative text-center">
                    {/* Connector line on desktop */}
                    {i < steps.length - 1 && (
                      <div className="hidden sm:block absolute top-6 left-[calc(50%+28px)] w-[calc(100%-56px)] h-px bg-border" />
                    )}
                    <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-4 text-lg font-bold relative z-10 shadow-sm">
                      {step.num}
                    </div>
                    <h4 className="font-bold text-foreground text-base mb-2">{step.title}</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">{step.desc}</p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                      <CheckCircle2 className="w-3 h-3" />
                      {step.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CTA buttons */}
        <div className="text-center space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              size="lg"
              className="text-base px-10 font-semibold shadow-lg"
              onClick={onDownload}
              disabled={downloading}
              aria-label="Baixar extensão"
            >
              <Download className="w-5 h-5 mr-2" />
              {downloading ? "Baixando..." : "Baixar Extensão Grátis"}
            </Button>
            <Link to="/auth">
              <Button variant="outline" size="lg" className="w-full sm:w-auto text-base px-8 font-semibold" aria-label="Criar conta e testar grátis">
                Criar Conta e Testar
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">
            Funciona no <strong className="text-foreground">Google Chrome</strong> e <strong className="text-foreground">Microsoft Edge</strong> • Sem cadastro para baixar
          </p>
        </div>
      </div>
    </section>
  </div>
));

LandingDownload.displayName = "LandingDownload";
export default LandingDownload;
