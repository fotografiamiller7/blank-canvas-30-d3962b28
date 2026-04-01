import { memo } from "react";
import { MessageSquare, Plus, Clock, Loader2, PauseCircle, CheckCircle, AlertCircle, Inbox } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Ticket, statusLabels, formatDate } from "./types";

interface TicketListProps {
  tickets: Ticket[];
  loading: boolean;
  onSelect: (ticket: Ticket) => void;
  onNewTicket: () => void;
}

const statusIcon = (status: string) => {
  switch (status) {
    case "open": return <Clock className="w-4 h-4 text-blue-500" />;
    case "in_progress": return <Loader2 className="w-4 h-4 text-yellow-600" />;
    case "waiting_customer": return <PauseCircle className="w-4 h-4 text-orange-500" />;
    case "resolved": return <CheckCircle className="w-4 h-4 text-green-500" />;
    case "closed": return <AlertCircle className="w-4 h-4 text-muted-foreground" />;
    default: return <Clock className="w-4 h-4 text-muted-foreground" />;
  }
};

const getStatusBadge = (status: string) => {
  const s = statusLabels[status] || statusLabels.open;
  return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>;
};

const TicketList = memo(({ tickets, loading, onSelect, onNewTicket }: TicketListProps) => {
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-card border border-border rounded-lg p-4 animate-pulse">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-muted" />
                <div className="h-4 w-48 bg-muted rounded" />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-5 w-20 bg-muted rounded-full" />
                <div className="h-3 w-16 bg-muted rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="text-center py-16 space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
          <Inbox className="w-8 h-8 text-primary" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground">Nenhum ticket ainda</h3>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            Precisa de ajuda? Abra um ticket e nossa equipe responderá em breve.
          </p>
        </div>
        <Button size="sm" onClick={onNewTicket} className="gap-1.5">
          <Plus className="w-4 h-4" /> Abrir Ticket
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {tickets.map((t) => (
        <button
          key={t.id}
          onClick={() => onSelect(t)}
          className="w-full text-left bg-card border border-border rounded-lg p-4 hover:bg-secondary/30 hover:border-primary/20 transition-all duration-200 group"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {statusIcon(t.status)}
              <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                {t.subject}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {getStatusBadge(t.status)}
              <span className="text-xs text-muted-foreground">{formatDate(t.updated_at)}</span>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
});
TicketList.displayName = "TicketList";

export default TicketList;
