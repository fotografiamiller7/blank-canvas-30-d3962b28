import { Suspense, lazy, memo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const ExtensionPreview = lazy(() => import("@/components/ExtensionPreview"));

const scrollToId = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
};

const MobileVideo = () => (
  <div className="w-full rounded-xl overflow-hidden border border-border bg-card shadow-sm">
    <div className="overflow-hidden" style={{ aspectRatio: '21/9' }}>
      <iframe
        className="w-full h-full block"
        src="https://reidoliso5.publit.io/file/TUTORIAL-4K.html?player=default"
        title="Como instalar a extensão"
        allow="autoplay; fullscreen"
        allowFullScreen
        frameBorder="0"
      />
    </div>
  </div>
);

interface LandingHeroProps {
  onTestFree?: () => void;
}

const LandingHero = memo(({ onTestFree }: LandingHeroProps) => {
  const isDesktop = useIsDesktop();

  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-16 relative">
        <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
          <div className="flex-1 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              🔥 +2.000 pessoas já economizaram
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold font-heading leading-tight text-foreground mb-5">
              Use o Lovable <span className="text-primary">sem gastar seus créditos</span>
            </h1>

            {/* Mobile: video between title and subtitle */}
            {!isDesktop && (
              <div className="mb-5">
                <MobileVideo />
              </div>
            )}

            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed mb-4 max-w-lg mx-auto lg:mx-0">
              Sabe quando seus créditos do Lovable acabam e o projeto para no meio? Com o Nexus Pro, isso não acontece mais.
            </p>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed mb-8 max-w-lg mx-auto lg:mx-0">
              A extensão usa <strong className="text-foreground">créditos próprios (Nexus)</strong> para enviar comandos — <strong className="text-foreground">seus créditos do Lovable ficam intactos</strong>. 
              Instale no navegador e comece a economizar agora.
            </p>
            <div className="hidden lg:flex flex-row gap-3 justify-start">
              <Button size="lg" className="text-base px-8" onClick={() => scrollToId("download-section")} aria-label="Ir para seção de download">
                Baixar Extensão! <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
              <Button variant="outline" size="lg" className="text-base px-8" onClick={onTestFree} aria-label="Testar grátis">TESTE GRÁTIS</Button>
            </div>

            {/* Mobile: buttons */}
            <div className="flex lg:hidden flex-col sm:flex-row gap-3 w-full justify-center">
              <Button size="lg" className="w-full sm:w-auto text-base px-8" onClick={() => scrollToId("download-section")} aria-label="Ir para seção de download">
                Baixar Extensão! <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
              <Button variant="outline" size="lg" className="w-full sm:w-auto text-base px-8" onClick={onTestFree} aria-label="Testar grátis">TESTE GRÁTIS</Button>
              <a
                href="https://chat.whatsapp.com/EL2QrCvwXHTKdtUzFCwMHM"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md text-base font-medium px-8 h-11 bg-whatsapp text-white hover:bg-whatsapp-hover transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                Comunidade WhatsApp
              </a>
            </div>
          </div>

          {/* Desktop: extension preview */}
          {isDesktop && (
            <div className="flex-shrink-0 flex flex-col items-center">
              <Suspense fallback={<Skeleton className="w-[340px] h-[400px] rounded-xl" />}>
                <ExtensionPreview />
              </Suspense>
              <p className="text-xs text-muted-foreground/60 mt-3 italic">Essa é apenas uma previsualização da nossa extensão!</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
});
LandingHero.displayName = "LandingHero";

export default LandingHero;
