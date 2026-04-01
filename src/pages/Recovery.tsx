import { useState, useCallback, useEffect, lazy, Suspense } from "react";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { ShieldX, CreditCard, Loader2, Sparkles, Check, Phone } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { loadMercadoPagoSDK } from "@/components/dashboard/types";
import { useQueryClient } from "@tanstack/react-query";

const PaymentModal = lazy(() => import("@/components/PaymentModal"));

const RECOVERY_PREMIUM_PRICE = 50;
const RECOVERY_PRO_PRICE = 100;

const Recovery = () => {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [banned, setBanned] = useState<boolean | null>(null);
  const [bannedReason, setBannedReason] = useState<string | null>(null);
  const [checkingBan, setCheckingBan] = useState(true);
  const [recoveryType, setRecoveryType] = useState<"pro" | "basic" | null>(null);
  const [unbanning, setUnbanning] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate("/auth", { replace: true });
      return;
    }
    supabase
      .from("profiles")
      .select("banned, banned_reason")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (!data?.banned) {
          navigate("/dashboard", { replace: true });
        } else {
          setBanned(true);
          setBannedReason(data.banned_reason);
        }
        setCheckingBan(false);
      });
  }, [user, loading, navigate]);

  const handleRecoveryClick = (type: "pro" | "basic") => {
    loadMercadoPagoSDK();
    setRecoveryType(type);
  };

  const handlePaymentSuccess = useCallback(async () => {
    setRecoveryType(null);
    setUnbanning(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { data, error } = await supabase.functions.invoke("unban-after-payment", {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });
      if (error || data?.error) {
        toast({ title: "Erro", description: data?.error || "Falha ao restaurar conta.", variant: "destructive" });
      } else {
        toast({ title: "🎉 Conta Restaurada!", description: "Seu acesso foi liberado com sucesso. Redirecionando..." });
        queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
        setTimeout(() => navigate("/dashboard", { replace: true }), 2000);
      }
    } catch {
      toast({ title: "Erro", description: "Falha ao restaurar conta.", variant: "destructive" });
    } finally {
      setUnbanning(false);
    }
  }, [navigate, queryClient]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    navigate("/");
  }, [signOut, navigate]);

  if (loading || checkingBan || banned === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const formatPrice = (p: number) =>
    p.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <>
      <SEOHead title="Recuperação de Conta — Nexxus PRO" noindex />
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-12 sm:py-20 space-y-8">
          {/* Header */}
          <div className="text-center space-y-4">
            <div className="mx-auto w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
              <ShieldX className="w-10 h-10 text-destructive" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground font-heading">
              Recuperação de Conta
            </h1>
            <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3 border border-border inline-block">
              <span className="font-medium text-destructive">Motivo do banimento:</span>{" "}
              {bannedReason || "Atividade fraudulenta detectada"}
            </p>
          </div>

          {/* Empathetic message */}
          <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              Uma segunda chance
            </div>
            <p className="text-foreground leading-relaxed text-sm sm:text-base">
              Sabemos que você tentou burlar o sistema para conseguir créditos{" "}
              <strong>gratuitamente</strong> para editar seus projetos no Lovable e,
              sinceramente, <strong>entendemos seu lado</strong>.
            </p>
            <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
              Sabemos que não é todo mundo que tem grana pra ficar comprando créditos
              no Lovable, e foi exatamente por isso que desenvolvemos nossa extensão
              para ajudar pessoas como você.
            </p>
            <p className="text-foreground leading-relaxed text-sm sm:text-base font-medium">
              Por conta disso, estamos lhe oferecendo a oportunidade de garantir{" "}
              <span className="text-primary">acesso ilimitado</span> à nossa
              ferramenta com um{" "}
              <span className="text-primary font-bold">desconto exclusivo!</span>
            </p>
          </div>

          {/* Pricing cards */}
          <div className="grid sm:grid-cols-2 gap-4">
            {/* Premium Card */}
            <div className="relative bg-card border border-border rounded-2xl p-6 space-y-4 hover:border-primary/40 transition-colors">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-foreground">Token Premium</h3>
                <p className="text-xs text-muted-foreground">Créditos ilimitados • Pagamento único</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-black text-foreground">
                  {formatPrice(RECOVERY_PREMIUM_PRICE)}
                </p>
                <p className="text-xs text-muted-foreground line-through">
                  De {formatPrice(80)}
                </p>
              </div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Créditos ilimitados</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Conta restaurada</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Atualizações incluídas</li>
              </ul>
              <Button
                onClick={() => handleRecoveryClick("basic")}
                disabled={unbanning}
                variant="outline"
                className="w-full gap-2"
              >
                <CreditCard className="w-4 h-4" />
                Escolher Premium
              </Button>
            </div>

            {/* PRO Card */}
            <div className="relative bg-card border-2 border-primary rounded-2xl p-6 space-y-4">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <span className="bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">
                  RECOMENDADO
                </span>
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-foreground">Token PRO</h3>
                <p className="text-xs text-muted-foreground">Créditos ilimitados • Pagamento único</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-black text-primary">
                  {formatPrice(RECOVERY_PRO_PRICE)}
                </p>
                <p className="text-xs text-muted-foreground line-through">
                  De {formatPrice(150)}
                </p>
              </div>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Créditos ilimitados</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Conta restaurada</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Atualizações incluídas</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-primary shrink-0" /> Suporte VIP prioritário</li>
              </ul>
              <Button
                onClick={() => handleRecoveryClick("pro")}
                disabled={unbanning}
                className="w-full gap-2"
              >
                <CreditCard className="w-4 h-4" />
                Escolher PRO
              </Button>
            </div>
          </div>

          {unbanning && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Restaurando sua conta...
            </div>
          )}

          {/* Footer */}
          <div className="text-center space-y-4 pt-4">
            <p className="text-sm text-muted-foreground">
              Dúvidas? Entre em contato com nosso suporte.
            </p>
            <div className="flex flex-col items-center gap-3">
              <a
                href="https://wa.me/5511993662905"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[hsl(142,70%,45%)] hover:bg-[hsl(142,70%,40%)] text-white px-4 py-2 rounded-md transition-colors text-sm font-medium"
              >
                <Phone className="w-4 h-4" />
                WhatsApp
              </a>
              <button
                onClick={handleSignOut}
                className="text-sm text-primary underline hover:text-primary/80 transition-colors"
              >
                Sair da conta
              </button>
            </div>
          </div>
        </div>
      </div>

      {recoveryType && user && (
        <Suspense fallback={null}>
          <PaymentModal
            open={!!recoveryType}
            onClose={() => setRecoveryType(null)}
            onSuccess={handlePaymentSuccess}
            userId={user.id}
            price={recoveryType === "pro" ? RECOVERY_PRO_PRICE : RECOVERY_PREMIUM_PRICE}
            tokenType={recoveryType}
          />
        </Suspense>
      )}
    </>
  );
};

export default Recovery;
