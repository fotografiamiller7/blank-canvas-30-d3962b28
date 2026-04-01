import { useState, useEffect, useRef, useMemo } from "react";
import { 
  ArrowLeft, MessageSquare, Send, Paperclip, X, Loader2, 
  Search, Filter, Pin, PinOff, MoreHorizontal, User, 
  Mail, Calendar, Clock, Tag, ShieldAlert, CheckCircle2,
  AlertCircle, History, Circle, ExternalLink, ChevronRight, ChevronDown
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import ChatAttachmentRenderer from "@/components/ChatAttachmentRenderer";
import { compressImage, getFileCategory, getMaxFileSize, ACCEPTED_FILE_TYPES } from "@/lib/imageCompression";
import type { AdminTicket, AdminTicketMessage } from "./types";
import { formatDate, fetchAdminData, ticketStatusMap, ticketPriorityMap, ticketCategoryMap } from "./adminUtils";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const AdminSupportTab = () => {
  const { session } = useAuth();
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<AdminTicket | null>(null);
  const [messages, setMessages] = useState<AdminTicketMessage[]>([]);
  const [replyMessage, setReplyMessage] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [search, setSearch] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminData("list_tickets", session);
      setTickets(data?.tickets || []);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTickets(); }, []);

  const fetchMessages = async (ticketId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("admin-data", { body: { action: "list_ticket_messages", value: { ticket_id: ticketId } } });
      if (error) throw error;
      setMessages(data.messages || []);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  // Realtime subscriptions
  useEffect(() => {
    const channel = supabase
      .channel("admin-support-tickets")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_tickets" }, () => fetchTickets())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "support_tickets" }, (payload) => {
        setTickets((prev) => prev.map((t) => t.id === payload.new.id ? { ...t, ...payload.new } as AdminTicket : t));
        setSelectedTicket((current) => {
          if (current?.id === payload.new.id) return { ...current, ...payload.new } as AdminTicket;
          return current;
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    if (!selectedTicket) return;
    const channel = supabase
      .channel(`admin-ticket-messages-${selectedTicket.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "support_messages", filter: `ticket_id=eq.${selectedTicket.id}` }, (payload) => {
        setMessages((prev) => {
          if (prev.some((m) => m.id === (payload.new as AdminTicketMessage).id)) return prev;
          return [...prev, payload.new as AdminTicketMessage];
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedTicket]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const handleFileSelect = async (file: File) => {
    const category = getFileCategory(file.type);
    const maxSize = getMaxFileSize(category);
    let processedFile = file;
    if (category === "image" && file.size > 1024 * 1024) {
      try { processedFile = await compressImage(file); } catch { toast({ title: "Erro ao compactar imagem", variant: "destructive" }); return; }
    }
    if (processedFile.size > maxSize) {
      toast({ title: "Arquivo muito grande", description: `Máximo ${(maxSize / 1024 / 1024).toFixed(0)}MB`, variant: "destructive" });
      return;
    }
    setAttachmentFile(processedFile);
    setAttachmentPreview(category === "image" ? URL.createObjectURL(processedFile) : null);
  };

  const clearAttachment = () => {
    if (attachmentPreview) URL.revokeObjectURL(attachmentPreview);
    setAttachmentFile(null);
    setAttachmentPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const sendReply = async () => {
    if (!selectedTicket || (!replyMessage.trim() && !attachmentFile)) return;
    setSendingReply(true);
    setUploadingAttachment(!!attachmentFile);
    try {
      let attachmentData: { url: string; type: string; name: string } | null = null;
      if (attachmentFile) {
        const path = `${selectedTicket.id}/${Date.now()}_${attachmentFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error: upErr } = await supabase.storage.from("support-attachments").upload(path, attachmentFile);
        if (upErr) throw upErr;
        const { data: urlData } = supabase.storage.from("support-attachments").getPublicUrl(path);
        attachmentData = { url: urlData.publicUrl, type: attachmentFile.type, name: attachmentFile.name };
      }

      const { error } = await supabase.functions.invoke("admin-data", {
        body: { action: "send_admin_message", value: { ticket_id: selectedTicket.id, content: replyMessage.trim() || (attachmentData ? attachmentData.name : ""), attachment_url: attachmentData?.url || null, attachment_type: attachmentData?.type || null, attachment_name: attachmentData?.name || null } },
      });
      if (error) throw error;
      setReplyMessage("");
      clearAttachment();
      setSelectedTicket({ ...selectedTicket, status: "waiting_customer" });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setSendingReply(false);
      setUploadingAttachment(false);
    }
  };

  const updateTicketDetails = async (ticketId: string, details: { status?: string; priority?: string; category?: string | null; is_pinned?: boolean }) => {
    try {
      const { error } = await supabase.functions.invoke("admin-data", { body: { action: "update_ticket_details", value: { ticket_id: ticketId, ...details } } });
      if (error) throw error;
      toast({ title: "Ticket atualizado!" });
      fetchTickets();
      if (selectedTicket?.id === ticketId) setSelectedTicket((prev) => prev ? { ...prev, ...details } as AdminTicket : prev);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (filterStatus !== "all" && t.status !== filterStatus) return false;
      if (filterPriority !== "all" && t.priority !== filterPriority) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!t.username?.toLowerCase().includes(q) && !t.email?.toLowerCase().includes(q) && !t.subject?.toLowerCase().includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  }, [tickets, filterStatus, filterPriority, search]);

  const getStatusInfo = (status: string) => ticketStatusMap[status] || ticketStatusMap.open;
  const getPriorityInfo = (priority: string) => ticketPriorityMap[priority] || ticketPriorityMap.normal;

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] min-h-[600px] border border-border/50 rounded-2xl overflow-hidden bg-card shadow-xl">
      <div className="flex h-full flex-col md:flex-row">
        {/* Sidebar: Ticket List */}
        <div className={cn(
          "w-full md:w-80 lg:w-96 flex flex-col border-r border-border/50 bg-muted/10",
          selectedTicket ? "hidden md:flex" : "flex"
        )}>
          <div className="p-4 border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Tickets de Suporte</h3>
              <Badge variant="outline" className="text-[10px] font-black bg-primary/5 text-primary border-primary/20">
                {filteredTickets.length} TOTAL
              </Badge>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input 
                placeholder="Buscar..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 border-border/60 text-xs"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {(["all", "open", "in_progress", "waiting_customer"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={cn(
                    "px-2.5 py-1 text-[10px] font-black uppercase tracking-tighter rounded-full border transition-all whitespace-nowrap",
                    filterStatus === s 
                      ? "bg-primary text-primary-foreground border-primary" 
                      : "bg-background text-muted-foreground border-border/60 hover:border-primary/40"
                  )}
                >
                  {s === "all" ? "Todos" : s.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          <ScrollArea className="flex-1">
            <div className="divide-y divide-border/30">
              {loading && tickets.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="p-4 space-y-3"><div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-12" /></div><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-32" /></div>
                ))
              ) : filteredTickets.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center justify-center opacity-40">
                  <MessageSquare className="w-10 h-10 mb-2" />
                  <p className="text-xs font-bold uppercase tracking-widest">Nenhum ticket</p>
                </div>
              ) : (
                filteredTickets.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setSelectedTicket(t); fetchMessages(t.id); }}
                    className={cn(
                      "w-full p-4 text-left transition-all hover:bg-muted/50 group relative",
                      selectedTicket?.id === t.id ? "bg-primary/[0.03] border-l-2 border-l-primary" : "border-l-2 border-l-transparent",
                      t.status === "open" ? "font-bold" : ""
                    )}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <div className="flex items-center gap-1.5 overflow-hidden">
                        {t.is_pinned && <Pin className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />}
                        <span className="text-[10px] font-black uppercase text-muted-foreground truncate">{t.username || "Visitante"}</span>
                      </div>
                      <span className="text-[9px] font-bold text-muted-foreground uppercase whitespace-nowrap opacity-60 group-hover:opacity-100">{formatDate(t.updated_at)}</span>
                    </div>
                    <h4 className="text-sm font-bold truncate mb-1 text-foreground group-hover:text-primary transition-colors">{t.subject}</h4>
                    <div className="flex items-center gap-2">
                      <div className={cn("w-1.5 h-1.5 rounded-full", getStatusInfo(t.status).className.split(" ")[0])} />
                      <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">{getStatusInfo(t.status).label}</span>
                      {t.priority === "urgent" && <Badge variant="destructive" className="text-[8px] h-4 px-1 leading-none font-black uppercase">URGENTE</Badge>}
                    </div>
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Main Content: Chat View */}
        <div className="flex-1 flex flex-col bg-background relative overflow-hidden">
          <AnimatePresence mode="wait">
            {selectedTicket ? (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex flex-col h-full"
              >
                {/* Chat Header */}
                <div className="p-4 border-b border-border/50 bg-card flex items-center justify-between shadow-sm z-10">
                  <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSelectedTicket(null)}>
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 border border-border/50 ring-2 ring-background">
                        <AvatarFallback className="bg-primary/5 text-primary font-black text-xs">
                          {(selectedTicket.username || "U")[0].toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col">
                        <h3 className="text-sm font-black tracking-tight">{selectedTicket.subject}</h3>
                        <p className="text-[10px] font-medium text-muted-foreground flex items-center gap-1.5">
                          <User className="w-2.5 h-2.5" /> {selectedTicket.username || "Visitante"} 
                          <span className="opacity-30">•</span> 
                          <Mail className="w-2.5 h-2.5 ml-1" /> {selectedTicket.email}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="h-8 font-black text-[10px] uppercase tracking-widest px-3">
                          Ações <ChevronDown className="w-3 h-3 ml-1.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuLabel>Gerenciar Ticket</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => updateTicketDetails(selectedTicket.id, { is_pinned: !selectedTicket.is_pinned })}>
                          {selectedTicket.is_pinned ? <PinOff className="w-4 h-4 mr-2" /> : <Pin className="w-4 h-4 mr-2" />}
                          {selectedTicket.is_pinned ? "Desafixar Ticket" : "Fixar Ticket"}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel className="text-[9px] font-black uppercase text-muted-foreground opacity-60">Alterar Status</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => updateTicketDetails(selectedTicket.id, { status: "in_progress" })}>
                          <div className="w-2 h-2 rounded-full bg-blue-500 mr-2" /> Em Andamento
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateTicketDetails(selectedTicket.id, { status: "waiting_customer" })}>
                          <div className="w-2 h-2 rounded-full bg-orange-500 mr-2" /> Aguardando Cliente
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateTicketDetails(selectedTicket.id, { status: "resolved" })}>
                          <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2" /> Resolvido
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => updateTicketDetails(selectedTicket.id, { status: "closed" })}>
                          <div className="w-2 h-2 rounded-full bg-gray-500 mr-2" /> Fechar Ticket
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Message Stream */}
                <ScrollArea className="flex-1 bg-muted/[0.02]">
                  <div className="p-6 space-y-6 max-w-4xl mx-auto w-full">
                    {messages.length === 0 ? (
                      <div className="py-20 text-center opacity-20 flex flex-col items-center">
                        <History className="w-12 h-12 mb-4" />
                        <p className="text-sm font-black uppercase tracking-widest">Carregando histórico...</p>
                      </div>
                    ) : (
                      messages.map((m, idx) => {
                        const isLast = idx === messages.length - 1;
                        return (
                          <div key={m.id} className={cn(
                            "flex flex-col",
                            m.is_admin ? "items-end" : "items-start"
                          )}>
                            <div className={cn(
                              "max-w-[85%] lg:max-w-[70%] group",
                              m.is_admin ? "items-end" : "items-start"
                            )}>
                              <div className={cn(
                                "rounded-2xl px-4 py-3 text-sm shadow-sm",
                                m.is_admin 
                                  ? "bg-primary text-primary-foreground rounded-tr-none" 
                                  : "bg-muted border border-border/50 text-foreground rounded-tl-none"
                              )}>
                                <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                                {m.attachment_url && m.attachment_type && m.attachment_name && (
                                  <div className="mt-3 bg-black/5 rounded-lg overflow-hidden">
                                    <ChatAttachmentRenderer url={m.attachment_url} type={m.attachment_type} name={m.attachment_name} />
                                  </div>
                                )}
                              </div>
                              <div className={cn(
                                "flex items-center gap-2 mt-1.5 px-1",
                                m.is_admin ? "justify-end" : "justify-start"
                              )}>
                                <span className="text-[9px] font-black uppercase text-muted-foreground opacity-40 group-hover:opacity-100 transition-opacity">
                                  {m.is_admin ? "SUPORTE" : "CLIENTE"} • {formatDate(m.created_at)}
                                </span>
                                {m.is_admin && <CheckCircle2 className="w-3 h-3 text-primary opacity-40" />}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} className="h-4" />
                  </div>
                </ScrollArea>

                {/* Input Area */}
                <div className="p-4 border-t border-border/50 bg-card/50 backdrop-blur-sm sticky bottom-0">
                  {attachmentFile && (
                    <div className="px-2 pb-3 flex items-center gap-3">
                      <div className="relative group">
                        {attachmentPreview ? (
                          <img src={attachmentPreview} alt="" className="w-14 h-14 object-cover rounded-xl border-2 border-primary/20 shadow-md" />
                        ) : (
                          <div className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-xl px-3 py-2 text-[10px] font-black text-primary uppercase">
                            <Paperclip className="w-3 h-3" /> {attachmentFile.name.slice(0, 15)}...
                          </div>
                        )}
                        <button onClick={clearAttachment} className="absolute -top-2 -right-2 bg-destructive text-white rounded-full p-1 shadow-lg hover:scale-110 transition-transform">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      {uploadingAttachment && <div className="flex items-center gap-2 text-[10px] font-black text-primary animate-pulse uppercase"><Loader2 className="w-3 h-3 animate-spin" /> Processando arquivo...</div>}
                    </div>
                  )}
                  <div className="flex gap-2 max-w-4xl mx-auto w-full">
                    <input ref={fileInputRef} type="file" accept={ACCEPTED_FILE_TYPES} className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFileSelect(file); e.target.value = ""; }} />
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-11 w-11 shrink-0 rounded-xl border-border/60 hover:bg-muted" 
                      onClick={() => fileInputRef.current?.click()} 
                      disabled={sendingReply}
                    >
                      <Paperclip className="w-4 h-4" />
                    </Button>
                    <Textarea 
                      value={replyMessage} 
                      onChange={(e) => setReplyMessage(e.target.value)} 
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                      placeholder="Escreva sua resposta..." 
                      rows={1} 
                      maxLength={2000} 
                      className="min-h-[44px] h-11 resize-none rounded-xl border-border/60 bg-background/50 focus-visible:ring-primary/20 pr-12 scrollbar-none" 
                    />
                    <Button 
                      onClick={sendReply} 
                      disabled={sendingReply || (!replyMessage.trim() && !attachmentFile)} 
                      size="icon" 
                      className="h-11 w-11 shrink-0 rounded-xl shadow-lg shadow-primary/20"
                    >
                      {sendingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center text-center p-12 bg-muted/[0.01]"
              >
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-full bg-primary/5 flex items-center justify-center">
                    <MessageSquare className="w-10 h-10 text-primary/40" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-background border-2 border-muted flex items-center justify-center">
                    <ShieldAlert className="w-5 h-5 text-muted-foreground/40" />
                  </div>
                </div>
                <h3 className="text-lg font-black uppercase tracking-widest text-foreground">Central de Atendimento</h3>
                <p className="text-muted-foreground text-sm max-w-xs mx-auto mt-2 leading-relaxed">
                  Selecione um ticket na lista ao lado para ver o histórico de mensagens e responder ao cliente.
                </p>
                <div className="grid grid-cols-2 gap-4 mt-8 w-full max-w-sm">
                  <div className="bg-card border border-border/50 rounded-xl p-4 flex flex-col items-center">
                    <span className="text-2xl font-black text-primary">{tickets.filter(t => t.status === "open").length}</span>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Abertos</span>
                  </div>
                  <div className="bg-card border border-border/50 rounded-xl p-4 flex flex-col items-center">
                    <span className="text-2xl font-black text-emerald-600">{tickets.filter(t => t.status === "resolved").length}</span>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Resolvidos</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AdminSupportTab;