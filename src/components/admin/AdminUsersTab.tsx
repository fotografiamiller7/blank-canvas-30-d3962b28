import { useState, useRef, useEffect, useMemo } from "react";
import { 
  Megaphone, Send, Paperclip, X, Loader2, CheckCircle, XCircle, 
  ShieldX, ShieldCheck, AlertTriangle, ArrowUpDown, ArrowUp, ArrowDown, 
  MessageCircle, Search, Filter, MoreHorizontal, User, Mail, Phone,
  Calendar, ExternalLink, Ban, Unlock, ShieldAlert, Users, UserCheck, 
  UserMinus, UserX, Copy, Check, Key
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { AdminUser, BulkProgress } from "./types";
import { formatDate, fetchAdminData } from "./adminUtils";
import { compressImage, getFileCategory, getMaxFileSize } from "@/lib/imageCompression";

const AdminUsersTab = () => {
  const { session } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "banned" | "suspicious">("all");
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  
  const [bulkMessageOpen, setBulkMessageOpen] = useState(false);
  const [bulkMessage, setBulkMessage] = useState("");
  const [bulkTemplateName, setBulkTemplateName] = useState("");
  const [bulkMediaUrl, setBulkMediaUrl] = useState("");
  const [bulkMediaType, setBulkMediaType] = useState<string>("image");
  const [bulkSending, setBulkSending] = useState(false);
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [bulkFilePreview, setBulkFilePreview] = useState<string | null>(null);
  const bulkFileInputRef = useRef<HTMLInputElement>(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<BulkProgress>({ current: 0, total: 0, results: [], done: false, sent: 0, errors: 0 });
  const [banningAll, setBanningAll] = useState(false);
  const [sortField, setSortField] = useState<"status" | "keys_test" | "keys_pro" | "keys_pack" | "created_at">("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("desc"); }
  };

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDir === "asc" ? <ArrowUp className="w-3 h-3 ml-1 text-primary" /> : <ArrowDown className="w-3 h-3 ml-1 text-primary" />;
  };

  const getStatusWeight = (u: AdminUser) => u.banned ? 0 : u.reward_blocked ? 1 : 2;

  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const searchStr = `${u.username} ${u.email} ${u.phone} ${u.affiliate_code}`.toLowerCase();
      const matchesSearch = searchStr.includes(searchTerm.toLowerCase());
      const matchesStatus = 
        statusFilter === "all" || 
        (statusFilter === "active" && !u.banned && !u.reward_blocked) ||
        (statusFilter === "banned" && u.banned) ||
        (statusFilter === "suspicious" && u.reward_blocked);
      
      return matchesSearch && matchesStatus;
    });
  }, [users, searchTerm, statusFilter]);

  const sortedUsers = useMemo(() => {
    return [...filteredUsers].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "status": cmp = getStatusWeight(a) - getStatusWeight(b); break;
        case "keys_test": cmp = a.keys_test - b.keys_test; break;
        case "keys_pro": cmp = a.keys_pro - b.keys_pro; break;
        case "keys_pack": cmp = a.keys_pack - b.keys_pack; break;
        case "created_at": cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime(); break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredUsers, sortField, sortDir]);

  const stats = useMemo(() => ({
    total: users.length,
    active: users.filter(u => !u.banned && !u.reward_blocked).length,
    banned: users.filter(u => u.banned).length,
    suspicious: users.filter(u => u.reward_blocked).length,
  }), [users]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminData("list_users", session);
      setUsers(data?.users || []);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const toggleUserSelection = (id: string) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleAllUsers = () => {
    if (selectedUserIds.size === filteredUsers.length) setSelectedUserIds(new Set());
    else setSelectedUserIds(new Set(filteredUsers.map((u) => u.id)));
  };

  const selectAllNonBanned = () => {
    const nonBannedIds = filteredUsers.filter((u) => !u.banned).map((u) => u.id);
    setSelectedUserIds(new Set(nonBannedIds));
  };

  const insertVariable = (variable: string) => setBulkMessage((prev) => prev + variable);

  const handleBanAllSuspicious = async () => {
    setBanningAll(true);
    try {
      const data = await fetchAdminData("ban_suspicious_users", session);
      toast({
        title: "Banimento concluído",
        description: `${data.banned_count} usuários banidos, ${data.purged_count} tokens fraudulentos removidos.`,
      });
      fetchUsers();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setBanningAll(false);
    }
  };

  const handleToggleBan = async (userId: string, currentlyBanned: boolean) => {
    try {
      await fetchAdminData("toggle_user_ban", session, { user_id: userId, banned: !currentlyBanned });
      toast({ title: currentlyBanned ? "Usuário desbanido" : "Usuário banido" });
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, banned: !currentlyBanned } : u));
      if (selectedUser?.id === userId) setSelectedUser(prev => prev ? { ...prev, banned: !currentlyBanned } : null);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const trackWhatsAppClick = async (userId: string) => {
    try {
      await fetchAdminData("track_whatsapp_link_sent", session, { user_id: userId });
      setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, whatsapp_support_link_sent_at: new Date().toISOString() } : u));
    } catch {}
  };

  const handleBulkFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const category = getFileCategory(file.type);
    const maxSize = getMaxFileSize(category);
    let processedFile = file;
    if (category === "image") { try { processedFile = await compressImage(file); } catch {} }
    if (processedFile.size > maxSize) {
      toast({ title: "Arquivo muito grande", description: `Máximo: ${Math.round(maxSize / 1024 / 1024)}MB`, variant: "destructive" });
      return;
    }
    setBulkFile(processedFile);
    setBulkFilePreview(category === "image" ? URL.createObjectURL(processedFile) : null);
  };

  const removeBulkFile = () => {
    setBulkFile(null);
    if (bulkFilePreview) { URL.revokeObjectURL(bulkFilePreview); setBulkFilePreview(null); }
    if (bulkFileInputRef.current) bulkFileInputRef.current.value = "";
  };

  const startBulkSend = async () => {
    if (!bulkTemplateName.trim() || !session) return;
    setBulkSending(true);
    setBulkMessageOpen(false);
    setShowProgressModal(true);
    setBulkProgress({ current: 0, total: 0, results: [], done: false, sent: 0, errors: 0 });

    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL || "https://iuvzpvhaxlrbwaitizci.supabase.co"}/functions/v1/send-bulk-notification`;
      const payload: Record<string, any> = {
        message: bulkMessage,
        template_name: bulkTemplateName.trim(),
        user_ids: selectedUserIds.size > 0 ? Array.from(selectedUserIds) : undefined,
      };
      if (bulkMediaUrl.trim()) {
        payload.media_url = bulkMediaUrl.trim();
        payload.media_type = bulkMediaType || "image";
      }

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok || !response.body) throw new Error(await response.text() || "Falha ao iniciar envio");

      const reader = response.body.getReader();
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
            if (event.done) {
              setBulkProgress((prev) => ({ ...prev, done: true, sent: event.sent, errors: event.errors }));
            } else {
              setBulkProgress((prev) => ({ ...prev, current: event.current, total: event.total, results: [...prev.results, { username: event.username, status: event.status, error: event.error }] }));
            }
          } catch {}
        }
      }
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setBulkSending(false);
    }
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copiado", description: `${label} copiado para a área de transferência.` });
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total de Usuários", value: stats.total, icon: Users, color: "blue" },
          { label: "Usuários Ativos", value: stats.active, icon: UserCheck, color: "emerald" },
          { label: "Suspeitos", value: stats.suspicious, icon: ShieldAlert, color: "orange" },
          { label: "Banidos", value: stats.banned, icon: UserX, color: "rose" },
        ].map((stat, idx) => (
          <Card key={idx} className="border-border/50 shadow-sm overflow-hidden group">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">{stat.label}</p>
                  <h3 className="text-2xl font-black tracking-tight">{stat.value}</h3>
                </div>
                <div className={cn("p-2.5 rounded-xl border", 
                  stat.color === "blue" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                  stat.color === "emerald" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                  stat.color === "orange" ? "bg-orange-500/10 text-orange-600 border-orange-500/20" :
                  "bg-rose-500/10 text-rose-600 border-rose-500/20"
                )}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-card border border-border/50 p-4 rounded-xl shadow-sm">
        <div className="flex flex-1 items-center gap-3 w-full">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar por nome, email, código..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-10 border-border/50 focus-visible:ring-primary/20"
            />
          </div>
          <div className="hidden lg:flex items-center gap-1.5 p-1 bg-muted/50 rounded-lg">
            {(["all", "active", "suspicious", "banned"] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-all",
                  statusFilter === status 
                    ? "bg-background text-primary shadow-sm" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {status === "all" ? "Todos" : status === "active" ? "Ativos" : status === "suspicious" ? "Suspeitos" : "Banidos"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm" className="h-10 font-bold uppercase tracking-widest text-[10px]" disabled={banningAll}>
                {banningAll ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> : <Ban className="w-3.5 h-3.5 mr-2" />} 
                Banir Suspeitos
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirmar Banimento em Massa</AlertDialogTitle>
                <AlertDialogDescription>
                  Isso irá banir todos os usuários com o status <strong>Suspeito</strong> e purgar recompensas fraudulentas. Esta ação é irreversível.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleBanAllSuspicious} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Confirmar Banimento
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button onClick={() => setBulkMessageOpen(true)} size="sm" className="h-10 font-bold uppercase tracking-widest text-[10px]">
            <Megaphone className="w-3.5 h-3.5 mr-2" /> Notificar WhatsApp
          </Button>
        </div>
      </div>

      {/* Table Card */}
      <Card className="border-border/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 pl-6">
                  <Checkbox 
                    checked={filteredUsers.length > 0 && selectedUserIds.size === filteredUsers.length} 
                    onCheckedChange={toggleAllUsers} 
                  />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12">Usuário</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 hidden md:table-cell cursor-pointer" onClick={() => toggleSort("created_at")}>
                  Cadastro <SortIcon field="created_at" />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center">Créditos (T/P/PK)</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center">Saldo</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center">Status</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-right pr-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                      <TableCell className="pl-6"><Skeleton className="h-4 w-4" /></TableCell>
                      <TableCell><div className="flex gap-3"><Skeleton className="h-10 w-10 rounded-full" /><div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-48" /></div></div></TableCell>
                      <TableCell colSpan={4}><Skeleton className="h-10 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : sortedUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <UserMinus className="w-12 h-12 mb-4 opacity-10" />
                        <p className="font-semibold">Nenhum usuário encontrado</p>
                        <p className="text-sm">Tente ajustar seus filtros de busca.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedUsers.map((u) => (
                    <motion.tr
                      key={u.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className={cn(
                        "group transition-colors border-border/40",
                        u.banned ? "bg-rose-500/[0.02]" : "hover:bg-muted/30"
                      )}
                    >
                      <TableCell className="pl-6">
                        <Checkbox 
                          checked={selectedUserIds.has(u.id)} 
                          onCheckedChange={() => toggleUserSelection(u.id)} 
                        />
                      </TableCell>
                      <TableCell>
                        <div 
                          className="flex items-center gap-3 cursor-pointer group/user"
                          onClick={() => setSelectedUser(u)}
                        >
                          <Avatar className="h-10 w-10 border border-border/50 transition-transform group-hover/user:scale-105">
                            <AvatarFallback className="bg-primary/5 text-primary font-bold">
                              {getInitials(u.username || u.email)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="font-bold text-sm tracking-tight group-hover/user:text-primary transition-colors">{u.username || "—"}</span>
                            <span className="text-xs text-muted-foreground truncate max-w-[200px]">{u.email}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">{formatDate(u.created_at)}</span>
                          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">
                            {u.last_login_at ? `Último acesso: ${formatDate(u.last_login_at)}` : "Nunca acessou"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge variant="outline" className="h-6 w-8 justify-center text-[10px] font-bold bg-muted/30">{u.keys_test}</Badge>
                            </TooltipTrigger>
                            <TooltipContent>Chaves Teste</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge className="h-6 w-8 justify-center text-[10px] font-bold bg-primary/90">{u.keys_pro}</Badge>
                            </TooltipTrigger>
                            <TooltipContent>Chaves PRO</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Badge variant="secondary" className="h-6 w-8 justify-center text-[10px] font-bold">{u.keys_pack}</Badge>
                            </TooltipTrigger>
                            <TooltipContent>Chaves Pack</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-xs font-bold text-emerald-600">
                          {u.commission_balance !== undefined ? `R$ ${u.commission_balance.toFixed(2)}` : "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        {u.banned ? (
                          <Badge variant="destructive" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 shadow-sm shadow-rose-500/10">
                            <Ban className="w-3 h-3" /> Banido
                          </Badge>
                        ) : u.reward_blocked ? (
                          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-orange-500/50 text-orange-600 bg-orange-500/5">
                            <ShieldAlert className="w-3 h-3" /> Suspeito
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-emerald-500/50 text-emerald-600 bg-emerald-500/5">
                            <CheckCircle className="w-3 h-3" /> Ativo
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel>Ações</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setSelectedUser(u)}>
                              <User className="w-4 h-4 mr-2" /> Ver Detalhes
                            </DropdownMenuItem>
                            {u.phone && (
                              <DropdownMenuItem 
                                onClick={() => {
                                  window.open(`https://wa.me/${u.phone?.replace(/\D/g, "")}`, "_blank");
                                  trackWhatsAppClick(u.id);
                                }}
                              >
                                <MessageCircle className="w-4 h-4 mr-2" /> WhatsApp
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className={u.banned ? "text-emerald-600 focus:text-emerald-600" : "text-destructive focus:text-destructive"}
                              onClick={() => handleToggleBan(u.id, u.banned)}
                            >
                              {u.banned ? <Unlock className="w-4 h-4 mr-2" /> : <Ban className="w-4 h-4 mr-2" />}
                              {u.banned ? "Desbanir" : "Banir Usuário"}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* User Details Dialog */}
      <Dialog open={!!selectedUser} onOpenChange={(v) => !v && setSelectedUser(null)}>
        <DialogContent className="sm:max-w-2xl p-0 overflow-hidden border-border/50">
          {selectedUser && (
            <div className="flex flex-col">
              <div className="h-32 bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b border-border/50 relative">
                <div className="absolute -bottom-10 left-8">
                  <Avatar className="h-24 w-24 border-4 border-background shadow-xl">
                    <AvatarFallback className="bg-primary/5 text-primary text-2xl font-black">
                      {getInitials(selectedUser.username || selectedUser.email)}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <div className="absolute top-4 right-4 flex gap-2">
                  <Badge className={cn("h-7 px-3 uppercase font-black tracking-widest text-[10px]", 
                    selectedUser.banned ? "bg-rose-500 text-white" : 
                    selectedUser.reward_blocked ? "bg-orange-500 text-white" : 
                    selectedUser.is_admin ? "bg-blue-600 text-white" :
                    "bg-emerald-500 text-white"
                  )}>
                    {selectedUser.banned ? "Banido" : selectedUser.reward_blocked ? "Suspeito" : selectedUser.is_admin ? "Administrador" : "Ativo"}
                  </Badge>
                </div>
              </div>

              <div className="pt-12 px-8 pb-8 space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black tracking-tight">{selectedUser.username || "—"}</h2>
                    <p className="text-muted-foreground flex items-center gap-1.5 text-sm font-medium">
                      <Mail className="w-3.5 h-3.5" /> {selectedUser.email}
                      <button onClick={() => copyToClipboard(selectedUser.email, "Email")} className="p-1 hover:bg-muted rounded text-muted-foreground/50 hover:text-primary transition-colors">
                        <Copy className="w-3 h-3" />
                      </button>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {selectedUser.phone && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-9 font-bold"
                        onClick={() => window.open(`https://wa.me/${selectedUser.phone?.replace(/\D/g, "")}`, "_blank")}
                      >
                        <MessageCircle className="w-4 h-4 mr-2 text-emerald-500" /> WhatsApp
                      </Button>
                    )}
                    <Button 
                      size="sm" 
                      variant={selectedUser.banned ? "outline" : "destructive"} 
                      className="h-9 font-bold"
                      onClick={() => handleToggleBan(selectedUser.id, selectedUser.banned)}
                    >
                      {selectedUser.banned ? <Unlock className="w-4 h-4 mr-2" /> : <Ban className="w-4 h-4 mr-2" />}
                      {selectedUser.banned ? "Desbanir" : "Banir"}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                        <User className="w-3 h-3" /> Informações do Perfil
                      </h4>
                      <div className="bg-muted/30 border border-border/40 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Telefone</span>
                          <span className="text-sm font-bold">{selectedUser.phone || "—"}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Cód. Afiliado</span>
                          <span className="text-sm font-mono font-black text-primary">{selectedUser.affiliate_code || "—"}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Cadastro</span>
                          <span className="text-sm font-bold">{formatDate(selectedUser.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                        <ShieldAlert className="w-3 h-3" /> Segurança & Status
                      </h4>
                      <div className="bg-muted/30 border border-border/40 rounded-xl p-4 space-y-4">
                        {selectedUser.banned ? (
                          <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase text-rose-600 tracking-wider">Motivo do Banimento</span>
                            <p className="text-sm font-medium bg-rose-500/5 border border-rose-500/10 rounded-lg p-2.5">{selectedUser.banned_reason || "Não especificado"}</p>
                          </div>
                        ) : selectedUser.reward_blocked ? (
                          <div className="space-y-1">
                            <span className="text-[10px] font-black uppercase text-orange-600 tracking-wider">Motivo da Suspeita</span>
                            <p className="text-sm font-medium bg-orange-500/5 border border-orange-500/10 rounded-lg p-2.5">{selectedUser.suspicion_reason || "Não especificado"}</p>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3 p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl">
                            <CheckCircle className="w-5 h-5 text-emerald-600" />
                            <div>
                              <p className="text-xs font-bold text-emerald-800 uppercase">Conta Verificada</p>
                              <p className="text-[10px] text-emerald-600/70 font-medium">Nenhuma restrição encontrada no perfil.</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                        <Megaphone className="w-3 h-3" /> Afiliados & Ganhos
                      </h4>
                      <div className="bg-muted/30 border border-border/40 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Saldo Disponível</span>
                          <span className="text-sm font-bold text-emerald-600">R$ {selectedUser.commission_balance?.toFixed(2) || "0,00"}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Total Ganho</span>
                          <span className="text-sm font-bold text-emerald-600/70">R$ {selectedUser.total_earned_commissions?.toFixed(2) || "0,00"}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Total Sacado</span>
                          <span className="text-sm font-bold text-rose-600/70">R$ {selectedUser.total_withdrawn_commissions?.toFixed(2) || "0,00"}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                        <Key className="w-3 h-3" /> Créditos & Ativos
                      </h4>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-muted/30 border border-border/40 rounded-xl p-3 text-center">
                          <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Teste</p>
                          <p className="text-xl font-black">{selectedUser.keys_test}</p>
                        </div>
                        <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 text-center">
                          <p className="text-[10px] font-bold text-primary uppercase mb-1">PRO</p>
                          <p className="text-xl font-black text-primary">{selectedUser.keys_pro}</p>
                        </div>
                        <div className="bg-muted/30 border border-border/40 rounded-xl p-3 text-center">
                          <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Pack</p>
                          <p className="text-xl font-black">{selectedUser.keys_pack}</p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                        <ExternalLink className="w-3 h-3" /> Histórico de Envios
                      </h4>
                      <div className="bg-muted/30 border border-border/40 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">WhatsApp Suporte</span>
                          <span className="font-bold">{selectedUser.whatsapp_support_link_sent_at ? formatDate(selectedUser.whatsapp_support_link_sent_at) : "Nunca"}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Notificação Afiliado</span>
                          <span className="font-bold">{selectedUser.affiliate_email_sent_at ? formatDate(selectedUser.affiliate_email_sent_at) : "Nunca"}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Email de Recuperação</span>
                          <span className="font-bold">{selectedUser.recovery_email_sent_at ? formatDate(selectedUser.recovery_email_sent_at) : "Nunca"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bulk Message Dialog */}
      <Dialog open={bulkMessageOpen} onOpenChange={(v) => { setBulkMessageOpen(v); if (!v) removeBulkFile(); }}>
        <DialogContent className="sm:max-w-xl border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-black tracking-tight">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Megaphone className="w-5 h-5 text-primary" />
              </div>
              Notificação WhatsApp
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Nome do Template *</label>
                <Input value={bulkTemplateName} onChange={(e) => setBulkTemplateName(e.target.value)} placeholder="ex: notificacao_promo" className="h-10 border-border/60" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Mídia URL (opcional)</label>
                <Input value={bulkMediaUrl} onChange={(e) => setBulkMediaUrl(e.target.value)} placeholder="https://..." className="h-10 border-border/60" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Mensagem / Parâmetros</label>
                <div className="flex gap-1.5">
                  <Button variant="ghost" size="sm" className="h-6 text-[10px] font-black uppercase bg-primary/5 hover:bg-primary/10 text-primary px-2" onClick={() => insertVariable("{nome}")}>+ Nome</Button>
                  <Button variant="ghost" size="sm" className="h-6 text-[10px] font-black uppercase bg-primary/5 hover:bg-primary/10 text-primary px-2" onClick={() => insertVariable("{link_afiliado}")}>+ Link</Button>
                </div>
              </div>
              <Textarea 
                value={bulkMessage} 
                onChange={(e) => setBulkMessage(e.target.value)} 
                placeholder="Use {{1}}, {{2}}... para corresponder ao seu template da Meta." 
                className="min-h-[120px] border-border/60 resize-none focus-visible:ring-primary/20"
              />
            </div>

            <div className="p-4 bg-muted/50 rounded-xl border border-border/50 flex items-start gap-3">
              <div className="mt-1">
                <div className="w-4 h-4 rounded-full bg-primary/20 flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-primary" />
                </div>
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">
                Você enviará para <span className="font-black text-foreground">{selectedUserIds.size > 0 ? `${selectedUserIds.size} selecionados` : "Todos (com WhatsApp)"}</span>. 
                O sistema aplicará um delay inteligente para evitar bloqueios.
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <DialogClose asChild><Button variant="ghost" className="font-bold uppercase tracking-widest text-[10px]">Cancelar</Button></DialogClose>
            <Button onClick={startBulkSend} disabled={!bulkTemplateName.trim() || bulkSending} className="h-10 font-bold uppercase tracking-widest text-[10px]">
              {bulkSending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />} 
              Iniciar Envio
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Progress Dialog */}
      <Dialog open={showProgressModal} onOpenChange={(v) => { if (bulkProgress.done) setShowProgressModal(v); }}>
        <DialogContent className="sm:max-w-md border-border/50">
          <DialogHeader>
            <DialogTitle className="text-xl font-black tracking-tight">Status do Envio</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                <span>Progresso</span>
                <span>{Math.round(bulkProgress.total > 0 ? (bulkProgress.current / bulkProgress.total) * 100 : 0)}%</span>
              </div>
              <Progress value={bulkProgress.total > 0 ? (bulkProgress.current / bulkProgress.total) * 100 : 0} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-3 text-center">
                <p className="text-[10px] font-bold text-emerald-600 uppercase mb-1">Sucesso</p>
                <p className="text-xl font-black text-emerald-700">{bulkProgress.sent}</p>
              </div>
              <div className="bg-rose-500/5 border border-rose-500/10 rounded-xl p-3 text-center">
                <p className="text-[10px] font-bold text-rose-600 uppercase mb-1">Falhas</p>
                <p className="text-xl font-black text-rose-700">{bulkProgress.errors}</p>
              </div>
            </div>

            <ScrollArea className="h-[200px] border border-border/40 rounded-xl p-2 bg-muted/20">
              <div className="space-y-1">
                {bulkProgress.results.map((r, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-card border border-border/40 text-[11px] font-medium">
                    {r.status === "sent" ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> : <XCircle className="w-3.5 h-3.5 text-rose-500" />}
                    <span className="flex-1 truncate">{r.username}</span>
                    <span className={cn("text-[9px] font-black uppercase", r.status === "sent" ? "text-emerald-600" : "text-rose-600")}>
                      {r.status === "sent" ? "Enviado" : "Erro"}
                    </span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
          <DialogFooter>
            <Button 
              className="w-full h-10 font-bold uppercase tracking-widest text-[10px]" 
              onClick={() => { setShowProgressModal(false); setBulkMessage(""); }}
              disabled={!bulkProgress.done}
            >
              {bulkProgress.done ? "Concluído" : "Processando..."}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsersTab;