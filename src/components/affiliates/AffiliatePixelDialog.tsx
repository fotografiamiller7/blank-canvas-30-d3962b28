import { memo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface AffiliatePixelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPixelId: string;
}

const AffiliatePixelDialog = memo(({ open, onOpenChange, initialPixelId }: AffiliatePixelDialogProps) => {
  const [metaPixelId, setMetaPixelId] = useState(initialPixelId);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke("affiliate-data", {
        body: { action: "set_pixel_config", value: { meta_pixel_id: metaPixelId.trim() } },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast({ title: "Pixel salvo!", description: metaPixelId.trim() ? "Pixel configurado." : "Pixel removido." });
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configurar Meta Pixel</DialogTitle>
          <DialogDescription>
            Configure seu Pixel do Meta Ads para otimizar suas campanhas de afiliado.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="meta-pixel-id">Meta Pixel ID</Label>
            <Input
              id="meta-pixel-id"
              placeholder="Ex: 1234567890123456"
              value={metaPixelId}
              onChange={(e) => setMetaPixelId(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Encontre seu Pixel ID no{" "}
              <a href="https://business.facebook.com/events_manager" target="_blank" rel="noopener noreferrer" className="text-primary underline">
                Gerenciador de Eventos do Meta
              </a>
              . Deixe vazio para desativar.
            </p>
          </div>
          <Button className="w-full" disabled={saving} onClick={handleSave}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            Salvar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
});

AffiliatePixelDialog.displayName = "AffiliatePixelDialog";
export default AffiliatePixelDialog;
