import { useState, useEffect, useRef, useMemo } from "react";
import { 
  Mail, Gift, Eye, Zap, Users, Upload, X, Send, Loader2, 
  CheckCircle, XCircle, Search, UserCheck, AlertTriangle, 
  Lock, LayoutGrid, FileText, ChevronRight, Copy, Check,
  AlertCircle, History, Filter, UserPlus, Trash2,
  Monitor, Smartphone, Tablet, Inbox, Star, MoreHorizontal,
  Paperclip, Reply, Forward, Archive, Clock
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip";
import { AFFILIATE_EMAIL_SUBJECT, AFFILIATE_EMAIL_HTML } from "@/components/EmailTemplateAfiliados";
import { YOUTUBE_EMAIL_SUBJECT, YOUTUBE_EMAIL_HTML } from "@/components/EmailTemplateYouTube";
import { NOVIDADES_EMAIL_SUBJECT, NOVIDADES_EMAIL_HTML } from "@/components/EmailTemplateNovidades";
import { AFILIADOS_UPDATE_EMAIL_SUBJECT, AFILIADOS_UPDATE_EMAIL_HTML } from "@/components/EmailTemplateAfiliadosUpdate";
import { PROMO_EMAIL_SUBJECT, PROMO_EMAIL_HTML } from "@/components/EmailTemplatePromo";
import { RECOVERY_EMAIL_SUBJECT, RECOVERY_EMAIL_HTML } from "@/components/EmailTemplateRecovery";
import { MANUTENCAO_EMAIL_SUBJECT, MANUTENCAO_EMAIL_HTML } from "@/components/EmailTemplateManutencao";
import { compressImage } from "@/lib/imageCompression";
import type { AdminUser, EmailProgress } from "./types";
import { fetchAdminData } from "./adminUtils";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const TEMPLATES = [
  { id: "affiliates", label: "Afiliados", desc: "Programa de parceiros", icon: Gift, color: "blue" },
  { id: "youtube", label: "YouTube", desc: "Novos vídeos", icon: Eye, color: "rose" },
  { id: "novidades", label: "Features", desc: "Novas funções", icon: Zap, color: "emerald" },
  { id: "afiliados_update", label: "Update Afiliados", desc: "Regras e avisos", icon: Users, color: "orange" },
  { id: "promo", label: "Promoção", desc: "Ofertas limitadas", icon: Zap, color: "rose", isSpecial: true },
  { id: "recovery", label: "Recuperação", desc: "Usuários inativos", icon: History, color: "purple" },
  { id: "manutencao", label: "Sistema", desc: "Avisos técnicos", icon: AlertCircle, color: "blue" },
] as const;

const AdminEmailMarketingTab = () => {
  const { session } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [emailActiveTemplate, setEmailActiveTemplate] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("editor");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  
  const [ytFields, setYtFields] = useState({ video_url: "", video_thumbnail: "", video_titulo: "", video_descricao: "" });
  const [promoFields, setPromoFields] = useState({ preco_original: "150", preco_promo: "100", data_limite: "" });
  const [novidadesImageUrl, setNovidadesImageUrl] = useState("");
  const [novidadesUploading, setNovidadesUploading] = useState(false);
  const novidadesFileInputRef = useRef<HTMLInputElement>(null);
  
  const [emailSending, setEmailSending] = useState(false);
  const [emailSelectedUserIds, setEmailSelectedUserIds] = useState<Set<string>>(new Set());
  const [emailSelectAll, setEmailSelectAll] = useState(false);
  const [emailUserSearch, setEmailUserSearch] = useState("");
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [emailProgress, setEmailProgress] = useState<EmailProgress>({ current: 0, total: 0, results: [], done: false, sent: 0, errors: 0 });

  useEffect(() => {
    fetchAdminData("list_users", session).then(data => setUsers(data?.users || [])).catch(() => {});
  }, []);

  const filteredUsers = useMemo(() => {
    return users.filter(u =>
      !emailUserSearch ||
      u.username?.toLowerCase().includes(emailUserSearch.toLowerCase()) ||
      u.email?.toLowerCase().includes(emailUserSearch.toLowerCase())
    );
  }, [users, emailUserSearch]);

  const rebuildYoutubeTemplate = (fields: typeof ytFields) => {
    let body = YOUTUBE_EMAIL_HTML;
    let subject = YOUTUBE_EMAIL_SUBJECT;
    if (fields.video_titulo) { body = body.replace(/\{video_titulo\}/gi, fields.video_titulo); subject = subject.replace(/\{video_titulo\}/gi, fields.video_titulo); }
    if (fields.video_url) body = body.replace(/\{video_url\}/gi, fields.video_url);
    if (fields.video_thumbnail) body = body.replace(/\{video_thumbnail\}/gi, fields.video_thumbnail);
    if (fields.video_descricao) body = body.replace(/\{video_descricao\}/gi, fields.video_descricao);
    setEmailBody(body);
    setEmailSubject(subject);
  };

  const rebuildPromoTemplate = (fields: typeof promoFields) => {
    let body = PROMO_EMAIL_HTML;
    let subject = PROMO_EMAIL_SUBJECT;
    if (fields.preco_original) { body = body.replace(/\{preco_original\}/gi, fields.preco_original); subject = subject.replace(/\{preco_original\}/gi, fields.preco_original); }
    if (fields.preco_promo) { body = body.replace(/\{preco_promo\}/gi, fields.preco_promo); subject = subject.replace(/\{preco_promo\}/gi, fields.preco_promo); }
    if (fields.data_limite) { body = body.replace(/\{data_limite\}/gi, fields.data_limite); subject = subject.replace(/\{data_limite\}/gi, fields.data_limite); }
    const economia = (Number(fields.preco_original) - Number(fields.preco_promo));
    if (!isNaN(economia)) body = body.replace(/\{economia\}/gi, String(economia));
    setEmailBody(body);
    setEmailSubject(subject);
  };

  const rebuildNovidadesTemplate = (imageUrl: string) => {
    let body = NOVIDADES_EMAIL_HTML;
    if (imageUrl) body = body.replace(/\{imagem_destaque\}/gi, imageUrl);
    setEmailBody(body);
    setEmailSubject(NOVIDADES_EMAIL_SUBJECT);
  };

  const handleNovidadesImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast({ title: "Apenas imagens", variant: "destructive" }); return; }
    setNovidadesUploading(true);
    try {
      let processedFile = file;
      if (file.size > 1024 * 1024) processedFile = await compressImage(file);
      const path = `email-images/${Date.now()}_${processedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error } = await supabase.storage.from("support-attachments").upload(path, processedFile, { upsert: true });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from("support-attachments").getPublicUrl(path);
      setNovidadesImageUrl(urlData.publicUrl);
      rebuildNovidadesTemplate(urlData.publicUrl);
      toast({ title: "Imagem enviada!" });
    } catch (err: any) {
      toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
    } finally {
      setNovidadesUploading(false);
      if (novidadesFileInputRef.current) novidadesFileInputRef.current.value = "";
    }
  };

  const handleTemplateClick = (templateId: string) => {
    setEmailActiveTemplate(templateId);
    switch (templateId) {
      case "affiliates":
        setEmailSubject(AFFILIATE_EMAIL_SUBJECT);
        setEmailBody(AFFILIATE_EMAIL_HTML);
        break;
      case "youtube":
        setYtFields({ video_url: "", video_thumbnail: "", video_titulo: "", video_descricao: "" });
        setEmailSubject(YOUTUBE_EMAIL_SUBJECT);
        setEmailBody(YOUTUBE_EMAIL_HTML);
        break;
      case "novidades":
        setNovidadesImageUrl("");
        setEmailSubject(NOVIDADES_EMAIL_SUBJECT);
        setEmailBody(NOVIDADES_EMAIL_HTML);
        break;
      case "afiliados_update":
        setEmailSubject(AFILIADOS_UPDATE_EMAIL_SUBJECT);
        setEmailBody(AFILIADOS_UPDATE_EMAIL_HTML);
        break;
      case "promo":
        setPromoFields({ preco_original: "150", preco_promo: "100", data_limite: "" });
        rebuildPromoTemplate({ preco_original: "150", preco_promo: "100", data_limite: "" });
        break;
      case "recovery": {
        let body = RECOVERY_EMAIL_HTML.replace(/\{link_recovery\}/gi, "https://nexus-pro.online/recovery");
        setEmailSubject(RECOVERY_EMAIL_SUBJECT);
        setEmailBody(body);
        const bannedNotSent = users.filter(u => u.banned && !u.recovery_email_sent_at);
        if (bannedNotSent.length > 0) {
          setEmailSelectedUserIds(new Set(bannedNotSent.map(u => u.id)));
          setEmailSelectAll(false);
        }
        break;
      }
      case "manutencao":
        setEmailSubject(MANUTENCAO_EMAIL_SUBJECT);
        setEmailBody(MANUTENCAO_EMAIL_HTML);
        break;
    }
    toast({ title: "Template aplicado" });
  };

  const startEmailSend = async () => {
    if (!emailSubject.trim() || !emailBody.trim()) return;
    setEmailSending(true);
    setEmailProgress({ current: 0, total: 0, results: [], done: false, sent: 0, errors: 0 });
    setShowProgressModal(true);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email-marketing`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "",
          },
          body: JSON.stringify({ subject: emailSubject, html_body: emailBody, user_ids: emailSelectedUserIds.size > 0 ? Array.from(emailSelectedUserIds) : undefined, template_type: emailActiveTemplate || undefined }),
        }
      );

      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Erro no envio"); }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Stream indisponível");
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.done) setEmailProgress((prev) => ({ ...prev, done: true, sent: event.sent, errors: event.errors }));
            else setEmailProgress((prev) => ({ ...prev, current: event.current, total: event.total, results: [...prev.results, { username: event.username, email: event.email, status: event.status, error: event.error }] }));
          } catch {}
        }
      }
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setEmailSending(false);
    }
  };

  const colorMap: Record<string, string> = {
    blue: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    rose: "bg-rose-500/10 text-rose-600 border-rose-500/20",
    emerald: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    orange: "bg-orange-500/10 text-orange-600 border-orange-500/20",
    purple: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-black tracking-tight">Campanhas de Email</h2>
          <p className="text-muted-foreground text-sm font-medium">Crie e envie notificações em massa com templates profissionais.</p>
        </div>
        <div className="flex items-center gap-3 bg-card border border-border/50 p-2 rounded-xl shadow-sm">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Users className="w-4 h-4 text-primary" />
          </div>
          <div className="flex flex-col mr-4">
            <span className="text-xs font-black uppercase tracking-widest leading-none">{users.length}</span>
            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Base Total</span>
          </div>
          <div className="h-8 w-px bg-border/50" />
          <div className="flex flex-col ml-2">
            <span className="text-xs font-black text-emerald-600 uppercase tracking-widest leading-none">{users.filter(u => !u.banned).length}</span>
            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Ativos</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sidebar: Recipients & Templates */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-border/50 shadow-sm overflow-hidden">
            <CardHeader className="bg-muted/30 border-b border-border/40 py-4">
              <CardTitle className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                <Users className="w-3.5 h-3.5" /> 1. Destinatários
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button 
                  variant={emailSelectAll ? "default" : "outline"} 
                  size="sm" 
                  className="h-8 text-[10px] font-black uppercase tracking-widest flex-1"
                  onClick={() => {
                    setEmailSelectAll(true);
                    setEmailSelectedUserIds(new Set(users.map(u => u.id)));
                  }}
                >
                  Todos
                </Button>
                <Button 
                  variant={!emailSelectAll && emailSelectedUserIds.size === users.filter(u => !u.banned).length ? "default" : "outline"} 
                  size="sm" 
                  className="h-8 text-[10px] font-black uppercase tracking-widest flex-1"
                  onClick={() => {
                    setEmailSelectAll(false);
                    setEmailSelectedUserIds(new Set(users.filter(u => !u.banned).map(u => u.id)));
                  }}
                >
                  Ativos
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 text-[10px] font-black uppercase tracking-widest"
                  onClick={() => {
                    setEmailSelectAll(false);
                    setEmailSelectedUserIds(new Set());
                  }}
                >
                  Limpar
                </Button>
              </div>

              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input 
                  placeholder="Filtrar usuários..." 
                  value={emailUserSearch}
                  onChange={(e) => setEmailUserSearch(e.target.value)}
                  className="h-9 pl-8 text-xs border-border/60"
                />
              </div>

              <ScrollArea className="h-[200px] border border-border/40 rounded-xl bg-muted/10 p-2">
                <div className="space-y-1">
                  {filteredUsers.map(u => (
                    <label key={u.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-background border border-transparent hover:border-border/40 transition-all cursor-pointer group">
                      <Checkbox 
                        checked={emailSelectedUserIds.has(u.id)}
                        onCheckedChange={(v) => {
                          const next = new Set(emailSelectedUserIds);
                          if (v) next.add(u.id); else next.delete(u.id);
                          setEmailSelectedUserIds(next);
                          setEmailSelectAll(false);
                        }}
                        className="h-3.5 w-3.5"
                      />
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-[11px] font-bold truncate">{u.username || "—"}</span>
                        <span className="text-[9px] text-muted-foreground truncate">{u.email}</span>
                      </div>
                      {u.banned && <Lock className="w-3 h-3 text-rose-500 opacity-40" />}
                    </label>
                  ))}
                </div>
              </ScrollArea>
              
              <div className="p-3 bg-primary/5 rounded-xl border border-primary/10">
                <p className="text-[10px] font-black uppercase text-primary tracking-widest text-center">
                  {emailSelectedUserIds.size > 0 ? `${emailSelectedUserIds.size} selecionados` : "Ninguém selecionado"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/50 shadow-sm overflow-hidden">
            <CardHeader className="bg-muted/30 border-b border-border/40 py-4">
              <CardTitle className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                <LayoutGrid className="w-3.5 h-3.5" /> 2. Template
              </CardTitle>
            </CardHeader>
            <CardContent className="p-2">
              <div className="grid grid-cols-1 gap-1">
                {TEMPLATES.map(tpl => (
                  <button
                    key={tpl.id}
                    onClick={() => handleTemplateClick(tpl.id)}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-xl border border-transparent transition-all text-left group",
                      emailActiveTemplate === tpl.id 
                        ? "bg-primary/5 border-primary/20 shadow-sm" 
                        : "hover:bg-muted/50"
                    )}
                  >
                    <div className={cn("p-2 rounded-lg border group-hover:scale-110 transition-transform", colorMap[tpl.color])}>
                      <tpl.icon className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className={cn("text-[11px] font-black uppercase tracking-widest", emailActiveTemplate === tpl.id ? "text-primary" : "text-foreground")}>{tpl.label}</span>
                      <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-60 truncate">{tpl.desc}</span>
                    </div>
                    {emailActiveTemplate === tpl.id && <ChevronRight className="w-3 h-3 ml-auto text-primary" />}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content: Editor & Preview */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border/50 shadow-sm overflow-hidden min-h-[600px] flex flex-col">
            <CardHeader className="bg-muted/30 border-b border-border/40 py-2 px-4 flex flex-row items-center justify-between space-y-0">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-auto">
                <TabsList className="bg-background/50 h-9 p-1 border border-border/40">
                  <TabsTrigger value="editor" className="text-[10px] font-black uppercase tracking-widest h-7 px-4">Editor</TabsTrigger>
                  <TabsTrigger value="preview" className="text-[10px] font-black uppercase tracking-widest h-7 px-4">Preview</TabsTrigger>
                </TabsList>
              </Tabs>
              
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-[9px] font-black bg-emerald-500/5 text-emerald-600 border-emerald-500/20">HTML V2</Badge>
              </div>
            </CardHeader>
             <CardContent className="p-0 flex-1 flex flex-col">
              <Tabs value={activeTab} className="flex-1 flex flex-col">
                <TabsContent value="editor" className="m-0 flex-1 flex flex-col p-0">
                  {/* Subject field - only in editor */}
                  <div className="p-6 border-b border-border/40 bg-muted/5 space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1 flex items-center justify-between">
                        Assunto do Email
                        <div className="flex gap-1">
                          {["{nome}", "{link_afiliado}"].map(v => (
                            <button key={v} onClick={() => setEmailSubject(prev => prev + v)} className="text-[8px] px-1 hover:text-primary transition-colors">{v}</button>
                          ))}
                        </div>
                      </label>
                      <Input 
                        value={emailSubject} 
                        onChange={(e) => setEmailSubject(e.target.value)} 
                        placeholder="Assunto da campanha..." 
                        className="h-11 border-border/60 font-bold focus-visible:ring-primary/20"
                      />
                    </div>
                  </div>
                  <Textarea 
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Cole aqui seu código HTML ou escolha um template..."
                    className="flex-1 min-h-[400px] rounded-none border-0 font-mono text-xs p-6 focus-visible:ring-0 bg-transparent resize-none leading-relaxed"
                  />
                </TabsContent>
                <TabsContent value="preview" className="m-0 flex-1 flex flex-col">
                  {/* Preview toolbar */}
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/30 bg-muted/20">
                    <div className="flex items-center gap-1 bg-background border border-border/40 rounded-lg p-0.5">
                      {([
                        { id: "desktop" as const, icon: Monitor, label: "Desktop", w: "600px" },
                        { id: "tablet" as const, icon: Tablet, label: "Tablet", w: "480px" },
                        { id: "mobile" as const, icon: Smartphone, label: "Mobile", w: "375px" },
                      ]).map(d => (
                        <TooltipProvider key={d.id}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                onClick={() => setPreviewDevice(d.id)}
                                className={cn(
                                  "p-1.5 rounded-md transition-all",
                                  previewDevice === d.id 
                                    ? "bg-primary text-primary-foreground shadow-sm" 
                                    : "text-muted-foreground hover:text-foreground"
                                )}
                              >
                                <d.icon className="w-3.5 h-3.5" />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom" className="text-[10px]">{d.label} ({d.w})</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      ))}
                    </div>
                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">
                      {previewDevice === "desktop" ? "600px" : previewDevice === "tablet" ? "480px" : "375px"}
                    </span>
                  </div>

                  {/* Email client simulation */}
                  <div className="flex-1 bg-muted/30 p-4 md:p-6 overflow-auto flex justify-center">
                    <div 
                      className={cn(
                        "transition-all duration-300 ease-out flex flex-col h-fit shadow-xl shadow-black/5",
                        previewDevice === "desktop" ? "w-full max-w-[600px]" : previewDevice === "tablet" ? "w-full max-w-[480px]" : "w-full max-w-[375px]"
                      )}
                    >
                      {/* Simulated email client header */}
                      <div className="bg-white dark:bg-zinc-800 rounded-t-xl border border-b-0 border-zinc-200 dark:border-zinc-700">
                        {/* Top bar with dots */}
                        <div className="flex items-center gap-1.5 px-3 py-2 border-b border-zinc-100 dark:border-zinc-700">
                          <div className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                          <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                          <span className="ml-2 text-[9px] text-zinc-400 font-medium">Inbox — Nexus Pro</span>
                        </div>
                        {/* Email metadata */}
                        <div className="px-4 py-3 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-[13px] font-bold text-zinc-900 dark:text-zinc-100 leading-snug flex-1">
                              {(emailSubject || "Sem assunto")
                                .replace(/\{nome\}/gi, "João Silva")
                                .replace(/\{link_afiliado\}/gi, "https://nexus-pro.online/?ref=ABC123")}
                            </h3>
                            <Star className="w-4 h-4 text-zinc-300 dark:text-zinc-600 shrink-0 mt-0.5" />
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                              <Zap className="w-4 h-4 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100">Nexus Pro</span>
                                <span className="text-[9px] text-zinc-400">&lt;no-reply@nexxus-pro.online&gt;</span>
                              </div>
                              <span className="text-[9px] text-zinc-400">para mim ▾</span>
                            </div>
                            <div className="flex items-center gap-1 text-zinc-400 shrink-0">
                              <Clock className="w-3 h-3" />
                              <span className="text-[8px] font-medium">agora</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Email body iframe */}
                      <div className="bg-white dark:bg-zinc-800 border-x border-zinc-200 dark:border-zinc-700 overflow-hidden">
                        <iframe
                          title="Email Preview"
                          srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:0;overflow-x:hidden;width:100%!important;-webkit-text-size-adjust:100%}img{max-width:100%!important;height:auto!important}table{max-width:100%!important}</style></head><body>${emailBody
                            .replace(/\{nome\}/gi, "João Silva")
                            .replace(/\{email\}/gi, "joao@exemplo.com")
                            .replace(/\{link_afiliado\}/gi, "https://nexus-pro.online/?ref=ABC123")
                            .replace(/\{video_url\}/gi, ytFields.video_url || "https://youtu.be/exemplo")
                            .replace(/\{video_thumbnail\}/gi, ytFields.video_thumbnail || "https://img.youtube.com/vi/exemplo/maxresdefault.jpg")
                            .replace(/\{video_titulo\}/gi, ytFields.video_titulo || "Título do Vídeo")
                            .replace(/\{video_descricao\}/gi, ytFields.video_descricao || "Descrição do vídeo aqui...")
                            .replace(/\{imagem_destaque\}/gi, novidadesImageUrl || "https://placehold.co/540x300/10b981/ffffff?text=Banner+Campanha")
                            .replace(/\{preco_original\}/gi, promoFields.preco_original || "150")
                            .replace(/\{preco_promo\}/gi, promoFields.preco_promo || "100")
                            .replace(/\{data_limite\}/gi, promoFields.data_limite || "XX/XX às XX:XX")
                            .replace(/\{economia\}/gi, String((Number(promoFields.preco_original) - Number(promoFields.preco_promo)) || 50))}</body></html>`}
                          className="w-full border-0 block"
                          style={{ minHeight: "600px" }}
                          sandbox="allow-popups allow-popups-to-escape-sandbox"
                          onLoad={(e) => {
                            const iframe = e.target as HTMLIFrameElement;
                            try {
                              const h = iframe.contentDocument?.body?.scrollHeight;
                              if (h && h > 100) iframe.style.height = `${h + 20}px`;
                            } catch {}
                          }}
                        />
                      </div>

                      {/* Simulated email client footer */}
                      <div className="bg-zinc-50 dark:bg-zinc-800 rounded-b-xl border border-t-0 border-zinc-200 dark:border-zinc-700 px-4 py-2.5 flex items-center gap-3">
                        <button className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700">
                          <Reply className="w-3.5 h-3.5" /> Responder
                        </button>
                        <button className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors px-2.5 py-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700">
                          <Forward className="w-3.5 h-3.5" /> Encaminhar
                        </button>
                        <div className="flex-1" />
                        <button className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-700">
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
            <div className="p-4 border-t border-border/40 bg-muted/10 flex items-center justify-between">
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase tracking-widest bg-background border border-border/40" onClick={() => setEmailBody("")}>
                  <Trash2 className="w-3 h-3 mr-1.5 text-rose-500" /> Limpar
                </Button>
                <div className="h-8 w-px bg-border/40 mx-1" />
                <div className="flex flex-wrap gap-1.5">
                  {["{nome}", "{email}", "{link_afiliado}"].map(v => (
                    <Button key={v} variant="ghost" size="sm" className="h-8 text-[9px] font-mono font-bold bg-background border border-border/40" onClick={() => setEmailBody(prev => prev + v)}>
                      {v}
                    </Button>
                  ))}
                </div>
              </div>
              <Button 
                onClick={startEmailSend} 
                disabled={!emailSubject.trim() || !emailBody.trim() || emailSending || emailSelectedUserIds.size === 0}
                className="h-10 px-8 font-black uppercase tracking-widest text-[10px] shadow-lg shadow-primary/20"
              >
                {emailSending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                Disparar Campanha
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Progress Modal */}
      <Dialog open={showProgressModal} onOpenChange={(v) => { if (emailProgress.done) setShowProgressModal(v); }}>
        <DialogContent className="sm:max-w-md border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-black tracking-tight">
              {emailProgress.done ? <CheckCircle className="w-6 h-6 text-emerald-500" /> : <Loader2 className="w-6 h-6 animate-spin text-primary" />}
              {emailProgress.done ? "Envio Concluído" : "Disparando Emails"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                <span>Progresso Real</span>
                <span>{Math.round(emailProgress.total > 0 ? (emailProgress.current / emailProgress.total) * 100 : 0)}%</span>
              </div>
              <Progress value={emailProgress.total > 0 ? (emailProgress.current / emailProgress.total) * 100 : 0} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-3 text-center">
                <p className="text-[10px] font-bold text-emerald-600 uppercase mb-1">Entregues</p>
                <p className="text-xl font-black text-emerald-700">{emailProgress.sent}</p>
              </div>
              <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-3 text-center">
                <p className="text-[10px] font-bold text-rose-600 uppercase mb-1">Erros</p>
                <p className="text-xl font-black text-rose-700">{emailProgress.errors}</p>
              </div>
            </div>

            <ScrollArea className="h-[200px] border border-border/40 rounded-xl p-2 bg-muted/20">
              <div className="space-y-1">
                {emailProgress.results.map((r, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-card border border-border/40 text-[11px] font-medium">
                    {r.status === "sent" ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> : <XCircle className="w-3.5 h-3.5 text-rose-500" />}
                    <span className="flex-1 truncate">{r.email}</span>
                    <span className={cn("text-[9px] font-black uppercase", r.status === "sent" ? "text-emerald-600" : "text-rose-600")}>
                      {r.status === "sent" ? "Ok" : "Erro"}
                    </span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
          <DialogFooter>
            <Button 
              className="w-full h-11 font-black uppercase tracking-widest text-[10px]" 
              onClick={() => { setShowProgressModal(false); }}
              disabled={!emailProgress.done}
            >
              {emailProgress.done ? "Fechar Relatório" : "Disparando..."}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminEmailMarketingTab;