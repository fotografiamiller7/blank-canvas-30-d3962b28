import { useEffect, useState, useCallback } from "react";
import SEOHead from "@/components/SEOHead";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import SupportHeader from "@/components/support/SupportHeader";
import NewTicketForm from "@/components/support/NewTicketForm";
import TicketList from "@/components/support/TicketList";
import ChatView from "@/components/support/ChatView";
import { Ticket } from "@/components/support/types";

const Support = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [newInitialMessage, setNewInitialMessage] = useState("");
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchTickets = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    setTickets((data as Ticket[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const handleTicketUpdate = useCallback((updated: Ticket) => {
    setSelectedTicket(updated);
    setTickets((prev) => prev.map((t) => t.id === updated.id ? updated : t));
  }, []);

  const createTicket = async () => {
    if (!user || !newSubject.trim() || !newInitialMessage.trim()) return;
    setCreatingTicket(true);
    try {
      const { data: ticket, error } = await supabase
        .from("support_tickets")
        .insert({ user_id: user.id, subject: newSubject.trim() })
        .select()
        .single();
      if (error) throw error;

      await supabase
        .from("support_messages")
        .insert({ ticket_id: ticket.id, sender_id: user.id, content: newInitialMessage.trim(), is_admin: false });

      setNewSubject("");
      setNewInitialMessage("");
      setShowNewTicket(false);
      await fetchTickets();
      setSelectedTicket(ticket as Ticket);
      toast({ title: "Ticket criado!", description: "Aguarde a resposta do suporte." });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setCreatingTicket(false);
    }
  };

  return (
    <>
      <SEOHead title="Suporte — Nexxus PRO" noindex />
      <div className="min-h-screen bg-background">
        <SupportHeader
          hasSelectedTicket={!!selectedTicket}
          showNewTicket={showNewTicket}
          onBack={() => setSelectedTicket(null)}
          onNewTicket={() => setShowNewTicket(true)}
        />

        <main className="max-w-5xl mx-auto px-4 py-8">
          {showNewTicket && !selectedTicket && (
            <NewTicketForm
              subject={newSubject}
              message={newInitialMessage}
              creating={creatingTicket}
              onSubjectChange={setNewSubject}
              onMessageChange={setNewInitialMessage}
              onCancel={() => setShowNewTicket(false)}
              onCreate={createTicket}
            />
          )}

          {!selectedTicket && !showNewTicket && (
            <TicketList
              tickets={tickets}
              loading={loading}
              onSelect={setSelectedTicket}
              onNewTicket={() => setShowNewTicket(true)}
            />
          )}

          {selectedTicket && (
            <ChatView
              ticket={selectedTicket}
              onTicketUpdate={handleTicketUpdate}
            />
          )}
        </main>
      </div>
    </>
  );
};

export default Support;
