export interface Ticket {
  id: string;
  subject: string;
  status: string;
  priority: string;
  category: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  ticket_id: string;
  sender_id: string;
  content: string;
  is_admin: boolean;
  created_at: string;
  attachment_url: string | null;
  attachment_type: string | null;
  attachment_name: string | null;
}

export const statusLabels: Record<string, { label: string; className: string }> = {
  open: { label: "Aberto", className: "bg-blue-500/10 text-blue-500 border-blue-500/30" },
  in_progress: { label: "Em Andamento", className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30" },
  waiting_customer: { label: "Aguardando Resposta", className: "bg-orange-500/10 text-orange-500 border-orange-500/30" },
  resolved: { label: "Resolvido", className: "bg-green-500/10 text-green-500 border-green-500/30" },
  closed: { label: "Fechado", className: "bg-muted text-muted-foreground border-border" },
};

export const formatDate = (d: string) =>
  new Date(d).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
