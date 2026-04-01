import { memo } from "react";
import { Download, Monitor, Chrome, ArrowRight } from "lucide-react";
import { useExtensionDownload } from "@/hooks/useExtensionDownload";

const steps = [
  {
    title: "1. Download",
    desc: "Baixe o arquivo .zip da extensão Nexus Pro",
    icon: Download,
  },
  {
    title: "2. Extração",
    desc: "Extraia o conteúdo para uma pasta fácil de encontrar",
    icon: Monitor,
  },
  {
    title: "3. Instalação",
    desc: "Ative o Modo Desenvolvedor no Chrome e carregue a pasta",
    icon: Chrome,
  },
];

const DashboardDownloadSection = memo(() => {
  const { downloadLatest, downloading } = useExtensionDownload();

  return (
    <section id="download-section" aria-labelledby="download-heading" className="animate-fade-in">
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="p-6 sm:p-8 lg:p-12">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 mb-12">
              <div className="space-y-2">
                <h2 id="download-heading" className="text-2xl font-bold tracking-tight text-foreground">
                  Pronto para usar o Nexus Pro?
                </h2>
                <p className="text-muted-foreground text-lg max-w-lg">
                  Instale a extensão em menos de 1 minuto e comece a automatizar suas tarefas.
                </p>
              </div>

              <button
                onClick={downloadLatest}
                disabled={downloading}
                className="group relative inline-flex items-center justify-center gap-3 bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 rounded-xl transition-all text-base font-bold shadow-lg hover:shadow-xl active:scale-95 disabled:opacity-50 min-w-[220px]"
              >
                <Download className="w-5 h-5 group-hover:bounce" />
                {downloading ? "Baixando..." : "Baixar Extensão"}
                <div className="absolute -top-2 -right-2 bg-destructive text-[10px] text-destructive-foreground px-2 py-0.5 rounded-full font-bold uppercase tracking-wider animate-pulse">
                  Grátis
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
              {steps.map((step, i) => (
                <div
                  key={step.title}
                  className="flex flex-col p-6 rounded-2xl bg-secondary/10 border border-border/50 hover:border-primary/20 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <step.icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-bold text-foreground mb-2">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>

                  {i < steps.length - 1 && (
                    <div
                      className="hidden md:flex absolute top-1/2 -translate-y-1/2 right-[calc(33.33%*2-12px)] z-10 text-muted-foreground/30"
                      style={{ left: `calc(${33.33 * (i + 1)}% - 20px)` }}
                    >
                      <ArrowRight className="w-5 h-5" />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-8 pt-8 border-t border-border/50 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                Versão mais recente: v11.0
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                Compatível com Chrome, Edge e Brave
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                Requer Modo Desenvolvedor
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});

DashboardDownloadSection.displayName = "DashboardDownloadSection";
export default DashboardDownloadSection;
