import { useEffect, useState, useCallback, lazy, Suspense } from "react";
import SEOHead from "@/components/SEOHead";
import { Zap, Gift, Copy, Check, ArrowLeft, Share2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAffiliateStats } from "@/hooks/useAffiliateStats";
import AffiliateHeader from "@/components/affiliates/AffiliateHeader";
import AffiliateStatsCards from "@/components/affiliates/AffiliateStatsCards";
import AffiliateMilestones from "@/components/affiliates/AffiliateMilestones";

const AffiliateReferralsTable = lazy(() => import("@/components/affiliates/AffiliateReferralsTable"));
const AffiliateWithdrawalSection = lazy(() => import("@/components/affiliates/AffiliateWithdrawalSection"));
const AffiliatePixelDialog = lazy(() => import("@/components/affiliates/AffiliatePixelDialog"));
const AffiliateEarningsChart = lazy(() => import("@/components/affiliates/AffiliateEarningsChart"));

const Affiliates = () => {
  const { session, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const stats = useAffiliateStats();
  const [linkCopied, setLinkCopied] = useState(false);
  const [showPixelDialog, setShowPixelDialog] = useState(false);
  const [pixelId, setPixelId] = useState("");

  const affiliateLink = `https://nexxus-pro.online/?ref=${stats.affiliateCode}`;

  useEffect(() => {
    if (authLoading) return;
    if (!session) {
      navigate("/auth");
      return;
    }
    stats.fetchStats();
  }, [session, authLoading]);

  const copyLink = useCallback(() => {
    navigator.clipboard.writeText(affiliateLink);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  }, [affiliateLink]);

  const shareLink = useCallback(async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Nexxus PRO — Convite",
          text: "Experimente o Nexxus PRO! Use meu link de afiliado:",
          url: affiliateLink,
        });
      } catch {
        // User cancelled share
      }
    } else {
      copyLink();
    }
  }, [affiliateLink, copyLink]);

  const handleOpenSettings = useCallback(async () => {
    setShowPixelDialog(true);
    try {
      const { data } = await supabase.functions.invoke("affiliate-data", {
        body: { action: "get_pixel_config" },
      });
      setPixelId(data?.meta_pixel_id || "");
    } catch {}
  }, []);

  if (stats.loading) {
    return (
      <>
        <SEOHead title="Afiliados — Nexxus PRO" noindex />
        <div className="min-h-screen bg-background">
          <header className="sticky top-0 z-20 border-b border-border bg-card">
            <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
              <Skeleton className="h-4 w-16" />
              <div className="w-px h-4 bg-border" />
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-primary" />
                <span className="text-lg font-bold tracking-tight text-foreground font-heading">Painel de Afiliado</span>
              </div>
            </div>
          </header>
          <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
            <div className="bg-card border border-border rounded-lg p-6">
              <Skeleton className="h-4 w-32 mb-2" />
              <Skeleton className="h-4 w-64" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="bg-card border border-border rounded-lg p-4 space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-8 w-16" />
                </div>
              ))}
            </div>
          </main>
        </div>
      </>
    );
  }

  return (
    <>
      <SEOHead title="Afiliados — Nexxus PRO" noindex />
      <div className="min-h-screen bg-background">
        <AffiliateHeader onOpenSettings={handleOpenSettings} />

        <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
          {/* How it works */}
          <section className="bg-primary/5 border border-primary/20 rounded-lg p-5">
            <div className="flex items-start gap-3">
              <Gift className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground mb-1">Como funciona</p>
                <p className="text-sm text-muted-foreground">
                  <strong className="text-foreground">Comissão:</strong> Você ganha <span className="text-primary font-semibold">25% de comissão</span> em cada venda realizada através do seu link, válido para todos os pacotes de créditos.
                  <br />
                  <strong className="text-foreground">Recompensas:</strong> Com <span className="text-primary font-semibold">5 convites</span> você ganha um <strong>Pack de 100 créditos</strong>. Com <span className="text-primary font-semibold">10 convites</span>, um <strong>Pack de 250 créditos</strong>!
                </p>
              </div>
            </div>
          </section>

          {/* Link */}
          <section className="bg-card border border-border rounded-lg p-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground mb-1">Seu link de afiliado</p>
                <code className="text-xs font-mono text-muted-foreground break-all">
                  {affiliateLink}
                </code>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="outline" size="sm" onClick={copyLink} className="gap-2">
                  {linkCopied ? <><Check className="w-4 h-4 text-primary" /> Copiado!</> : <><Copy className="w-4 h-4" /> Copiar</>}
                </Button>
                <Button variant="default" size="sm" onClick={shareLink} className="gap-2">
                  <Share2 className="w-4 h-4" /> Compartilhar
                </Button>
              </div>
            </div>
          </section>

          <AffiliateStatsCards
            totalReferrals={stats.totalReferrals}
            totalCommissions={stats.totalCommissions}
            availableBalance={stats.availableBalance}
            totalPending={stats.totalPending}
          />

          {/* Milestone Progress */}
          <AffiliateMilestones
            realReferralCount={stats.realReferralCount}
            milestones={stats.milestones}
            newMilestones={stats.newMilestones}
          />

          {/* Earnings Chart */}
          <Suspense fallback={<Skeleton className="h-72 w-full" />}>
            <AffiliateEarningsChart data={stats.monthlyEarnings} />
          </Suspense>

          <Suspense fallback={<Skeleton className="h-24 w-full" />}>
            <AffiliateWithdrawalSection
              availableBalance={stats.availableBalance}
              onWithdrawalComplete={stats.fetchStats}
            />
          </Suspense>

          <Suspense fallback={<Skeleton className="h-48 w-full" />}>
            <AffiliateReferralsTable
              referrals={stats.referrals}
            />
          </Suspense>

          {/* Material de Suporte */}
          <section>
            <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm">
              <div className="px-4 py-3 border-b border-border bg-secondary/50">
                <h2 className="text-sm font-semibold text-foreground">📦 Material de Suporte</h2>
              </div>
              <div className="p-6 space-y-3">
                <p className="text-sm text-muted-foreground">
                  Baixe criativos prontos para usar nas suas campanhas de divulgação.
                </p>
                <Button asChild variant="outline" className="gap-2">
                  <a href="https://drive.google.com/drive/folders/1kYYqkfNr-pDR15pnREEKlgjpRWpdpd36?usp=drive_link" target="_blank" rel="noopener noreferrer">
                    <ArrowLeft className="w-4 h-4 rotate-[135deg]" />
                    Baixar Criativos
                  </a>
                </Button>
              </div>
            </div>
          </section>

          <footer className="text-center pb-8">
            <p className="text-sm text-muted-foreground">© 2026 Nexus Pro — Todos os direitos reservados</p>
          </footer>
        </main>
      </div>

      {showPixelDialog && (
        <Suspense fallback={null}>
          <AffiliatePixelDialog
            open={showPixelDialog}
            onOpenChange={setShowPixelDialog}
            initialPixelId={pixelId}
          />
        </Suspense>
      )}
    </>
  );
};

export default Affiliates;
