import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Gift, DollarSign, Wallet, Star } from "lucide-react";

const STORAGE_KEY = "affiliate_promo_dismissed";

const AffiliatePromoModal = () => {
  const [open, setOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY)) return;
    const timer = setTimeout(() => setOpen(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    if (dontShowAgain) localStorage.setItem(STORAGE_KEY, "1");
    setOpen(false);
  };

  const handleCTA = () => {
    localStorage.setItem(STORAGE_KEY, "1");
    setOpen(false);
    navigate("/affiliates");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Star className="h-5 w-5 text-yellow-500" />
            Ganhe dinheiro indicando o Nexus Pro
          </DialogTitle>
          <DialogDescription>
            Participe do nosso programa de afiliados e seja recompensado por cada indicação.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 py-4">
          <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/50 p-3">
            <DollarSign className="h-5 w-5 mt-0.5 text-green-500 shrink-0" />
            <div>
              <p className="font-medium text-sm">25% de comissão</p>
              <p className="text-xs text-muted-foreground">Sobre todas as vendas de pacotes de créditos</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/50 p-3">
            <Gift className="h-5 w-5 mt-0.5 text-primary shrink-0" />
            <div>
              <p className="font-medium text-sm">Bônus por metas</p>
              <p className="text-xs text-muted-foreground">5 convites = 100 créditos • 10 convites = 250 créditos</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/50 p-3">
            <Wallet className="h-5 w-5 mt-0.5 text-blue-500 shrink-0" />
            <div>
              <p className="font-medium text-sm">Saques via PIX</p>
              <p className="text-xs text-muted-foreground">Retire seus ganhos a partir de R$20</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-2">
          <Checkbox
            id="dont-show"
            checked={dontShowAgain}
            onCheckedChange={(v) => setDontShowAgain(!!v)}
          />
          <label htmlFor="dont-show" className="text-xs text-muted-foreground cursor-pointer">
            Não mostrar novamente
          </label>
        </div>

        <Button onClick={handleCTA} className="w-full">
          Quero ser afiliado
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default AffiliatePromoModal;
