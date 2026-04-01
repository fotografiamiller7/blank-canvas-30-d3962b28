import { useState, useEffect, useMemo } from "react";
import { 
  Key, Plus, Power, Trash2, MessageSquare, MessageCircle, Clock, 
  ArrowUpDown, ArrowUp, ArrowDown, Search, Filter, MoreHorizontal,
  CheckCircle2, XCircle, AlertCircle, ShieldCheck, ShieldAlert,
  Zap, Package, Shield, Info, Copy, Check, Loader2, Users, RefreshCw
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { 
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger 
} from "@/components/ui/tooltip";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { AdminKey, AdminUser } from "./types";
import { formatDate, isExpired, fetchAdminData } from "./adminUtils";

const AdminKeysTab = () => {
  const { session } = useAuth();
  const [keys, setKeys] = useState<AdminKey[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "expired">("all");
  
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createUserId, setCreateUserId] = useState("");
  const [createType, setCreateType] = useState<"pro" | "test" | "basic" | "pack">("pro");
  const [createCreditLimit, setCreateCreditLimit] = useState("50");
  const [creating, setCreating] = useState(false);
  
  const [sortField, setSortField] = useState<"created_at" | "command_count" | "type">("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("desc"); }
  };

  const SortIcon = ({ field }: { field: typeof sortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDir === "asc" ? <ArrowUp className="w-3 h-3 ml-1 text-primary" /> : <ArrowDown className="w-3 h-3 ml-1 text-primary" />;
  };

  const stats = useMemo(() => {
    const total = keys.length;
    const active = keys.filter(k => !isExpired(k.expires_at)).length;
    const expired = total - active;
    const pro = keys.filter(k => k.type === "pro").length;
    const pack = keys.filter(k => k.type === "pack").length;
    
    return { total, active, expired, pro, pack };
  }, [keys]);

  const filteredKeys = useMemo(() => {
    return keys.filter(k => {
      const searchStr = `${k.key} ${k.username} ${k.user_id}`.toLowerCase();
      const matchesSearch = searchStr.includes(searchTerm.toLowerCase());
      const matchesType = typeFilter === "all" || k.type === typeFilter;
      const expired = isExpired(k.expires_at);
      const matchesStatus = statusFilter === "all" || (statusFilter === "active" && !expired) || (statusFilter === "expired" && expired);
      
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [keys, searchTerm, typeFilter, statusFilter]);

  const sortedKeys = useMemo(() => {
    return [...filteredKeys].sort((a, b) => {
      let cmp = 0;
      if (sortField === "created_at") {
        cmp = new Date(a.created_at || "").getTime() - new Date(b.created_at || "").getTime();
      } else if (sortField === "command_count") {
        cmp = (a.command_count || 0) - (b.command_count || 0);
      } else if (sortField === "type") {
        cmp = (a.type || "").localeCompare(b.type || "");
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredKeys, sortField, sortDir]);

  const fetchKeys = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminData("list_keys", session);
      setKeys(data?.keys || []);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchKeys(); }, []);

  useEffect(() => {
    if (createDialogOpen && users.length === 0) {
      fetchAdminData("list_users", session).then(data => setUsers(data?.users || [])).catch(() => {});
    }
  }, [createDialogOpen]);

  const toggleKeyStatus = async (keyId: string) => {
    try {
      const { error } = await supabase.functions.invoke("admin-data", { body: { action: "toggle_key_status", value: { key_id: keyId } } });
      if (error) throw error;
      toast({ title: "Sucesso", description: "Status da chave alterado" });
      fetchKeys();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const deleteKey = async (keyId: string) => {
    try {
      const { error } = await supabase.functions.invoke("admin-data", { body: { action: "delete_key", value: { key_id: keyId } } });
      if (error) throw error;
      toast({ title: "Sucesso", description: "Chave excluída" });
      fetchKeys();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const openWhatsApp = (k: AdminKey, messageText: string) => {
    if (!k.phone) {
      toast({ title: "Sem telefone", description: "Este usuário não possui telefone cadastrado.", variant: "destructive" });
      return;
    }
    const phone = k.phone.replace(/\D/g, "");
    const url = `https://wa.me/${phone.startsWith("55") ? phone : "55" + phone}?text=${encodeURIComponent(messageText)}`;
    window.open(url, "_blank");
  };

  const sendFeedback = (k: AdminKey) => {
    const firstName = (k.username || "Usuário").split(" ")[0];
    const msg = `Olá ${firstName} tudo bem? Vi aqui que você já utilizou o token da nossa extensão Nexxus PRO, gostaria de deixar um feedback de como foi sua experiência? Sua opinião é muito importante para nós!`;
    openWhatsApp(k, msg);
  };

  const sendSupport = (k: AdminKey) => {
    const firstName = (k.username || "Usuário").split(" ")[0];
    const msg = `Olá ${firstName} tudo bem?\n\nVi aqui que você gerou seu token de teste porém utilizou poucos créditos. Teve alguma dificuldade com a instalação ou ativação da extensão? Posso te ajudar em algo?`;
    openWhatsApp(k, msg);
  };

  const sendRetest = (k: AdminKey) => {
    const firstName = (k.username || "Usuário").split(" ")[0];
    const msg = `Olá ${firstName}, vi que você resgatou seu token de teste mas não chegou a utilizar nenhum crédito. Isso geralmente acontece por alguma dificuldade técnica.\n\nGostaria de ganhar um novo teste gratuito para conhecer nossa ferramenta com calma?`;
    openWhatsApp(k, msg);
  };

  const sendCommunity = (k: AdminKey) => {
    const firstName = (k.username || "Usuário").split(" ")[0];
    const msg = `Olá ${firstName}! Convido você a participar do nosso grupo oficial de suporte e novidades no WhatsApp: https://chat.whatsapp.com/EL2QrCvwXHTKdtUzFCwMHM\n\nLá você fica por dentro de tudo em primeira mão!`;
    openWhatsApp(k, msg);
  };

  const createKey = async () => {
    if (!createUserId || !createType) return;
    setCreating(true);
    try {
      const valuePayload: Record<string, any> = { user_id: createUserId, type: createType };
      if (createType === "pack") valuePayload.credit_limit = Number(createCreditLimit) || 50;
      const { data, error } = await supabase.functions.invoke("admin-data", { body: { action: "create_key", value: valuePayload } });
      if (error) throw error;
      const notifMsg = data.notification_sent ? "Notificação enviada via WhatsApp ✅" : "Usuário sem WhatsApp verificado";
      toast({ title: "Chave criada!", description: `${data.key} — ${notifMsg}` });
      setCreateDialogOpen(false);
      setCreateUserId("");
      setCreateType("pro");
      setCreateCreditLimit("50");
      fetchKeys();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast({ title: "Copiada", description: "Chave copiada para a área de transferência." });
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total", value: stats.total, icon: Key, color: "blue" },
          { label: "Ativas", value: stats.active, icon: ShieldCheck, color: "emerald" },
          { label: "Expiradas", value: stats.expired, icon: Clock, color: "rose" },
          { label: "Chaves PRO", value: stats.pro, icon: Zap, color: "purple" },
          { label: "Chaves Pack", value: stats.pack, icon: Package, color: "orange" },
        ].map((stat, idx) => (
          <Card key={idx} className="border-border/50 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg border", 
                  stat.color === "blue" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
                  stat.color === "emerald" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                  stat.color === "rose" ? "bg-rose-500/10 text-rose-600 border-rose-500/20" :
                  stat.color === "purple" ? "bg-purple-500/10 text-purple-600 border-purple-500/20" :
                  "bg-orange-500/10 text-orange-600 border-orange-500/20"
                )}>
                  <stat.icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{stat.label}</p>
                  <h3 className="text-xl font-black tracking-tight">{stat.value}</h3>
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
              placeholder="Buscar por chave ou usuário..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-10 border-border/50 focus-visible:ring-primary/20"
            />
          </div>
          <div className="hidden lg:flex items-center gap-1.5 p-1 bg-muted/50 rounded-lg">
            {(["all", "pro", "test", "pack", "basic"] as const).map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-all",
                  typeFilter === type 
                    ? "bg-background text-primary shadow-sm" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {type === "all" ? "Todas" : type.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
           <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
            <SelectTrigger className="h-10 w-[140px] text-xs font-bold uppercase tracking-widest">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos Status</SelectItem>
              <SelectItem value="active">Ativas</SelectItem>
              <SelectItem value="expired">Expiradas</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => setCreateDialogOpen(true)} size="sm" className="h-10 font-bold uppercase tracking-widest text-[10px]">
            <Plus className="w-3.5 h-3.5 mr-2" /> Criar Chave
          </Button>
        </div>
      </div>

      {/* Table Card */}
      <Card className="border-border/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 pl-6">Chave</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 cursor-pointer" onClick={() => toggleSort("type")}>
                  Tipo <SortIcon field="type" />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center">Status</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center cursor-pointer" onClick={() => toggleSort("command_count")}>
                  Uso de Créditos <SortIcon field="command_count" />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 hidden md:table-cell">Usuário</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 hidden md:table-cell cursor-pointer" onClick={() => toggleSort("created_at")}>
                  Criada em <SortIcon field="created_at" />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-right pr-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                      <TableCell className="pl-6"><div className="flex gap-2"><div className="h-4 w-32 bg-muted animate-pulse rounded" /><div className="h-4 w-4 bg-muted animate-pulse rounded" /></div></TableCell>
                      <TableCell><div className="h-6 w-16 bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-6 w-20 mx-auto bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-6 w-32 mx-auto bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-4 w-24 bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell><div className="h-4 w-24 bg-muted animate-pulse rounded" /></TableCell>
                      <TableCell className="pr-6"><div className="h-8 w-8 ml-auto bg-muted animate-pulse rounded" /></TableCell>
                    </TableRow>
                  ))
                ) : sortedKeys.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <Key className="w-12 h-12 mb-4 opacity-10" />
                        <p className="font-semibold">Nenhuma chave encontrada</p>
                        <p className="text-sm">Tente ajustar seus filtros de busca.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedKeys.map((k) => {
                    const expired = isExpired(k.expires_at);
                    const isActive = !k.expires_at || !expired;
                    const usagePercent = k.credit_limit ? Math.min(100, (k.command_count / k.credit_limit) * 100) : 0;
                    
                    return (
                      <motion.tr
                        key={k.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={cn(
                          "group transition-colors border-border/40",
                          expired ? "opacity-60 bg-muted/5" : "hover:bg-muted/30"
                        )}
                      >
                        <TableCell className="pl-6">
                          <div className="flex items-center gap-2 group/key">
                            <code className="text-xs font-mono font-bold bg-muted/50 px-2 py-1 rounded border border-border/50">{k.key}</code>
                            <button onClick={() => copyKey(k.key)} className="opacity-0 group-hover/key:opacity-100 transition-opacity p-1 hover:bg-muted rounded text-muted-foreground">
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={k.type === "pro" ? "default" : "outline"} className={cn(
                            "text-[10px] font-black uppercase tracking-widest h-6 px-2",
                            k.type === "pro" ? "bg-primary/90" : "bg-muted/30"
                          )}>
                            {k.type === "test" ? "Teste" : k.type === "pack" ? "Pacote" : k.type.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {expired ? (
                            <Badge variant="destructive" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2">
                              <XCircle className="w-3 h-3" /> Expirada
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-emerald-500/50 text-emerald-600 bg-emerald-500/5">
                              <CheckCircle2 className="w-3 h-3" /> Ativa
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1.5 w-32 mx-auto">
                            <div className="flex justify-between text-[10px] font-black uppercase tracking-tighter text-muted-foreground">
                              <span>{k.command_count} cmd</span>
                              <span>{k.credit_limit ? `${k.credit_limit} total` : "Vitalício"}</span>
                            </div>
                            {k.credit_limit ? (
                              <Progress value={usagePercent} className={cn(
                                "h-1.5",
                                usagePercent > 90 ? "[&>div]:bg-rose-500" : usagePercent > 70 ? "[&>div]:bg-orange-500" : ""
                              )} />
                            ) : (
                              <div className="h-1.5 w-full bg-primary/20 rounded-full" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold tracking-tight">{k.username || "—"}</span>
                            <span className="text-[10px] text-muted-foreground truncate max-w-[120px]">{k.user_id}</span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium">{formatDate(k.created_at || "")}</span>
                            {k.expires_at && (
                              <span className={cn(
                                "text-[10px] font-black uppercase tracking-tighter",
                                expired ? "text-rose-500" : "text-emerald-600"
                              )}>
                                Expira em: {formatDate(k.expires_at)}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-muted">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                              <DropdownMenuLabel>Ações da Chave</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => copyKey(k.key)}>
                                <Copy className="w-4 h-4 mr-2" /> Copiar Chave
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {k.phone && (
                                <>
                                  <DropdownMenuItem onClick={() => sendFeedback(k)}>
                                    <MessageCircle className="w-4 h-4 mr-2" /> Feedback
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => sendSupport(k)}>
                                    <MessageSquare className="w-4 h-4 mr-2" /> Suporte
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => sendRetest(k)}>
                                    <RefreshCw className="w-4 h-4 mr-2" /> Reteste
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => sendCommunity(k)}>
                                    <Users className="w-4 h-4 mr-2" /> Comunidade
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                </>
                              )}
                              <DropdownMenuItem onClick={() => toggleKeyStatus(k.id)}>
                                <Power className="w-4 h-4 mr-2" /> {isActive ? "Desativar Chave" : "Ativar Chave"}
                              </DropdownMenuItem>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:text-destructive">
                                    <Trash2 className="w-4 h-4 mr-2" /> Excluir permanentemente
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Excluir chave permanentemente?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      A chave <code className="font-bold text-foreground">{k.key}</code> será removida do banco de dados e o usuário perderá o acesso imediatamente.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => deleteKey(k.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                      Excluir Definitivamente
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </motion.tr>
                    );
                  })
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Create Key Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-black tracking-tight">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Plus className="w-5 h-5 text-primary" />
              </div>
              Nova Chave
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Selecione o Usuário</label>
              <Select value={createUserId} onValueChange={setCreateUserId}>
                <SelectTrigger className="h-11 border-border/60">
                  <SelectValue placeholder="Selecione um usuário para vincular" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      <div className="flex flex-col">
                        <span className="font-bold text-sm">{u.username || "—"}</span>
                        <span className="text-[10px] text-muted-foreground">{u.email}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Plano da Chave</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "pro", label: "PRO (Vitalício)", icon: Zap },
                  { id: "test", label: "Teste (50 Créditos)", icon: Clock },
                  { id: "pack", label: "Pacote (Créditos)", icon: Package },
                  { id: "basic", label: "Premium (Basic)", icon: Shield },
                ].map((plan) => (
                  <button
                    key={plan.id}
                    onClick={() => setCreateType(plan.id as any)}
                    className={cn(
                      "flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all text-center gap-2",
                      createType === plan.id 
                        ? "bg-primary/5 border-primary text-primary shadow-sm" 
                        : "bg-card border-border/40 text-muted-foreground hover:border-border/80 hover:bg-muted/30"
                    )}
                  >
                    <plan.icon className={cn("w-5 h-5", createType === plan.id ? "text-primary" : "text-muted-foreground")} />
                    <span className="text-[10px] font-black uppercase tracking-tight">{plan.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {createType === "pack" && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-1.5"
              >
                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Limite de Créditos</label>
                <div className="relative">
                  <Input 
                    type="number" 
                    value={createCreditLimit} 
                    onChange={(e) => setCreateCreditLimit(e.target.value)} 
                    placeholder="50" 
                    className="h-11 border-border/60 pl-10" 
                  />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 p-1.5 bg-muted rounded">
                    <Info className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                </div>
              </motion.div>
            )}

            <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl flex items-start gap-3">
              <div className="mt-1">
                <div className="w-4 h-4 rounded-full bg-primary/20 flex items-center justify-center">
                  <Check className="w-2.5 h-2.5 text-primary" />
                </div>
              </div>
              <div className="text-xs text-primary/80 font-medium leading-relaxed">
                Ao criar, o usuário receberá uma notificação automática via WhatsApp caso tenha um número verificado.
              </div>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost" className="font-bold uppercase tracking-widest text-[10px]">Cancelar</Button></DialogClose>
            <Button onClick={createKey} disabled={creating || !createUserId} className="h-11 font-bold uppercase tracking-widest text-[10px]">
              {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />} 
              Gerar Chave de Acesso
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminKeysTab;