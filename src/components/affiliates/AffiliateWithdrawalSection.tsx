import { memo, useState, useCallback } from "react";
import { Send, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface AffiliateWithdrawalSectionProps {
  availableBalance: number;
  onWithdrawalComplete: () => void;
}

const AffiliateWithdrawalSection = memo(({ availableBalance, onWithdrawalComplete }: AffiliateWithdrawalSectionProps) => {
  const [pixKey, setPixKey] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [requesting, setRequesting] = useState(false);

  const handleWithdrawal = useCallback(async () => {
    const amount = Number(withdrawAmount);
    if (!pixKey.trim()) {
      toast({ title: "Erro", description: "Informe sua chave PIX", variant: "destructive" });
      return;
    }
    if (!amount || amount < 20) {
      toast({ title: "Erro", description: "Valor mínimo para saque é R$20", variant: "destructive" });
      return;
    }
    if (amount > availableBalance) {
      toast({ title: "Erro", description: "Saldo insuficiente", variant: "destructive" });
      return;
    }
    setRequesting(true);
    try {
      const { data, error } = await supabase.functions.invoke("affiliate-data", {
        body: { action: "request_withdrawal", value: { pix_key: pixKey.trim(), amount } },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast({ title: "Saque solicitado!", description: `R$${amount.toFixed(2)} — aguarde a aprovação.` });
      setPixKey("");
      setWithdrawAmount("");
      onWithdrawalComplete();
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setRequesting(false);
    }
  }, [pixKey, withdrawAmount, availableBalance, onWithdrawalComplete]);

  if (availableBalance < 20) return null;

  return (
    <section className="bg-card border border-border rounded-lg p-6">
      <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
        <Send className="w-4 h-4" /> Solicitar Saque
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="pix-key" className="text-xs">Chave PIX</Label>
          <Input
            id="pix-key"
            placeholder="CPF, e-mail, telefone ou chave aleatória"
            value={pixKey}
            onChange={(e) => setPixKey(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="withdraw-amount" className="text-xs">Valor (R$)</Label>
          <Input
            id="withdraw-amount"
            type="number"
            placeholder="Mínimo R$20"
            min={20}
            max={availableBalance}
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
          />
        </div>
        <div className="flex items-end">
          <Button onClick={handleWithdrawal} disabled={requesting} className="w-full gap-2">
            {requesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Solicitar
          </Button>
        </div>
      </div>
    </section>
  );
});

AffiliateWithdrawalSection.displayName = "AffiliateWithdrawalSection";
export default AffiliateWithdrawalSection;
