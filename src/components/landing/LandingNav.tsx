import { memo } from "react";
import { Link } from "react-router-dom";
import { Zap, LogIn, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/contexts/AuthContext";

const scrollToId = (id: string) => {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
};

const LandingNav = memo(() => {
  const { user } = useAuth();

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <Zap className="w-6 h-6 text-primary" />
          <span className="text-lg font-bold tracking-tight text-foreground font-heading">Nexus Pro</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-3">
          <button onClick={() => scrollToId("features-section")} className="hidden md:inline-flex text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1" aria-label="Ir para funcionalidades">Funcionalidades</button>
          <button onClick={() => scrollToId("pricing-section")} className="hidden md:inline-flex text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1" aria-label="Ir para preços">Preços</button>
          <button onClick={() => scrollToId("download-section")} className="hidden md:inline-flex text-sm text-muted-foreground hover:text-foreground transition-colors px-2 py-1" aria-label="Ir para download">Download</button>
          
          {user ? (
            <>
              <Link to="/dashboard" className="sm:hidden" aria-label="Dashboard">
                <LayoutDashboard className="w-5 h-5 text-muted-foreground hover:text-foreground transition-colors" />
              </Link>
              <ThemeToggle />
              <Link to="/dashboard" className="hidden sm:block">
                <Button size="sm" aria-label="Acessar Dashboard">Dashboard</Button>
              </Link>
            </>
          ) : (
            <>
              <Link to="/auth" className="sm:hidden" aria-label="Login">
                <LogIn className="w-5 h-5 text-muted-foreground hover:text-foreground transition-colors" />
              </Link>
              <ThemeToggle />
              <Link to="/auth" className="hidden sm:block">
                <Button size="sm" aria-label="Entrar ou registrar-se">Login / Registre-se</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
});
LandingNav.displayName = "LandingNav";

export default LandingNav;
