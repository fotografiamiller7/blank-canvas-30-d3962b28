import { useEffect, useState } from "react";
import { 
  Save, Plus, Trash2, Settings, DollarSign, Clock, Package, Store,
  ShieldCheck, Globe, Percent, Timer, Banknote, ShieldAlert,
  Database, Activity, Lock, ChevronDown, Check
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface AppSetting {
  id: string;
  key: string;
  value: string;
  updated_at: string;
}

interface PackItem {
  key: string;
  credits: number;
  price: string;
  saving: boolean;
}

interface TimedPackItem {
  key: string;
  duration: string;
  price: string;
  saving: boolean;
}

const formatDate = (d: string) => {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
};

const AdminSettingsTab = () => {
  const { session } = useAuth();
  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [loading, setLoading] = useState(false);
  const [newPrice, setNewPrice] = useState("");
  const [newBasicPrice, setNewBasicPrice] = useState("");
  const [trialDuration, setTrialDuration] = useState("");
  const [commissionRate, setCommissionRate] = useState("");
  const [savingPrice, setSavingPrice] = useState(false);
  const [savingBasicPrice, setSavingBasicPrice] = useState(false);
  const [savingTrial, setSavingTrial] = useState(false);
  const [savingCommission, setSavingCommission] = useState(false);
  const [packs, setPacks] = useState<PackItem[]>([]);
  const [timedPacks, setTimedPacks] = useState<TimedPackItem[]>([]);
  const [createPackOpen, setCreatePackOpen] = useState(false);
  const [newPackCredits, setNewPackCredits] = useState("");
  const [newPackPrice, setNewPackPrice] = useState("");
  const [creatingPack, setCreatingPack] = useState(false);
  const [deletePackKey, setDeletePackKey] = useState<string | null>(null);
  const [pixGateway, setPixGateway] = useState("mercadopago");
  const [savingPixGateway, setSavingPixGateway] = useState(false);
  const [cardGateway, setCardGateway] = useState("mercadopago");
  const [savingCardGateway, setSavingCardGateway] = useState(false);
  const [blockedDomains, setBlockedDomains] = useState<{ id: string; domain: string }[]>([]);
  const [newDomain, setNewDomain] = useState("");
  const [addingDomain, setAddingDomain] = useState(false);
  const [resellerDiscount, setResellerDiscount] = useState("");
  const [resellerPrice, setResellerPrice] = useState("");
  const [savingResellerDiscount, setSavingResellerDiscount] = useState(false);
  const [savingResellerPrice, setSavingResellerPrice] = useState(false);

  const fetchSettings = async () => {
    if (!session) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-data", {
        body: { action: "get_settings" },
      });
      if (error) throw error;
      const s = data.settings || [];
      setSettings(s);
      const price = s.find((x: AppSetting) => x.key === "pro_token_price");
      if (price) setNewPrice(price.value);
      const basicPrice = s.find((x: AppSetting) => x.key === "basic_token_price");
      if (basicPrice) setNewBasicPrice(basicPrice.value);
      const trialSetting = s.find((x: AppSetting) => x.key === "trial_duration_minutes");
      if (trialSetting) setTrialDuration(trialSetting.value);
      const commissionSetting = s.find((x: AppSetting) => x.key === "affiliate_commission_percentage");
      if (commissionSetting) setCommissionRate(commissionSetting.value);
      const pixGw = s.find((x: AppSetting) => x.key === "pix_payment_gateway");
      if (pixGw) setPixGateway(pixGw.value);
      const cardGw = s.find((x: AppSetting) => x.key === "card_payment_gateway");
      if (cardGw) setCardGateway(cardGw.value);
      const rDiscount = s.find((x: AppSetting) => x.key === "reseller_discount_percentage");
      if (rDiscount) setResellerDiscount(rDiscount.value);
      const rPrice = s.find((x: AppSetting) => x.key === "reseller_monthly_price");
      if (rPrice) setResellerPrice(rPrice.value);
      
      const packSettings = s
        .filter((x: AppSetting) => /^pack_\d+_price$/.test(x.key))
        .map((x: AppSetting) => {
          const match = x.key.match(/^pack_(\d+)_price$/);
          return { key: x.key, credits: Number(match?.[1] || 0), price: x.value, saving: false };
        })
        .sort((a: PackItem, b: PackItem) => a.credits - b.credits);
      setPacks(packSettings);

      const timedSettings = s
        .filter((x: AppSetting) => /^timed_\d+[hd]_price$/.test(x.key))
        .map((x: AppSetting) => {
          const match = x.key.match(/^timed_(\d+[hd])_price$/);
          return { key: x.key, duration: match?.[1] || "", price: x.value, saving: false };
        })
        .sort((a: TimedPackItem, b: TimedPackItem) => {
          const aVal = parseInt(a.duration);
          const bVal = parseInt(b.duration);
          const aUnit = a.duration.slice(-1);
          const bUnit = b.duration.slice(-1);
          if (aUnit === bUnit) return aVal - bVal;
          return aUnit === 'h' ? -1 : 1;
        });
      setTimedPacks(timedSettings);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message || "Falha ao carregar configurações", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchBlockedDomains = async () => {
    const { data } = await supabase.from("blocked_email_domains").select("id, domain").order("domain");
    setBlockedDomains(data || []);
  };

  const addBlockedDomain = async () => {
    const domain = newDomain.trim().toLowerCase();
    if (!domain || !domain.includes(".")) {
      toast({ title: "Domínio inválido", variant: "destructive" });
      return;
    }
    setAddingDomain(true);
    const { error } = await supabase.from("blocked_email_domains").insert({ domain });
    if (error) {
      toast({ title: "Erro", description: error.message.includes("duplicate") ? "Domínio já existe" : error.message, variant: "destructive" });
    } else {
      toast({ title: "Domínio bloqueado!", description: domain });
      setNewDomain("");
      fetchBlockedDomains();
    }
    setAddingDomain(false);
  };

  const removeBlockedDomain = async (id: string) => {
    await supabase.from("blocked_email_domains").delete().eq("id", id);
    fetchBlockedDomains();
  };

  useEffect(() => {
    fetchSettings();
    fetchBlockedDomains();
  }, []);

  const savePrice = async (key: "pro_token_price" | "basic_token_price" | "trial_duration_minutes" | "affiliate_commission_percentage") => {
    let priceValue = "";
    let setSaving: (v: boolean) => void = () => {};
    let label = "";

    if (key === "pro_token_price") {
      priceValue = newPrice;
      setSaving = setSavingPrice;
      label = "PRO";
    } else if (key === "basic_token_price") {
      priceValue = newBasicPrice;
      setSaving = setSavingBasicPrice;
      label = "Premium";
    } else if (key === "trial_duration_minutes") {
      priceValue = trialDuration;
      setSaving = setSavingTrial;
      label = "Duração Trial";
    } else if (key === "affiliate_commission_percentage") {
      priceValue = commissionRate;
      setSaving = setSavingCommission;
      label = "Comissão Afiliados";
    }

    if (!priceValue || isNaN(Number(priceValue))) {
      toast({ title: "Erro", description: "Valor inválido", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.functions.invoke("admin-data", {
        body: { action: "update_price", value: { key, price: Number(priceValue) } },
      });
      if (error) throw error;
      toast({ title: "Salvo!", description: `${label} atualizado para ${priceValue}${key === "trial_duration_minutes" ? " min" : key === "affiliate_commission_percentage" ? "%" : ""}` });
      fetchSettings();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const saveTimedPrice = async (key: string, priceValue: string) => {
    if (!priceValue || isNaN(Number(priceValue))) {
      toast({ title: "Erro", description: "Valor inválido", variant: "destructive" });
      return;
    }
    setTimedPacks(prev => prev.map(p => p.key === key ? { ...p, saving: true } : p));
    try {
      const { error } = await supabase.functions.invoke("admin-data", {
        body: { action: "update_price", value: { key, price: Number(priceValue) } },
      });
      if (error) throw error;
      toast({ title: "Salvo!", description: `Preço atualizado para R$${priceValue}` });
      fetchSettings();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setTimedPacks(prev => prev.map(p => p.key === key ? { ...p, saving: false } : p));
    }
  };

  const savePackPrice = async (packKey: string, priceValue: string) => {
    if (!priceValue || isNaN(Number(priceValue))) {
      toast({ title: "Erro", description: "Valor inválido", variant: "destructive" });
      return;
    }
    setPacks(prev => prev.map(p => p.key === packKey ? { ...p, saving: true } : p));
    try {
      const { error } = await supabase.functions.invoke("admin-data", {
        body: { action: "update_price", value: { key: packKey, price: Number(priceValue) } },
      });
      if (error) throw error;
      toast({ title: "Salvo!", description: `Preço do pacote atualizado para R$${priceValue}` });
      fetchSettings();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setPacks(prev => prev.map(p => p.key === packKey ? { ...p, saving: false } : p));
    }
  };

  const handleCreatePack = async () => {
    const credits = Number(newPackCredits);
    const price = Number(newPackPrice);
    if (!credits || credits <= 0 || !price || price <= 0) {
      toast({ title: "Erro", description: "Créditos e preço devem ser maiores que zero", variant: "destructive" });
      return;
    }
    setCreatingPack(true);
    try {
      const { error } = await supabase.functions.invoke("admin-data", {
        body: { action: "create_pack", value: { credits, price } },
      });
      if (error) throw error;
      toast({ title: "Pacote criado!", description: `Pack ${credits} créditos — R$${price}` });
      setCreatePackOpen(false);
      setNewPackCredits("");
      setNewPackPrice("");
      fetchSettings();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setCreatingPack(false);
    }
  };

  const handleDeletePack = async (packKey: string) => {
    try {
      const { error } = await supabase.functions.invoke("admin-data", {
        body: { action: "delete_pack", value: { key: packKey } },
      });
      if (error) throw error;
      toast({ title: "Pacote excluído!" });
      setDeletePackKey(null);
      fetchSettings();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const saveGateway = async (key: string, value: string, setSaving: (v: boolean) => void, label: string) => {
    setSaving(true);
    try {
      const { error } = await supabase.functions.invoke("admin-data", {
        body: { action: "update_price", value: { key, price: value } },
      });
      if (error) throw error;
      toast({ title: "Salvo!", description: `${label} atualizado` });
      fetchSettings();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-black tracking-tight">Configurações do Sistema</h2>
        <p className="text-muted-foreground text-sm font-medium">Gerencie preços, regras de negócio e gateways de pagamento.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* General Business Rules */}
        <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/30 border-b border-border/40 py-4 px-6">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <Settings className="w-4 h-4 text-primary" />
              </div>
              <CardTitle className="text-sm font-bold uppercase tracking-widest">Regras de Negócio</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6 flex-1">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1 flex items-center gap-1.5">
                <Timer className="w-3 h-3" /> Duração Trial (Minutos)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input type="number" value={trialDuration} onChange={(e) => setTrialDuration(e.target.value)} className="h-10 border-border/60 pl-3" />
                </div>
                <Button onClick={() => savePrice("trial_duration_minutes")} disabled={savingTrial} size="sm" className="h-10 px-4 font-bold uppercase tracking-widest text-[10px]">
                  {savingTrial ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-2" />} Salvar
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1 flex items-center gap-1.5">
                <Percent className="w-3 h-3" /> Comissão Afiliados (%)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input type="number" value={commissionRate} onChange={(e) => setCommissionRate(e.target.value)} className="h-10 border-border/60 pl-3" />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-black text-xs">%</div>
                </div>
                <Button onClick={() => savePrice("affiliate_commission_percentage")} disabled={savingCommission} size="sm" className="h-10 px-4 font-bold uppercase tracking-widest text-[10px]">
                  {savingCommission ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-2" />} Salvar
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1 flex items-center gap-1.5">
                <Store className="w-3 h-3" /> Desconto Revendedor (%)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input type="number" value={resellerDiscount} onChange={(e) => setResellerDiscount(e.target.value)} className="h-10 border-border/60 pl-3" />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-black text-xs">%</div>
                </div>
                <Button onClick={() => { setSavingResellerDiscount(true); supabase.functions.invoke("admin-data", { body: { action: "update_price", value: { key: "reseller_discount_percentage", price: Number(resellerDiscount) } } }).then(() => { toast({ title: "Salvo!", description: `Desconto revendedor: ${resellerDiscount}%` }); fetchSettings(); }).finally(() => setSavingResellerDiscount(false)); }} disabled={savingResellerDiscount} size="sm" className="h-10 px-4 font-bold uppercase tracking-widest text-[10px]">
                  <Save className="w-3.5 h-3.5 mr-2" /> Salvar
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1 flex items-center gap-1.5">
                <Banknote className="w-3 h-3" /> Preço Assinatura Revenda (R$)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-muted-foreground/60">R$</span>
                  <Input type="number" value={resellerPrice} onChange={(e) => setResellerPrice(e.target.value)} className="h-10 border-border/60 pl-9 font-bold" />
                </div>
                <Button onClick={() => { setSavingResellerPrice(true); supabase.functions.invoke("admin-data", { body: { action: "update_price", value: { key: "reseller_monthly_price", price: Number(resellerPrice) } } }).then(() => { toast({ title: "Salvo!", description: `Preço revenda: R$${resellerPrice}` }); fetchSettings(); }).finally(() => setSavingResellerPrice(false)); }} disabled={savingResellerPrice} size="sm" className="h-10 px-4 font-bold uppercase tracking-widest text-[10px]">
                  <Save className="w-3.5 h-3.5 mr-2" /> Salvar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Core Pricing */}
        <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/30 border-b border-border/40 py-4 px-6">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <DollarSign className="w-4 h-4 text-primary" />
              </div>
              <CardTitle className="text-sm font-bold uppercase tracking-widest">Preços Principais</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6 flex-1">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1 flex items-center gap-1.5">
                Plano Premium (Basic)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-muted-foreground/60">R$</span>
                  <Input type="number" value={newBasicPrice} onChange={(e) => setNewBasicPrice(e.target.value)} className="h-10 border-border/60 pl-9 font-bold" />
                </div>
                <Button onClick={() => savePrice("basic_token_price")} disabled={savingBasicPrice} size="sm" className="h-10 px-4 font-bold uppercase tracking-widest text-[10px]">
                  {savingBasicPrice ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-2" />} Salvar
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1 flex items-center gap-1.5">
                Plano PRO (Vitalício)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-muted-foreground/60">R$</span>
                  <Input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} className="h-10 border-border/60 pl-9 font-bold text-primary" />
                </div>
                <Button onClick={() => savePrice("pro_token_price")} disabled={savingPrice} size="sm" className="h-10 px-4 font-bold uppercase tracking-widest text-[10px]">
                  {savingPrice ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3.5 h-3.5 mr-2" />} Salvar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Temporary Tokens */}
        <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/30 border-b border-border/40 py-4 px-6">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <Clock className="w-4 h-4 text-primary" />
              </div>
              <CardTitle className="text-sm font-bold uppercase tracking-widest">Tokens Temporários</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-4 flex-1">
            {timedPacks.length === 0 ? (
              <p className="text-center text-muted-foreground text-xs italic py-4">Nenhum token temporário configurado.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {timedPacks.map((pack) => (
                  <div key={pack.key} className="flex items-center gap-3 p-3 bg-muted/20 border border-border/50 rounded-xl transition-all hover:bg-muted/30">
                    <div className="w-16 flex flex-col items-center justify-center p-1.5 bg-primary/5 rounded-lg border border-primary/10">
                      <span className="text-[10px] font-black uppercase text-primary leading-none">{pack.duration.slice(-1) === 'h' ? 'Horas' : 'Dias'}</span>
                      <span className="text-lg font-black text-primary leading-none">{parseInt(pack.duration)}</span>
                    </div>
                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-muted-foreground/40">R$</span>
                      <Input type="number" value={pack.price} onChange={(e) => setTimedPacks(prev => prev.map(p => p.key === pack.key ? { ...p, price: e.target.value } : p))} className="h-9 border-border/60 pl-7 text-xs font-bold" />
                    </div>
                    <Button onClick={() => saveTimedPrice(pack.key, pack.price)} disabled={pack.saving} variant="ghost" size="icon" className="h-9 w-9 text-primary hover:bg-primary/10">
                      {pack.saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-4 h-4" />}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Credit Packs */}
        <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/30 border-b border-border/40 py-4 px-6 flex flex-row items-center justify-between space-y-0">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <Package className="w-4 h-4 text-primary" />
              </div>
              <CardTitle className="text-sm font-bold uppercase tracking-widest">Pacotes de Créditos</CardTitle>
            </div>
            <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => setCreatePackOpen(true)}>
              <Plus className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-6 space-y-4 flex-1">
            {packs.length === 0 ? (
              <p className="text-center text-muted-foreground text-xs italic py-4">Nenhum pacote de créditos configurado.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {packs.map((pack) => (
                  <div key={pack.key} className="flex items-center gap-3 p-3 bg-muted/20 border border-border/50 rounded-xl group transition-all">
                    <Badge variant="outline" className="h-8 px-2 font-black text-[10px] bg-background border-border/60">
                      {pack.credits} CRÉDITOS
                    </Badge>
                    <div className="relative flex-1">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black text-muted-foreground/40">R$</span>
                      <Input type="number" value={pack.price} onChange={(e) => setPacks(prev => prev.map(p => p.key === pack.key ? { ...p, price: e.target.value } : p))} className="h-9 border-border/60 pl-7 text-xs font-bold" />
                    </div>
                    <div className="flex gap-1">
                      <Button onClick={() => savePackPrice(pack.key, pack.price)} disabled={pack.saving} variant="ghost" size="icon" className="h-8 w-8 text-emerald-600 hover:bg-emerald-50">
                        {pack.saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      </Button>
                      <Button onClick={() => setDeletePackKey(pack.key)} variant="ghost" size="icon" className="h-8 w-8 text-rose-600 hover:bg-rose-50">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Payment Gateways */}
        <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/30 border-b border-border/40 py-4 px-6">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <Banknote className="w-4 h-4 text-primary" />
              </div>
              <CardTitle className="text-sm font-bold uppercase tracking-widest">Gateways de Pagamento</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-6 flex-1">
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Gateway PIX</label>
                {savingPixGateway && <Loader2 className="w-3 h-3 animate-spin text-primary" />}
              </div>
              <Select value={pixGateway} onValueChange={(v) => {
                setPixGateway(v);
                saveGateway("pix_payment_gateway", v, setSavingPixGateway, "Gateway PIX");
              }}>
                <SelectTrigger className="h-11 border-border/60 bg-muted/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mercadopago">Mercado Pago (Padrão)</SelectItem>
                  <SelectItem value="versellpay">VersellPay</SelectItem>
                  <SelectItem value="hybrid">Híbrido (Auto Fallback)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground px-1 font-medium italic">Modo híbrido alterna automaticamente entre MP e VersellPay em caso de instabilidade.</p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between px-1">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Gateway Cartão de Crédito</label>
                {savingCardGateway && <Loader2 className="w-3 h-3 animate-spin text-primary" />}
              </div>
              <Select value={cardGateway} onValueChange={(v) => {
                setCardGateway(v);
                saveGateway("card_payment_gateway", v, setSavingCardGateway, "Gateway Cartão");
              }}>
                <SelectTrigger className="h-11 border-border/60 bg-muted/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Desabilitado</SelectItem>
                  <SelectItem value="mercadopago">Mercado Pago</SelectItem>
                  <SelectItem value="stripe">Stripe (Global)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Blocked Domains */}
        <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="bg-muted/30 border-b border-border/40 py-4 px-6">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-rose-500/10 rounded-lg">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
              </div>
              <CardTitle className="text-sm font-bold uppercase tracking-widest text-rose-900">Domínios Bloqueados</CardTitle>
            </div>
            <CardDescription className="text-[10px] uppercase font-bold text-rose-600/60 tracking-tight mt-1">E-mails temporários ou fraudulentos</CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-4 flex-1">
            <div className="flex gap-2">
              <Input
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                placeholder="tempmail.com"
                className="h-10 border-border/60 text-sm"
                onKeyDown={(e) => e.key === "Enter" && addBlockedDomain()}
              />
              <Button onClick={addBlockedDomain} disabled={addingDomain} size="icon" className="h-10 w-10 shrink-0">
                {addingDomain ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              </Button>
            </div>
            <div className="bg-muted/30 border border-border/40 rounded-xl p-3 min-h-[120px]">
              <div className="flex flex-wrap gap-2">
                {blockedDomains.map((d) => (
                  <Badge key={d.id} variant="secondary" className="pl-3 pr-1 py-1 text-xs border border-border/50 bg-background group">
                    {d.domain}
                    <button onClick={() => removeBlockedDomain(d.id)} className="ml-1 p-0.5 hover:bg-rose-500/10 hover:text-rose-600 rounded-full transition-all">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
                {blockedDomains.length === 0 && <p className="text-[10px] text-muted-foreground italic m-auto opacity-50">Nenhum domínio bloqueado.</p>}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="all-settings" className="border border-border/50 rounded-xl bg-card/50 overflow-hidden shadow-sm px-6">
          <AccordionTrigger className="hover:no-underline py-4">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">Todas as Configurações (Raw Data)</span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="pt-2 pb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {settings.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30 border border-border/40 group hover:border-primary/20 transition-colors">
                  <div className="flex flex-col">
                    <code className="text-[10px] font-mono font-black text-muted-foreground/60">{s.key}</code>
                    <code className="text-xs font-mono font-black text-primary truncate max-w-[200px]">{s.value}</code>
                  </div>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-0 group-hover:opacity-100 transition-opacity">Atualizado: {formatDate(s.updated_at)}</span>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Delete Pack Alert */}
      <AlertDialog open={!!deletePackKey} onOpenChange={(v) => !v && setDeletePackKey(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Pacote de Créditos?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação removerá o pacote permanentemente. Usuários que já possuem créditos não serão afetados, mas o pacote não estará mais disponível para compra.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deletePackKey && handleDeletePack(deletePackKey)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Confirmar Exclusão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Pack Dialog */}
      <Dialog open={createPackOpen} onOpenChange={setCreatePackOpen}>
        <DialogContent className="sm:max-w-md border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-black tracking-tight">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Plus className="w-5 h-5 text-primary" />
              </div>
              Novo Pacote
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Quantidade de Créditos</label>
              <Input type="number" value={newPackCredits} onChange={(e) => setNewPackCredits(e.target.value)} placeholder="Ex: 500" className="h-11 border-border/60" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Preço Sugerido (R$)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-muted-foreground/60">R$</span>
                <Input type="number" value={newPackPrice} onChange={(e) => setNewPackPrice(e.target.value)} placeholder="97" className="h-11 border-border/60 pl-9" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost" className="font-bold uppercase tracking-widest text-[10px]">Cancelar</Button></DialogClose>
            <Button onClick={handleCreatePack} disabled={creatingPack || !newPackCredits || !newPackPrice} className="h-11 font-bold uppercase tracking-widest text-[10px]">
              {creatingPack ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />} Criar Pacote
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminSettingsTab;

const Loader2 = ({ className }: { className?: string }) => (
  <Activity className={cn("animate-pulse", className)} />
);