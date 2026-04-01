import { useState, useEffect, useMemo } from "react";
import { 
  DollarSign, CheckCircle, XCircle, Clock, Wallet, User, 
  Mail, Calendar, ArrowRight, CheckCircle2, AlertCircle,
  Copy, Check, MoreHorizontal, ExternalLink, MessageCircle
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { AdminWithdrawal } from "./types";
import { formatDate, fetchAdminData } from "./adminUtils";

const AdminWithdrawalsTab = () => {
  const { session } = useAuth();
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawal[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const fetchWithdrawals = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminData("list_withdrawals", session);
      setWithdrawals(data?.withdrawals || []);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWithdrawals(); }, []);

  const stats = useMemo(() => {
    const pending = withdrawals.filter(w => w.status === "pending").length;
    const pendingAmount = withdrawals.filter(w => w.status === "pending").reduce((s, w) => s + Number(w.amount), 0);
    const paid = withdrawals.filter(w => w.status === "paid").reduce((s, w) => s + Number(w.amount), 0);
    const rejectedCount = withdrawals.filter(w => w.status === "rejected").length;
    
    return { pending, pendingAmount, paid, rejectedCount };
  }, [withdrawals]);

  const updateWithdrawal = async (id: string, status: string, reason?: string) => {
    try {
      await supabase.functions.invoke("admin-data", { 
        body: { 
          action: "update_withdrawal", 
          value: { withdrawal_id: id, status, rejection_reason: reason } 
        } 
      });
      toast({ 
        title: status === "approved" ? "Aprovado!" : status === "paid" ? "Pagamento Realizado!" : "Solicitação Rejeitada",
        description: status === "paid" ? "O saque foi marcado como pago com sucesso." : undefined
      });
      fetchWithdrawals();
      setRejectId(null);
      setRejectionReason("");
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const copyPix = (key: string) => {
    navigator.clipboard.writeText(key);
    toast({ title: "PIX Copiado", description: "Chave PIX copiada para a área de transferência." });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return (
          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-emerald-500/50 text-emerald-600 bg-emerald-500/5">
            <CheckCircle2 className="w-3 h-3" /> Pago
          </Badge>
        );
      case "approved":
        return (
          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-blue-500/50 text-blue-600 bg-blue-500/5">
            <CheckCircle className="w-3 h-3" /> Aprovado
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-rose-500/50 text-rose-600 bg-rose-500/5">
            <XCircle className="w-3 h-3" /> Rejeitado
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-orange-500/50 text-orange-600 bg-orange-500/5">
            <Clock className="w-3 h-3" /> Pendente
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Pendente de Pagamento", value: `R$ ${stats.pendingAmount.toFixed(2)}`, sub: `${stats.pending} solicitações`, icon: Clock, color: "orange" },
          { label: "Total Pago (Histórico)", value: `R$ ${stats.paid.toFixed(2)}`, sub: "Saques concluídos", icon: DollarSign, color: "emerald" },
          { label: "Solicitações Rejeitadas", value: stats.rejectedCount, sub: "Registros de recusa", icon: XCircle, color: "rose" },
        ].map((stat, idx) => (
          <Card key={idx} className="border-border/50 shadow-sm overflow-hidden group">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">{stat.label}</p>
                  <h3 className="text-2xl font-black tracking-tight">{stat.value}</h3>
                  <p className="text-[10px] text-muted-foreground font-medium mt-1">{stat.sub}</p>
                </div>
                <div className={cn("p-2.5 rounded-xl border", 
                  stat.color === "orange" ? "bg-orange-500/10 text-orange-600 border-orange-500/20" :
                  stat.color === "emerald" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                  "bg-rose-500/10 text-rose-600 border-rose-500/20"
                )}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table Card */}
      <Card className="border-border/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 pl-6">Beneficiário</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12">Valor</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 hidden md:table-cell">Chave PIX</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center">Status</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center">Fluxo</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-right pr-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence>
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                      <TableCell className="pl-6"><div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-48" /></div></TableCell>
                      <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24 mx-auto" /></TableCell>
                      <TableCell className="pr-6"><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : withdrawals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <Wallet className="w-12 h-12 mb-4 opacity-10" />
                        <p className="font-semibold">Nenhuma solicitação de saque</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  withdrawals.map((w) => (
                    <motion.tr
                      key={w.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="group transition-colors border-border/40 hover:bg-muted/30"
                    >
                      <TableCell className="pl-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-sm tracking-tight">{w.username || "—"}</span>
                          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter truncate max-w-[150px]">{w.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-black text-sm tabular-nums text-foreground">
                          R$ {Number(w.amount).toFixed(2)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-2 group/pix">
                          <code className="text-[10px] font-mono font-black text-muted-foreground bg-muted px-2 py-1 rounded border border-border/50 max-w-[180px] truncate">
                            {w.pix_key}
                          </code>
                          <button onClick={() => copyPix(w.pix_key)} className="opacity-0 group-hover/pix:opacity-100 p-1 hover:bg-muted rounded transition-opacity">
                            <Copy className="w-3 h-3 text-muted-foreground" />
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                          {getStatusBadge(w.status)}
                          {w.status === "rejected" && w.rejection_reason && (
                            <span className="text-[9px] text-rose-600 font-bold uppercase max-w-[100px] truncate" title={w.rejection_reason}>
                              Motivo: {w.rejection_reason}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <div className={cn("w-2 h-2 rounded-full", w.status === "pending" || w.status === "approved" || w.status === "paid" ? "bg-emerald-500" : "bg-muted")} />
                          <div className={cn("w-4 h-0.5", w.status === "approved" || w.status === "paid" ? "bg-emerald-500" : "bg-muted")} />
                          <div className={cn("w-2 h-2 rounded-full", w.status === "approved" || w.status === "paid" ? "bg-emerald-500" : "bg-muted")} />
                          <div className={cn("w-4 h-0.5", w.status === "paid" ? "bg-emerald-500" : "bg-muted")} />
                          <div className={cn("w-2 h-2 rounded-full", w.status === "paid" ? "bg-emerald-500" : "bg-muted")} />
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-2">
                          {w.status === "pending" && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="h-8 text-[10px] font-black uppercase tracking-widest border-emerald-500/50 text-emerald-600 hover:bg-emerald-500/5"
                              onClick={() => updateWithdrawal(w.id, "approved")}
                            >
                              <CheckCircle className="w-3 h-3 mr-1.5" /> Aprovar
                            </Button>
                          )}
                          
                          {(w.status === "pending" || w.status === "approved") && (
                            <Button 
                              size="sm" 
                              className="h-8 text-[10px] font-black uppercase tracking-widest bg-emerald-600 hover:bg-emerald-700"
                              onClick={() => updateWithdrawal(w.id, "paid")}
                            >
                              <DollarSign className="w-3 h-3 mr-1.5" /> Pagar
                            </Button>
                          )}

                          {w.status === "pending" && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 text-[10px] font-black uppercase tracking-widest text-rose-600 hover:bg-rose-500/5"
                              onClick={() => setRejectId(w.id)}
                            >
                              <XCircle className="w-3 h-3 mr-1.5" /> Rejeitar
                            </Button>
                          )}
                          
                          {w.status === "paid" && (
                            <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {formatDate(w.created_at)}
                            </div>
                          )}
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Rejection Modal */}
      <Dialog open={!!rejectId} onOpenChange={(v) => !v && setRejectId(null)}>
        <DialogContent className="sm:max-w-md border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-black tracking-tight text-rose-600">
              <div className="p-2 bg-rose-500/10 rounded-lg">
                <AlertCircle className="w-5 h-5 text-rose-600" />
              </div>
              Rejeitar Solicitação
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Motivo da Rejeição (opcional)</label>
              <Input 
                value={rejectionReason} 
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Ex: Dados PIX incorretos, suspeita de fraude..."
                className="h-11 border-border/60"
              />
            </div>
            <p className="text-xs text-muted-foreground italic px-1 leading-relaxed">
              O saldo retornará para a conta do usuário e ele poderá solicitar um novo saque corrigindo os dados.
            </p>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost" className="font-bold uppercase tracking-widest text-[10px]">Cancelar</Button></DialogClose>
            <Button 
              onClick={() => rejectId && updateWithdrawal(rejectId, "rejected", rejectionReason)}
              className="h-11 font-bold uppercase tracking-widest text-[10px] bg-rose-600 hover:bg-rose-700"
            >
              Confirmar Rejeição
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminWithdrawalsTab;