import { useEffect, useRef, useState, memo, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import ChatAttachmentRenderer from "@/components/ChatAttachmentRenderer";
import ChatInput from "./ChatInput";
import { Ticket, Message, statusLabels, formatDate } from "./types";

interface ChatViewProps {
  ticket: Ticket;
  onTicketUpdate: (ticket: Ticket) => void;
}

const getStatusBadge = (status: string) => {
  const s = statusLabels[status] || statusLabels.open;
  return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>;
};

const ChatView = memo(({ ticket, onTicketUpdate }: ChatViewProps) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef(0);

  const fetchMessages = useCallback(async () => {
    const { data } = await supabase
      .from("support_messages")
      .select("*")
      .eq("ticket_id", ticket.id)
      .order("created_at", { ascending: true });
    setMessages((data as Message[]) || []);
  }, [ticket.id]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Scroll only when new messages arrive
  useEffect(() => {
    if (messages.length > prevMsgCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages.length]);

  // Realtime: new messages
  useEffect(() => {
    const channel = supabase
      .channel(`support-messages-${ticket.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "support_messages",
        filter: `ticket_id=eq.${ticket.id}`,
      }, (payload) => {
        setMessages((prev) => [...prev, payload.new as Message]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [ticket.id]);

  // Realtime: ticket status updates
  useEffect(() => {
    const channel = supabase
      .channel(`support-ticket-status-${ticket.id}`)
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "support_tickets",
        filter: `id=eq.${ticket.id}`,
      }, (payload) => {
        onTicketUpdate(payload.new as Ticket);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [ticket.id, onTicketUpdate]);

  const uploadAttachment = useCallback(async (file: File): Promise<{ url: string; type: string; name: string } | null> => {
    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${ticket.id}/${timestamp}_${safeName}`;

    const { error } = await supabase.storage.from("support-attachments").upload(path, file);
    if (error) throw error;

    const { data } = supabase.storage.from("support-attachments").getPublicUrl(path);
    return { url: data.publicUrl, type: file.type, name: file.name };
  }, [ticket.id]);

  const handleSend = useCallback(async (content: string, file: File | null) => {
    if (!user) return;
    try {
      let attachment: { url: string; type: string; name: string } | null = null;
      if (file) {
        attachment = await uploadAttachment(file);
      }

      const { error } = await supabase.from("support_messages").insert({
        ticket_id: ticket.id,
        sender_id: user.id,
        content: content || (attachment ? attachment.name : ""),
        is_admin: false,
        ...(attachment && {
          attachment_url: attachment.url,
          attachment_type: attachment.type,
          attachment_name: attachment.name,
        }),
      });
      if (error) throw error;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      toast({ title: "Erro", description: message, variant: "destructive" });
      throw err;
    }
  }, [user, ticket.id, uploadAttachment]);

  const isClosed = ticket.status === "closed";

  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden shadow-sm animate-in fade-in slide-in-from-right-2 duration-300">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border bg-secondary/50 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{ticket.subject}</h2>
          <p className="text-xs text-muted-foreground">{formatDate(ticket.created_at)}</p>
        </div>
        {getStatusBadge(ticket.status)}
      </div>

      {/* Messages */}
      <div className="h-[400px] overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">Carregando mensagens...</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.is_admin ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
              m.is_admin ? "bg-secondary text-foreground" : "bg-primary text-primary-foreground"
            }`}>
              {m.is_admin && <span className="text-xs font-semibold block mb-1 opacity-70">Suporte</span>}
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.attachment_url && m.attachment_type && m.attachment_name && (
                <ChatAttachmentRenderer url={m.attachment_url} type={m.attachment_type} name={m.attachment_name} />
              )}
              <span className="text-[10px] opacity-50 mt-1 block">{formatDate(m.created_at)}</span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input or closed notice */}
      {!isClosed ? (
        <ChatInput onSend={handleSend} disabled={false} />
      ) : (
        <div className="px-4 py-3 border-t border-border text-center">
          <p className="text-xs text-muted-foreground">Este ticket foi fechado.</p>
        </div>
      )}
    </div>
  );
});
ChatView.displayName = "ChatView";

export default ChatView;
