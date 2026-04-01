import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ArrowUp, ArrowDown, ArrowUpDown, Search, Filter, 
  Banknote, CreditCard, TrendingUp, CheckCircle2, Clock, 
  XCircle, Receipt, ExternalLink, Calendar, MoreHorizontal,
  Wallet, CreditCard as CardIcon
} from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { AdminPayment } from "./types";
import { formatDate, fetchAdminData } from "./adminUtils";

type SortField = "username" | "amount" | "status" | "payment_method" | "created_at";
type SortDir = "asc" | "desc";

const SortIcon = ({ field, active, dir }: { field: string; active: string; dir: SortDir }) => {
  if (field !== active) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
  return dir === "asc" ? <ArrowUp className="w-3 h-3 ml-1 text-primary" /> : <ArrowDown className="w-3 h-3 ml-1 text-primary" />;
};

const AdminPaymentsTab = () => {
  const { session } = useAuth();
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [loading, setLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchAdminData("list_payments", session);
        setPayments(data?.payments || []);
      } catch (err: any) {
        toast({ title: "Erro", description: err.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const filtered = useMemo(() => {
    let list = [...payments];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        (p.username || "").toLowerCase().includes(q) ||
        p.user_id.toLowerCase().includes(q) ||
        (p.order_id || "").toLowerCase().includes(q)
      );
    }

    if (statusFilter !== "all") {
      list = list.filter(p => p.status === statusFilter);
    }

    if (methodFilter !== "all") {
      list = list.filter(p => p.payment_method === methodFilter);
    }

    list.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "username":
          cmp = (a.username || "").localeCompare(b.username || "");
          break;
        case "amount":
          cmp = Number(a.amount) - Number(b.amount);
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
        case "payment_method":
          cmp = a.payment_method.localeCompare(b.payment_method);
          break;
        case "created_at":
          cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [payments, search, statusFilter, methodFilter, sortField, sortDir]);

  const stats = useMemo(() => {
    const total = payments.length;
    const approvedTotal = payments.filter(p => p.status === "approved").reduce((s, p) => s + Number(p.amount), 0);
    const approvedCount = payments.filter(p => p.status === "approved").length;
    const pendingCount = payments.filter(p => p.status === "pending").length;
    const rejectedCount = payments.filter(p => p.status === "rejected" || p.status === "cancelled").length;
    
    return { total, approvedTotal, approvedCount, pendingCount, rejectedCount };
  }, [payments]);

  const statuses = useMemo(() => [...new Set(payments.map(p => p.status))], [payments]);
  const methods = useMemo(() => [...new Set(payments.map(p => p.payment_method))], [payments]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-emerald-500/50 text-emerald-600 bg-emerald-500/5">
            <CheckCircle2 className="w-3 h-3" /> Aprovado
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-orange-500/50 text-orange-600 bg-orange-500/5">
            <Clock className="w-3 h-3" /> Pendente
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-[10px] uppercase font-black tracking-widest h-6 gap-1 px-2 border-rose-500/50 text-rose-600 bg-rose-500/5">
            <XCircle className="w-3 h-3" /> {status === "rejected" ? "Rejeitado" : "Cancelado"}
          </Badge>
        );
    }
  };

  const getMethodIcon = (method: string) => {
    if (method.toLowerCase().includes("pix")) return <Wallet className="w-3 h-3 mr-1.5 text-emerald-500" />;
    if (method.toLowerCase().includes("credit")) return <CreditCard className="w-3 h-3 mr-1.5 text-blue-500" />;
    return <Banknote className="w-3 h-3 mr-1.5 text-muted-foreground" />;
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Receita Aprovada", value: `R$ ${stats.approvedTotal.toFixed(2)}`, sub: `${stats.approvedCount} pagamentos`, icon: TrendingUp, color: "emerald" },
          { label: "Total Recebido", value: stats.total, sub: "Registros totais", icon: Receipt, color: "blue" },
          { label: "Pendentes", value: stats.pendingCount, sub: "Aguardando confirmação", icon: Clock, color: "orange" },
          { label: "Falhas/Cancelados", value: stats.rejectedCount, sub: "Não concluídos", icon: XCircle, color: "rose" },
        ].map((stat, idx) => (
          <Card key={idx} className="border-border/50 shadow-sm overflow-hidden group">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">{stat.label}</p>
                  <h3 className="text-xl font-black tracking-tight">{stat.value}</h3>
                  <p className="text-[10px] text-muted-foreground font-medium mt-1">{stat.sub}</p>
                </div>
                <div className={cn("p-2.5 rounded-xl border", 
                  stat.color === "emerald" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" :
                  stat.color === "blue" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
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
              placeholder="Buscar por usuário, ID do pedido..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-10 border-border/50 focus-visible:ring-primary/20"
            />
          </div>
          <div className="hidden lg:flex items-center gap-1.5 p-1 bg-muted/50 rounded-lg">
            <button
              onClick={() => setStatusFilter("all")}
              className={cn(
                "px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-all",
                statusFilter === "all" ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Todos
            </button>
            {statuses.map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-all",
                  statusFilter === s ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {s === "approved" ? "Aprovados" : s === "pending" ? "Pendentes" : s}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Select value={methodFilter} onValueChange={setMethodFilter}>
            <SelectTrigger className="h-10 w-[160px] text-xs font-bold uppercase tracking-widest">
              <SelectValue placeholder="Método de Pagto" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos Métodos</SelectItem>
              {methods.map(m => (
                <SelectItem key={m} value={m}>{m.toUpperCase()}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table Card */}
      <Card className="border-border/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 pl-6 cursor-pointer" onClick={() => toggleSort("username")}>
                  Usuário <SortIcon field="username" active={sortField} dir={sortDir} />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 cursor-pointer" onClick={() => toggleSort("amount")}>
                  Valor <SortIcon field="amount" active={sortField} dir={sortDir} />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center cursor-pointer" onClick={() => toggleSort("status")}>
                  Status <SortIcon field="status" active={sortField} dir={sortDir} />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center hidden md:table-cell cursor-pointer" onClick={() => toggleSort("payment_method")}>
                  Método <SortIcon field="payment_method" active={sortField} dir={sortDir} />
                </TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 hidden md:table-cell">ID do Pedido</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-right pr-6 cursor-pointer" onClick={() => toggleSort("created_at")}>
                  Data <SortIcon field="created_at" active={sortField} dir={sortDir} />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                      <TableCell className="pl-6"><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-24 mx-auto" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell className="pr-6"><Skeleton className="h-4 w-32 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <CreditCard className="w-12 h-12 mb-4 opacity-10" />
                        <p className="font-semibold">Nenhum pagamento encontrado</p>
                        <p className="text-sm">Tente ajustar seus filtros de busca.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((p) => (
                    <motion.tr
                      key={p.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="group transition-colors border-border/40 hover:bg-muted/30"
                    >
                      <TableCell className="pl-6 py-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-sm tracking-tight">{p.username || "—"}</span>
                          <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter truncate max-w-[120px]">{p.user_id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-black text-sm tabular-nums text-foreground">
                          R$ {Number(p.amount).toFixed(2)}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        {getStatusBadge(p.status)}
                      </TableCell>
                      <TableCell className="text-center hidden md:table-cell">
                        <div className="flex items-center justify-center">
                          {getMethodIcon(p.payment_method)}
                          <span className="text-xs font-bold uppercase text-muted-foreground">{p.payment_method}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-1.5">
                          <code className="text-[10px] font-mono font-bold bg-muted px-1.5 py-0.5 rounded border border-border/50">
                            {p.order_id?.slice(0, 15) || "—"}
                          </code>
                          {p.order_id && (
                            <button className="text-muted-foreground/40 hover:text-primary transition-colors">
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex flex-col items-end">
                          <span className="text-xs font-bold text-muted-foreground">{formatDate(p.created_at)}</span>
                          <span className="text-[10px] text-muted-foreground/60 font-medium">há 2 horas</span>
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
    </div>
  );
};

export default AdminPaymentsTab;