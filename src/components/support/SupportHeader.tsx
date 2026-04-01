import { ArrowLeft, Zap, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import NotificationBell from "@/components/NotificationBell";

interface SupportHeaderProps {
  hasSelectedTicket: boolean;
  showNewTicket: boolean;
  onBack: () => void;
  onNewTicket: () => void;
}

const SupportHeader = ({ hasSelectedTicket, showNewTicket, onBack, onNewTicket }: SupportHeaderProps) => {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-card">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => (hasSelectedTicket ? onBack() : navigate("/dashboard"))}
            className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            {hasSelectedTicket ? "Tickets" : "Dashboard"}
          </button>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            <span className="text-lg font-bold tracking-tight text-foreground font-heading">Suporte</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
          {!hasSelectedTicket && !showNewTicket && (
            <Button size="sm" className="gap-1.5" onClick={onNewTicket}>
              <Plus className="w-4 h-4" /> Novo Ticket
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default SupportHeader;
