import { memo } from "react";
import { ArrowLeft, Zap, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import NotificationBell from "@/components/NotificationBell";

interface AffiliateHeaderProps {
  onOpenSettings: () => void;
}

const AffiliateHeader = memo(({ onOpenSettings }: AffiliateHeaderProps) => {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            <span className="text-lg font-bold tracking-tight text-foreground font-heading">
              Painel de Afiliado
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            title="Configurações"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
});

AffiliateHeader.displayName = "AffiliateHeader";
export default AffiliateHeader;
