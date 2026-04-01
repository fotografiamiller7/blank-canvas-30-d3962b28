import { useEffect, useState, lazy, Suspense, useMemo } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useExtensionDownload } from "@/hooks/useExtensionDownload";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import SEOHead from "@/components/SEOHead";
import { trackViewContent } from "@/lib/metaTracking";
import { Skeleton } from "@/components/ui/skeleton";

import LandingNav from "@/components/landing/LandingNav";
import LandingHero from "@/components/landing/LandingHero";
// import LandingDownload from "@/components/landing/LandingDownload";
import DashboardDownloadSection from "@/components/dashboard/DashboardDownloadSection";
import LandingGuarantee from "@/components/landing/LandingGuarantee";
import LandingFooter from "@/components/landing/LandingFooter";

const VideoShowcase = lazy(() => import("@/components/VideoShowcase"));
const LandingPricingSection = lazy(() => import("@/components/LandingPricingSection"));
const LandingPurchaseModal = lazy(() => import("@/components/LandingPurchaseModal"));
const DashboardFAQ = lazy(() => import("@/components/DashboardFAQ"));

const SectionSkeleton = ({ className = "h-64" }: { className?: string }) => (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
    <Skeleton className={`w-full rounded-xl ${className}`} />
  </div>
);

const Index = () => {
  const { user, loading } = useAuth();
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  // useExtensionDownload is now used internally by DashboardDownloadSection
  const [purchaseModal, setPurchaseModal] = useState<{
    open: boolean;
    tokenType: "pack";
    price: number;
    creditAmount?: number;
    freeMode?: boolean;
  }>({ open: false, tokenType: "pack", price: 39.90 });
  
  const handleTestFree = () => {
    const WHATSAPP_NUMBER = "5511993662905";
    const WHATSAPP_MESSAGE = "Olá tudo bem? preciso do código para resgatar meu token de teste.";
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
    window.open(whatsappUrl, "_blank");
  };

  const videoRef = useScrollReveal();
  const downloadRef = useScrollReveal();
  const pricingRef = useScrollReveal();
  const guaranteeRef = useScrollReveal();
  const faqRef = useScrollReveal();

  useEffect(() => {
    trackViewContent({ content_name: "Landing Page" });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground animate-pulse text-sm">Carregando...</div>
      </div>
    );
  }

  // No longer redirecting authenticated users to dashboard
  // if (user) return <Navigate to="/dashboard" replace />;

  return (
    <>
      <SEOHead />
      <div className="min-h-screen bg-background">
        <LandingNav />
        <LandingHero onTestFree={handleTestFree} />

        {isDesktop && (
          <div ref={videoRef}>
            <Suspense fallback={<SectionSkeleton className="h-80" />}>
              <VideoShowcase />
            </Suspense>
          </div>
        )}

        <div ref={downloadRef} className="py-16 sm:py-20 max-w-6xl mx-auto px-4 sm:px-6">
          <DashboardDownloadSection />
        </div>

        <div ref={pricingRef} id="pricing">
          <Suspense fallback={<SectionSkeleton className="h-96" />}>
            <LandingPricingSection
              onSelectPlan={(plan) =>
                setPurchaseModal({ open: true, tokenType: "pack", price: plan.price, creditAmount: plan.creditAmount })
              }
              onSelectFree={handleTestFree}
            />
          </Suspense>
        </div>

        <LandingGuarantee ref={guaranteeRef} />

        <Suspense fallback={null}>
          <LandingPurchaseModal
            open={purchaseModal.open}
            onClose={() => setPurchaseModal((prev) => ({ ...prev, open: false }))}
            tokenType={purchaseModal.tokenType}
            price={purchaseModal.price}
            creditAmount={purchaseModal.creditAmount}
            freeMode={purchaseModal.freeMode}
          />
        </Suspense>

        {/* WhatsApp Community CTA */}
        <section className="py-16 sm:py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <a
              href="https://chat.whatsapp.com/EL2QrCvwXHTKdtUzFCwMHM"
              target="_blank"
              rel="noopener noreferrer"
              className="group block rounded-2xl border border-whatsapp/30 bg-whatsapp/5 p-8 sm:p-10 text-center transition-all hover:shadow-lg hover:border-whatsapp/50 hover:-translate-y-1"
            >
              <div className="w-14 h-14 rounded-full bg-whatsapp/10 flex items-center justify-center mx-auto mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-7 h-7 text-whatsapp">
                  <path d="M17 6.1H3" /><path d="M21 12.1H3" /><path d="M15.1 18H3" />
                </svg>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold font-heading text-foreground mb-3">
                Entre na nossa comunidade 🚀
              </h2>
              <p className="text-muted-foreground max-w-lg mx-auto mb-5 text-sm sm:text-base leading-relaxed">
                Participe do nosso grupo no WhatsApp! Tire dúvidas, receba novidades em primeira mão e conecte-se com outros usuários do Nexus Pro.
              </p>
              <span className="inline-flex items-center gap-2 bg-whatsapp text-white px-6 py-3 rounded-xl font-semibold text-sm sm:text-base transition-colors group-hover:bg-whatsapp-hover">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                Entrar no Grupo
              </span>
            </a>
          </div>
        </section>

        <div ref={faqRef}>
          <section className="py-16 sm:py-20">
            <div className="max-w-4xl mx-auto px-4 sm:px-6">
              <Suspense fallback={<SectionSkeleton className="h-48" />}>
                <DashboardFAQ />
              </Suspense>
            </div>
          </section>
        </div>

        <LandingFooter />

      </div>
    </>
  );
};

export default Index;
