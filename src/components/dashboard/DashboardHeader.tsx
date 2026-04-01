import { memo } from "react";
import { LogOut, User, Zap, Home } from "lucide-react";
import { Link } from "react-router-dom";
import ThemeToggle from "@/components/ThemeToggle";
import NotificationBell from "@/components/NotificationBell";

interface Props {
  displayName: string;
  onSignOut: () => void;
}

const DashboardHeader = memo(({ displayName, onSignOut }: Props) => (
  <header className="sticky top-0 z-20 border-b border-border bg-card/80 backdrop-blur-lg" role="banner">
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2.5 group" aria-label="Ir para página inicial">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center transition-colors group-hover:bg-primary/20">
          <Zap className="w-4.5 h-4.5 text-primary" />
        </div>
        <span className="text-lg font-bold tracking-tight text-foreground font-heading hidden sm:block">
          Nexus Pro
        </span>
      </Link>
      <nav className="flex items-center gap-2 sm:gap-3" aria-label="Ações do usuário">
        <NotificationBell />
        <ThemeToggle />
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/60 border border-border">
          <User className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground max-w-[140px] truncate">{displayName}</span>
        </div>
        <button
          onClick={onSignOut}
          className="flex items-center gap-1.5 text-muted-foreground hover:text-destructive transition-colors text-sm p-2 rounded-lg hover:bg-destructive/10"
          aria-label="Sair da conta"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline text-xs font-medium">Sair</span>
        </button>
      </nav>
    </div>
  </header>
));

DashboardHeader.displayName = "DashboardHeader";
export default DashboardHeader;
