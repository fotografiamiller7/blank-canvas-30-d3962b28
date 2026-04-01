import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export const formatDate = (d: string) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
};

export const isExpired = (expiresAt: string | null) => {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
};

export const ticketStatusMap: Record<string, { label: string; className: string }> = {
  open: { label: "Aberto", className: "bg-blue-500/10 text-blue-500 border-blue-500/30" },
  in_progress: { label: "Em Andamento", className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/30" },
  waiting_customer: { label: "Aguardando Cliente", className: "bg-orange-500/10 text-orange-500 border-orange-500/30" },
  resolved: { label: "Resolvido", className: "bg-green-500/10 text-green-500 border-green-500/30" },
  closed: { label: "Fechado", className: "bg-muted text-muted-foreground border-border" },
};

export const ticketPriorityMap: Record<string, { label: string; className: string }> = {
  low: { label: "Baixa", className: "bg-muted text-muted-foreground border-border" },
  normal: { label: "Normal", className: "bg-blue-500/10 text-blue-500 border-blue-500/30" },
  high: { label: "Alta", className: "bg-orange-500/10 text-orange-500 border-orange-500/30" },
  urgent: { label: "Urgente", className: "bg-red-500/10 text-red-500 border-red-500/30" },
};

export const ticketCategoryMap: Record<string, string> = {
  bug: "Bug",
  duvida: "Dúvida",
  pagamento: "Pagamento",
  extensao: "Extensão",
  conta: "Conta",
  outro: "Outro",
};

export const fetchAdminData = async (action: string, session: { access_token: string } | null, value?: any) => {
  if (!session) return null;
  const { data, error } = await supabase.functions.invoke("admin-data", {
    body: { action, value },
  });
  if (error) throw error;
  return data;
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const getMediaType = (mimeType: string): "image" | "video" | "document" => {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  return "document";
};
