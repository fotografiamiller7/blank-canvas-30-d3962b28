import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MessageCircle, ShieldCheck, Loader2 } from "lucide-react";

const WHATSAPP_NUMBER = "5511993662905";
const WHATSAPP_MESSAGE = "Olá tudo bem? preciso do código para resgatar meu token de teste.";

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (code: string) => Promise<void>;
  loading: boolean;
}

const TestTokenVerificationModal = ({ open, onClose, onSubmit, loading }: Props) => {
  const [code, setCode] = useState("");

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    await onSubmit(code.trim().toUpperCase());
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
            <ShieldCheck className="w-6 h-6 text-primary" />
          </div>
          <DialogTitle className="text-center text-lg">Verificação necessária</DialogTitle>
          <DialogDescription className="text-center text-sm text-muted-foreground">
            Para evitar fraudes, precisamos verificar sua identidade. Solicite seu código de verificação pelo WhatsApp e
            digite-o abaixo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div>
            <Input
              placeholder="Digite o código de verificação"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={20}
              className="text-center tracking-widest font-mono text-lg uppercase"
              disabled={loading}
              autoFocus
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading || !code.trim()}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Verificando...
              </>
            ) : (
              "Validar e gerar token"
            )}
          </Button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Solicitar código pelo WhatsApp
          </a>

          <p className="text-xs text-muted-foreground text-center">
            Envie a mensagem no WhatsApp e aguarde o código de verificação ser enviado automaticamente.
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TestTokenVerificationModal;
