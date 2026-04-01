import { useState, useEffect, useMemo, Fragment } from "react";
import { 
  ChevronDown, ChevronRight, CheckCircle, Users, Link as LinkIcon, 
  TrendingUp, Search, User, Mail, Calendar, ExternalLink, Copy, Check
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Tooltip, TooltipTrigger, TooltipContent,
} from "@/components/ui/tooltip";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { AdminAffiliate } from "./types";
import { formatDate, fetchAdminData } from "./adminUtils";

const AdminAffiliatesTab = () => {
  const { session } = useAuth();
  const [affiliates, setAffiliates] = useState<AdminAffiliate[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedAffiliate, setExpandedAffiliate] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchAdminData("list_affiliates", session);
        setAffiliates(data?.affiliates || []);
      } catch (err: any) {
        toast({ title: "Erro", description: err.message, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = useMemo(() => {
    const total = affiliates.length;
    const referrals = affiliates.reduce((sum, a) => sum + a.referrals_count, 0);
    const avgReferrals = total > 0 ? (referrals / total).toFixed(1) : "0";
    
    return { total, referrals, avgReferrals };
  }, [affiliates]);

  const filteredAffiliates = useMemo(() => {
    if (!search.trim()) return affiliates;
    const q = search.toLowerCase();
    return affiliates.filter(a => 
      (a.username || "").toLowerCase().includes(q) || 
      a.email.toLowerCase().includes(q) || 
      a.affiliate_code.toLowerCase().includes(q)
    );
  }, [affiliates, search]);

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Copiado", description: "Código de afiliado copiado." });
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Total Afiliados", value: stats.total, icon: Users, color: "blue" },
          { label: "Total Indicações", value: stats.referrals, icon: LinkIcon, color: "emerald" },
          { label: "Média por Afiliado", value: stats.avgReferrals, icon: TrendingUp, color: "purple" },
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
                  "bg-purple-500/10 text-purple-600 border-purple-500/20"
                )}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="bg-card border border-border/50 p-4 rounded-xl shadow-sm">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por nome, email ou código..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 border-border/50 focus-visible:ring-primary/20"
          />
        </div>
      </div>

      {/* Table Card */}
      <Card className="border-border/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 pl-6"></TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12">Afiliado</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 hidden md:table-cell">Código</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-center">Indicações</TableHead>
                <TableHead className="text-[10px] uppercase font-black text-muted-foreground tracking-widest h-12 text-right pr-6">Status Notif.</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence mode="popLayout">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                      <TableCell className="pl-6"><Skeleton className="h-4 w-4" /></TableCell>
                      <TableCell><div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-48" /></div></TableCell>
                      <TableCell><Skeleton className="h-6 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-10 mx-auto" /></TableCell>
                      <TableCell className="pr-6"><Skeleton className="h-6 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredAffiliates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <Users className="w-12 h-12 mb-4 opacity-10" />
                        <p className="font-semibold">Nenhum afiliado encontrado</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAffiliates.map((a) => {
                    const isExp = expandedAffiliate === a.id;
                    return (
                      <Fragment key={a.id}>
                        <TableRow 
                          className={cn(
                            "group transition-colors border-border/40",
                            a.referrals_count > 0 ? "cursor-pointer hover:bg-muted/30" : ""
                          )} 
                          onClick={() => a.referrals_count > 0 && setExpandedAffiliate(isExp ? null : a.id)}
                        >
                          <TableCell className="pl-6 py-4">
                            {a.referrals_count > 0 && (
                              <div className={cn("transition-transform duration-200", isExp ? "rotate-90" : "")}>
                                <ChevronRight className="w-4 h-4 text-muted-foreground" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-bold text-sm tracking-tight">{a.username || "—"}</span>
                              <span className="text-xs text-muted-foreground truncate max-w-[200px]">{a.email}</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <div className="flex items-center gap-2 group/code">
                              <code className="text-[10px] font-mono font-black text-primary bg-primary/5 px-2 py-1 rounded border border-primary/10">
                                {a.affiliate_code}
                              </code>
                              <button onClick={(e) => { e.stopPropagation(); copyCode(a.affiliate_code); }} className="opacity-0 group-hover/code:opacity-100 p-1 hover:bg-muted rounded transition-opacity">
                                <Copy className="w-3 h-3 text-muted-foreground" />
                              </button>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={a.referrals_count > 0 ? "default" : "outline"} className={cn(
                              "text-[10px] font-black tracking-widest h-6 min-w-[32px] justify-center",
                              a.referrals_count > 0 ? "bg-emerald-500" : "bg-muted/30"
                            )}>
                              {a.referrals_count}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            {a.afiliados_update_email_sent_at && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge variant="outline" className="text-[10px] font-black uppercase tracking-widest h-6 gap-1.5 px-2 border-emerald-500/50 text-emerald-600 bg-emerald-500/5">
                                    <CheckCircle className="w-3 h-3" /> Enviado
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="text-xs">Atualizado em: {new Date(a.afiliados_update_email_sent_at).toLocaleDateString("pt-BR")}</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </TableCell>
                        </TableRow>
                        
                        <AnimatePresence initial={false}>
                          {isExp && (
                            <TableRow key={`expanded-${a.id}`} className="bg-muted/10 border-none hover:bg-muted/10">
                              <TableCell colSpan={5} className="p-0 border-none">
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.2, ease: "easeInOut" }}
                                  className="overflow-hidden"
                                >
                                  <div className="px-6 py-4 space-y-3 bg-muted/20 border-y border-border/30">
                                    <div className="flex items-center gap-2 mb-2">
                                      <div className="w-1.5 h-4 bg-primary/40 rounded-full" />
                                      <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Indicações deste Afiliado</span>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                      {a.referrals.map((r, idx) => (
                                        <div key={idx} className="flex flex-col p-3 bg-background border border-border/50 rounded-xl shadow-sm">
                                          <div className="flex items-center justify-between mb-1">
                                            <span className="font-bold text-xs truncate">{r.username || "—"}</span>
                                            <Calendar className="w-3 h-3 text-muted-foreground/40" />
                                          </div>
                                          <div className="flex flex-col">
                                            <span className="text-[10px] text-muted-foreground truncate">{r.email}</span>
                                            <span className="text-[9px] font-black uppercase text-muted-foreground/50 mt-1 tracking-tighter">
                                              Entrou em: {formatDate(r.created_at)}
                                            </span>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </motion.div>
                              </TableCell>
                            </TableRow>
                          )}
                        </AnimatePresence>
                      </Fragment>
                    );
                  })
                )}
              </AnimatePresence>
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
};

export default AdminAffiliatesTab;