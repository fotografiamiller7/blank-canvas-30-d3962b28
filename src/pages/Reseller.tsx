import { useState, useEffect, useCallback, lazy, Suspense, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useResellerSubscription, isResellerActive } from "@/hooks/useResellerSubscription";
import { useDashboardData } from "@/components/dashboard/useDashboardData";
import SEOHead from "@/components/SEOHead";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { toast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Store, ArrowLeft, Clock, CreditCard, Package, Timer, Crown, RefreshCw, Key, Copy, CheckCircle2, History, Pencil, Check, X, Power, PowerOff, User, Palette, Loader2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";

const PaymentModal = lazy(() => import("@/components/PaymentModal"));
const ResellerCustomizationTab = lazy(() => import("@/components/reseller/ResellerCustomizationTab"));

const Reseller = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: subscription, isLoading: subLoading } = useResellerSubscription(user?.id);
  const { data: dashData, isLoading: dataLoading } = useDashboardData(user?.id);

  const [activePackModal, setActivePackModal] = useState<{ credits?: number; price: number; tokenType?: string } | null>(null);
  const [renewModalOpen, setRenewModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("store");
  const [editingCustomer, setEditingCustomer] = useState<string | null>(null);
  const [customerNameInput, setCustomerNameInput] = useState("");
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const { data: myKeys = [], isLoading: loadingKeys, refetch: fetchMyKeys } = useQuery({
    queryKey: ["reseller-keys", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("keys")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id && activeTab === "keys",
  });

  const isActive = isResellerActive(subscription);

  // Redirect if not active reseller (after loading)
  useEffect(() => {
    if (!subLoading && !isActive) {
      toast({ title: "Acesso negado", description: "Você não possui uma assinatura de revendedor ativa.", variant: "destructive" });
      navigate("/dashboard");
    }
  }, [subLoading, isActive, navigate]);

  // Get discount percentage from app_settings
  const [discountPercent, setDiscountPercent] = useState(30);
  const [resellerPrice, setResellerPrice] = useState(50);

  useEffect(() => {
    const fetchSettings = async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("key, value")
        .in("key", ["reseller_discount_percentage", "reseller_monthly_price"]);
      if (data) {
        const discount = data.find(s => s.key === "reseller_discount_percentage");
        if (discount) setDiscountPercent(Number(discount.value));
        const price = data.find(s => s.key === "reseller_monthly_price");
        if (price) setResellerPrice(Number(price.value));
      }
    };
    fetchSettings();
  }, []);

  const packOptions = useMemo(() => {
    if (!dashData?.packOptions) return [];
    return dashData.packOptions.map(p => ({
      ...p,
      originalPrice: p.price,
      price: Math.round(p.price * (1 - discountPercent / 100) * 100) / 100,
    }));
  }, [dashData?.packOptions, discountPercent]);

  const timedOptions = useMemo(() => {
    if (!dashData?.timedOptions) return [];
    return dashData.timedOptions.map(t => ({
      ...t,
      originalPrice: t.price,
      price: Math.round(t.price * (1 - discountPercent / 100) * 100) / 100,
    }));
  }, [dashData?.timedOptions, discountPercent]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    navigate("/");
  }, [signOut, navigate]);

  const handlePaymentSuccess = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["dashboard-data"] });
    queryClient.invalidateQueries({ queryKey: ["reseller-subscription"] });
    queryClient.invalidateQueries({ queryKey: ["reseller-keys"] });
    setActivePackModal(null);
    setRenewModalOpen(false);
  }, [queryClient]);

  const handleRenewSuccess = useCallback(() => {
    supabase.functions.invoke("activate-reseller").then(() => {
      queryClient.invalidateQueries({ queryKey: ["reseller-subscription"] });
      toast({ title: "Assinatura renovada!", description: "Sua assinatura foi renovada por mais 30 dias." });
    });
    setRenewModalOpen(false);
  }, [queryClient]);

  const daysLeft = subscription ? Math.max(0, Math.ceil((new Date(subscription.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0;

  const formatDuration = (d: string) => {
    const val = parseInt(d);
    const unit = d.slice(-1);
    if (unit === "h") return `${val} hora${val > 1 ? "s" : ""}`;
    if (unit === "d") return `${val} dia${val > 1 ? "s" : ""}`;
    return d;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Chave copiada!", description: "A chave foi copiada para a área de transferência." });
  };

  const toggleKeyActive = async (keyId: string, currentState: boolean) => {
    setTogglingKey(keyId);
    try {
      const { error } = await supabase
        .from("keys")
        .update({ is_active: !currentState } as any)
        .eq("id", keyId);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["reseller-keys"] });
      toast({ title: !currentState ? "Chave ativada" : "Chave desativada", description: `A chave foi ${!currentState ? "ativada" : "desativada"} com sucesso.` });
    } catch {
      toast({ title: "Erro", description: "Não foi possível alterar o status da chave.", variant: "destructive" });
    } finally {
      setTogglingKey(null);
    }
  };

  const saveCustomerName = async (keyId: string) => {
    try {
      const { error } = await supabase
        .from("keys")
        .update({ customer_name: customerNameInput.trim() || null } as any)
        .eq("id", keyId);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["reseller-keys"] });
      setEditingCustomer(null);
      toast({ title: "Cliente atualizado", description: "O nome do cliente foi salvo com sucesso." });
    } catch {
      toast({ title: "Erro", description: "Não foi possível salvar o nome do cliente.", variant: "destructive" });
    }
  };

  const startEditCustomer = (keyId: string, currentName: string | null) => {
    setEditingCustomer(keyId);
    setCustomerNameInput(currentName || "");
  };

  if (subLoading || dataLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isActive) return null;

  return (
    <>
      <SEOHead title="Painel de Revenda — Nexxus PRO" noindex />
      <div className="min-h-screen bg-background">
        <DashboardHeader
          displayName={dashData?.profile?.username || user?.email || ""}
          onSignOut={handleSignOut}
        />

        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8" role="main">
          {/* Back + Header */}
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} className="shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-primary" />
                <h1 className="text-xl sm:text-2xl font-bold text-foreground font-heading">Painel de Revenda</h1>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">Compre tokens com desconto exclusivo e revenda para seus clientes.</p>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-6">
            <TabsList className="grid w-full grid-cols-3 max-w-[550px]">
              <TabsTrigger value="store" className="gap-2">
                <Store className="w-4 h-4" /> Loja
              </TabsTrigger>
              <TabsTrigger value="keys" className="gap-2">
                <Key className="w-4 h-4" /> Minhas Chaves
              </TabsTrigger>
              <TabsTrigger value="customization" className="gap-2">
                <Palette className="w-4 h-4" /> Customização
              </TabsTrigger>
            </TabsList>

            <TabsContent value="store" className="space-y-6 sm:space-y-8">
              {/* Subscription Status Card */}
              <div className="bg-card border border-border rounded-2xl p-4 sm:p-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-xl bg-primary/10">
                      <Crown className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-foreground">Assinatura Revendedor</span>
                        <Badge variant={daysLeft <= 7 ? "destructive" : "default"} className="text-[10px] uppercase">
                          {daysLeft <= 0 ? "Expirada" : `${daysLeft} dias restantes`}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Expira em {new Date(subscription?.expires_at || "").toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-medium bg-muted px-3 py-1 rounded-full">
                      {discountPercent}% de desconto
                    </span>
                    {daysLeft <= 7 && (
                      <Button size="sm" onClick={() => setRenewModalOpen(true)} className="gap-1.5 text-xs font-bold">
                        <RefreshCw className="w-3.5 h-3.5" /> Renovar
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {/* Pack Credits Section */}
              {packOptions.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 px-1">
                    <Package className="w-4 h-4 text-primary" /> Packs de Créditos
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {packOptions.map((pack) => (
                      <div key={pack.key} className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between hover:border-primary/40 transition-colors">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-lg font-black text-foreground">{pack.credits} créditos</span>
                            <Badge variant="secondary" className="text-[10px]">-{discountPercent}%</Badge>
                          </div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-black text-primary">R${pack.price.toFixed(2)}</span>
                            <span className="text-xs text-muted-foreground line-through">R${pack.originalPrice.toFixed(2)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            R${(pack.price / pack.credits).toFixed(2)}/crédito
                          </p>
                        </div>
                        <Button
                          onClick={() => setActivePackModal({ credits: pack.credits, price: pack.price, tokenType: `pack_${pack.credits}` })}
                          className="mt-4 w-full font-bold text-xs uppercase tracking-wider gap-1.5"
                          size="sm"
                        >
                          <CreditCard className="w-3.5 h-3.5" /> Comprar
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Timed Tokens Section */}
              {timedOptions.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 px-1">
                    <Timer className="w-4 h-4 text-primary" /> Tokens por Período
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {timedOptions.map((opt) => (
                      <div key={opt.key} className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between hover:border-primary/40 transition-colors">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-lg font-black text-foreground">{formatDuration(opt.duration)}</span>
                            <Badge variant="secondary" className="text-[10px]">-{discountPercent}%</Badge>
                          </div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-black text-primary">R${opt.price.toFixed(2)}</span>
                            <span className="text-xs text-muted-foreground line-through">R${opt.originalPrice.toFixed(2)}</span>
                          </div>
                        </div>
                        <Button
                          onClick={() => setActivePackModal({ price: opt.price, tokenType: `timed_${opt.duration}` })}
                          className="mt-4 w-full font-bold text-xs uppercase tracking-wider gap-1.5"
                          size="sm"
                        >
                          <CreditCard className="w-3.5 h-3.5" /> Comprar
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="keys" className="space-y-4">
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="p-4 sm:p-6 border-b border-border bg-muted/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Key className="w-5 h-5 text-primary" />
                      <h3 className="font-bold text-foreground">Gerenciamento de Chaves</h3>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => fetchMyKeys()} disabled={loadingKeys} className="gap-2">
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingKeys ? "animate-spin" : ""}`} /> Atualizar
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Acompanhe o uso e validade de todas as chaves adquiridas.</p>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[180px]">Chave</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Uso</TableHead>
                        <TableHead>Expiração</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loadingKeys ? (
                        <TableRow>
                          <TableCell colSpan={7} className="h-24 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                              <span className="text-sm text-muted-foreground">Carregando chaves...</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : myKeys.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="h-24 text-center text-muted-foreground text-sm">
                            Nenhuma chave encontrada em sua conta.
                          </TableCell>
                        </TableRow>
                      ) : (
                        myKeys.map((key) => (
                          <TableRow key={key.id} className={key.is_active === false ? "opacity-50" : ""}>
                            <TableCell className="font-mono text-xs">
                              <div className="flex items-center gap-2">
                                <span className="bg-muted px-2 py-1 rounded select-all">{key.key}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[10px] capitalize">
                                {key.type.includes('timed') ? formatDuration(key.type.split('_')[1]) : `${key.credit_limit} CR`}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Switch
                                  checked={key.is_active !== false}
                                  onCheckedChange={() => toggleKeyActive(key.id, key.is_active !== false)}
                                  disabled={togglingKey === key.id}
                                />
                                <Badge variant={key.is_active !== false ? "default" : "secondary"} className="text-[10px]">
                                  {key.is_active !== false ? "Ativa" : "Inativa"}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell>
                              {editingCustomer === key.id ? (
                                <div className="flex items-center gap-1">
                                  <Input
                                    value={customerNameInput}
                                    onChange={(e) => setCustomerNameInput(e.target.value)}
                                    placeholder="Nome do cliente"
                                    className="h-7 text-xs w-32"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") saveCustomerName(key.id);
                                      if (e.key === "Escape") setEditingCustomer(null);
                                    }}
                                    autoFocus
                                  />
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => saveCustomerName(key.id)}>
                                    <Check className="w-3.5 h-3.5 text-green-500" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingCustomer(null)}>
                                    <X className="w-3.5 h-3.5 text-destructive" />
                                  </Button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 cursor-pointer group" onClick={() => startEditCustomer(key.id, (key as any).customer_name)}>
                                  {(key as any).customer_name ? (
                                    <span className="text-xs flex items-center gap-1">
                                      <User className="w-3 h-3 text-muted-foreground" />
                                      {(key as any).customer_name}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-muted-foreground italic">Definir cliente</span>
                                  )}
                                  <Pencil className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-1.5">
                                  <History className="w-3 h-3 text-muted-foreground" />
                                  <span className="text-xs font-medium">{key.use_count} usos</span>
                                </div>
                                {key.credit_limit && (
                                  <div className="w-24 h-1 bg-muted rounded-full overflow-hidden">
                                    <div 
                                      className="h-full bg-primary" 
                                      style={{ width: `${Math.min(100, (key.use_count / key.credit_limit) * 100)}%` }}
                                    />
                                  </div>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {key.expires_at ? new Date(key.expires_at).toLocaleDateString("pt-BR") : "Nunca"}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={() => copyToClipboard(key.key)}
                                title="Copiar Chave"
                              >
                                <Copy className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="customization">
              <Suspense fallback={<div className="flex justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>}>
                {user && <ResellerCustomizationTab userId={user.id} />}
              </Suspense>
            </TabsContent>
          </Tabs>

          {/* Footer */}
          <footer className="pt-8 pb-4 text-center border-t border-border/40">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} Nexxus PRO. Todos os direitos reservados.
            </p>
          </footer>

          {/* Payment Modals */}
          {user && activePackModal && (
            <Suspense fallback={null}>
              <PaymentModal
                open={!!activePackModal}
                onClose={() => setActivePackModal(null)}
                onSuccess={handlePaymentSuccess}
                userId={user.id}
                price={activePackModal.price}
                tokenType={activePackModal.tokenType || "pack"}
                creditAmount={activePackModal.credits}
                isReseller={true}
              />
            </Suspense>
          )}

          {user && renewModalOpen && (
            <Suspense fallback={null}>
              <PaymentModal
                open={renewModalOpen}
                onClose={() => setRenewModalOpen(false)}
                onSuccess={handleRenewSuccess}
                userId={user.id}
                price={resellerPrice}
                tokenType="reseller_subscription"
              />
            </Suspense>
          )}
        </main>
      </div>
    </>
  );
};

export default Reseller;
