import { useEffect, useState, useCallback, lazy, Suspense, useMemo } from "react";
import SEOHead from "@/components/SEOHead";
import { LifeBuoy, Store } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminRole } from "@/hooks/useAdminRole";
import { useResellerSubscription, isResellerActive } from "@/hooks/useResellerSubscription";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

import DashboardHeader from "@/components/dashboard/DashboardHeader";
import DashboardTokensList from "@/components/dashboard/DashboardTokensList";
import DashboardPricingCards from "@/components/dashboard/DashboardPricingCards";
import TestTokenVerificationModal from "@/components/dashboard/TestTokenVerificationModal";
import DashboardQuickStats from "@/components/dashboard/DashboardQuickStats";
import DashboardQuickLinks from "@/components/dashboard/DashboardQuickLinks";

import DashboardSkeleton from "@/components/dashboard/DashboardSkeleton";
import BannedScreen from "@/components/dashboard/BannedScreen";

import { useDashboardData } from "@/components/dashboard/useDashboardData";

const PaymentModal = lazy(() => import("@/components/PaymentModal"));
const TestKeySuccessModal = lazy(() => import("@/components/TestKeySuccessModal"));

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const { isAdmin } = useAdminRole();
  const { data: resellerSub } = useResellerSubscription(user?.id);
  const isReseller = isResellerActive(resellerSub);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useDashboardData(user?.id);

  const [generating, setGenerating] = useState(false);
  const [activePackModal, setActivePackModal] = useState<{ credits?: number; price: number; tokenType?: string } | null>(null);
  const [testKeyModal, setTestKeyModal] = useState<string | null>(null);
  const [resellerMonthlyPrice, setResellerMonthlyPrice] = useState(50);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);

  // Auto-reopen payment modal if there's a pending PIX payment
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("nexus_pix_payment");
      if (!raw) return;
      const persisted = JSON.parse(raw);
      if (Date.now() - persisted.createdAt > 30 * 60 * 1000) {
        sessionStorage.removeItem("nexus_pix_payment");
        return;
      }
      if (persisted.tokenType === "pack") {
        setActivePackModal({ credits: persisted.creditAmount || 50, price: persisted.price });
      }
    } catch {}
  }, []);

  const profile = data?.profile ?? null;
  const keys = data?.keys ?? [];
  const packOptions = data?.packOptions ?? [];

  const hasTestKey = useMemo(() => keys.some((k) => k.type === "test"), [keys]);

  useEffect(() => {
    supabase.from("app_settings").select("value").eq("key", "reseller_monthly_price").maybeSingle().then(({ data: s }) => {
      if (s?.value) setResellerMonthlyPrice(Number(s.value));
    });
  }, []);

  useEffect(() => {
    if (!user || !keys.length) return;
    const storageKey = `test_key_shown_${user.id}`;
    if (!localStorage.getItem(storageKey)) {
      const testKey = keys.find((k) => k.type === "test");
      if (testKey) {
        setTestKeyModal(testKey.key);
        localStorage.setItem(storageKey, "true");
      }
    }
  }, [user, keys]);

  const openVerificationModal = useCallback(() => {
    if (!user || hasTestKey) {
      toast({ title: "Limite atingido", description: "Você já gerou seu token de teste.", variant: "destructive" });
      return;
    }
    setVerificationModalOpen(true);
  }, [user, hasTestKey]);

  const handleVerificationSubmit = useCallback(async (code: string) => {
    setGenerating(true);
    const { data: tokenData, error } = await supabase.functions.invoke("generate-test-token", {
      body: { verification_code: code },
    });
    if (error || tokenData?.error) {
      toast({ title: "Erro", description: tokenData?.error || "Código inválido ou falha ao gerar token.", variant: "destructive" });
    } else if (tokenData) {
      setVerificationModalOpen(false);
      setTestKeyModal(tokenData.key);
      queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });

      // Send tutorial WhatsApp message after 15 seconds
      setTimeout(() => {
        supabase.functions.invoke("send-tutorial-whatsapp").catch(() => {});
      }, 15000);
    }
    setGenerating(false);
  }, [queryClient]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    navigate("/");
  }, [signOut, navigate]);

  const handlePaymentSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
    // If reseller subscription payment, activate it
    if (activePackModal?.tokenType === "reseller_subscription") {
      supabase.functions.invoke("activate-reseller").then(() => {
        queryClient.invalidateQueries({ queryKey: ["reseller-subscription"] });
        toast({ title: "Bem-vindo ao programa de revenda!", description: "Sua assinatura está ativa por 30 dias." });
      });
    }
    setActivePackModal(null);
  }, [queryClient, activePackModal]);

  if (isLoading) return <DashboardSkeleton />;

  if (profile?.banned) {
    return <BannedScreen profile={profile} onSignOut={handleSignOut} />;
  }

  const anyModalOpen = !!activePackModal || !!testKeyModal;

  const totalCredits = keys.reduce((acc, key) => {
    if (key.type === "pro") return acc;
    return acc + Math.max(0, (key.credit_limit || 0) - key.command_count);
  }, 0);

  return (
    <>
      <SEOHead title="Dashboard — Nexxus PRO" noindex />
      <div className="min-h-screen bg-background">
        <DashboardHeader
          displayName={profile?.username || user?.email || ""}
          onSignOut={handleSignOut}
        />

        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-10" role="main">
          {/* 1. Greeting Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border p-4 sm:p-6 rounded-2xl animate-fade-in">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground font-heading">
                Olá, {profile?.username || user?.email?.split('@')[0] || "Usuário"}!
              </h1>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                Você possui <span className="text-foreground font-semibold">{totalCredits > 9999 ? "∞" : totalCredits} créditos</span> ativos no momento.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => navigate("/support")}
                className="inline-flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-lg text-sm font-medium transition-colors"
              >
                <LifeBuoy className="w-4 h-4" />
                Suporte
              </button>
            </div>
          </div>

          {/* 2. Quick Stats */}
          <DashboardQuickStats keys={keys} />

          {/* 3. Meus Tokens */}
          <DashboardTokensList keys={keys} />

          {/* 4. Comprar Créditos */}
          <DashboardPricingCards
            packOptions={packOptions}
            timedOptions={data?.timedOptions}
            trialDuration={data?.trialDuration}
            hasTestKey={hasTestKey}
            generating={generating}
            onGenerateTest={openVerificationModal}
            onOpenPackModal={setActivePackModal}
            defaultCollapsed={keys.length > 0}
          />

          {/* 5. Reseller CTA (for non-resellers) */}
          {!isReseller && (
            <div
              onClick={() => navigate("/dashboard")}
              className="bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-2xl p-4 sm:p-5 flex items-center gap-4 cursor-pointer hover:border-amber-500/40 transition-colors animate-fade-in"
            >
              <div className="p-3 rounded-xl bg-amber-500/15">
                <Store className="w-6 h-6 text-amber-500" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">Torne-se Revendedor</p>
                <p className="text-xs text-muted-foreground">Compre tokens com desconto exclusivo e revenda para seus clientes — a partir de R${resellerMonthlyPrice}/mês</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); setActivePackModal({ price: resellerMonthlyPrice, tokenType: "reseller_subscription" }); }}
                className="shrink-0 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg transition-colors uppercase tracking-wider"
              >
                Assinar
              </button>
            </div>
          )}

          {/* 6. Quick Links */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 px-1">
              <span>🚀</span> Acesso Rápido
            </h3>
            <DashboardQuickLinks isAdmin={isAdmin} isReseller={isReseller} />
          </div>

          {/* Footer mínimo */}
          <footer className="pt-8 pb-4 text-center border-t border-border/40">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} Nexxus PRO. Todos os direitos reservados.
            </p>
          </footer>

          {user && anyModalOpen && (
            <Suspense fallback={null}>
              {!!activePackModal && (
                <PaymentModal
                  open={!!activePackModal}
                  onClose={() => setActivePackModal(null)}
                  onSuccess={handlePaymentSuccess}
                  userId={user.id}
                  price={activePackModal?.price || 39.90}
                  tokenType={activePackModal?.tokenType || "pack"}
                  creditAmount={activePackModal?.credits}
                />
              )}
              {!!testKeyModal && (
                <TestKeySuccessModal open={!!testKeyModal} onClose={() => setTestKeyModal(null)} keyValue={testKeyModal || ""} />
              )}
            </Suspense>
          )}
          
          <TestTokenVerificationModal
            open={verificationModalOpen}
            onClose={() => setVerificationModalOpen(false)}
            onSubmit={handleVerificationSubmit}
            loading={generating}
          />
        </main>
      </div>
    </>
  );
};

export default Dashboard;
