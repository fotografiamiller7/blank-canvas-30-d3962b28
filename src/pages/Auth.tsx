import { useEffect, lazy, Suspense } from "react";
import { Navigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";

const AuthForm = lazy(() => import("@/components/AuthForm"));
import { Zap, CheckCircle2 } from "lucide-react";
import SEOHead from "@/components/SEOHead";

const Auth = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground animate-pulse text-sm">
          Carregando...
        </div>
      </div>
    );
  }

  // Don't redirect during password recovery flow (user is logged in but needs to set new password)
  const isRecoveryFlow = sessionStorage.getItem("__recovery_flow") === "1";
  if (user && !isRecoveryFlow) return <Navigate to="/dashboard" replace />;

  return (
    <>
      <SEOHead title="Entrar — Nexxus PRO" description="Faça login ou crie sua conta no Nexxus PRO." />
      <div className="min-h-screen flex flex-col lg:flex-row">
        <div className="w-full lg:w-1/2 flex flex-col min-h-screen bg-background">
          <header className="px-8 py-6">
            <Link to="/" className="flex items-center gap-2">
              <Zap className="w-6 h-6 text-primary" />
              <span className="text-lg font-bold tracking-tight text-foreground font-heading">
                Nexus Pro
              </span>
            </Link>
          </header>

          <main className="flex-1 flex items-center justify-center px-8">
            <div className="w-full max-w-md">
              <Suspense fallback={
                <div className="space-y-4">
                  <Skeleton className="h-8 w-48" />
                  <Skeleton className="h-4 w-64" />
                  <Skeleton className="h-[320px] w-full rounded-lg" />
                </div>
              }>
                <AuthForm />
              </Suspense>
            </div>
          </main>

          <footer className="px-8 py-6 text-center text-xs text-muted-foreground">
            © 2026 Nexus Pro — Todos os direitos reservados
          </footer>
        </div>

        <div className="w-full lg:w-1/2 p-4 lg:p-6 hidden lg:flex">
          <div className="w-full rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex flex-col justify-center px-12 xl:px-20 py-16 text-primary-foreground">
            <div className="flex items-center gap-2 mb-10">
              <Zap className="w-8 h-8" />
              <span className="text-xl font-bold font-heading">Nexus Pro</span>
            </div>

            <h1 className="text-3xl xl:text-4xl font-bold font-heading leading-tight mb-4">
              Crie projetos no Lovable{" "}
              <span className="text-white/90">sem gastar créditos</span>
            </h1>

            <p className="text-base xl:text-lg text-white/70 leading-relaxed mb-10 max-w-lg">
              Extensão de navegador que envia comandos para criação de projetos no
              Lovable de forma automatizada — economize seus créditos e aumente sua
              produtividade.
            </p>

            <div className="space-y-4">
              {[
                "Zero créditos consumidos",
                "Fácil de instalar",
                "Suporte incluso",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-white/80 shrink-0" />
                  <span className="text-white/90 text-sm xl:text-base">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:hidden bg-gradient-to-br from-primary to-primary/80 px-8 py-12 text-primary-foreground">
          <h2 className="text-2xl font-bold font-heading mb-3">
            Crie projetos no Lovable sem gastar créditos
          </h2>
          <p className="text-white/70 text-sm mb-6">
            Extensão que automatiza a criação de projetos — economize créditos e aumente sua produtividade.
          </p>
          <div className="space-y-3">
            {["Zero créditos consumidos", "Fácil de instalar", "Suporte incluso"].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-white/80 shrink-0" />
                <span className="text-white/90 text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default Auth;
