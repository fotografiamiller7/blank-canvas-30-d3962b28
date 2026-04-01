import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Copy, Check, MessageSquare } from "lucide-react";
import confetti from "canvas-confetti";

interface TestKeySuccessModalProps {
  open: boolean;
  onClose: () => void;
  keyValue: string;
}

const TestKeySuccessModal = ({ open, onClose, keyValue }: TestKeySuccessModalProps) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      confetti({ particleCount: 80, spread: 70, origin: { x: 0.3, y: 0.6 } });
      confetti({ particleCount: 80, spread: 70, origin: { x: 0.7, y: 0.6 } });
    }, 200);
    return () => clearTimeout(timer);
  }, [open]);

  const handleCopy = () => {
    navigator.clipboard.writeText(keyValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md text-center">
        <DialogHeader className="items-center">
          <div className="text-5xl mb-2">🎉</div>
          <DialogTitle className="text-xl">Parabéns!</DialogTitle>
          <DialogDescription>Seu token de teste foi gerado com sucesso.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center gap-2 bg-secondary rounded-lg p-3">
            <code className="flex-1 text-sm font-mono text-foreground break-all">{keyValue}</code>
            <button
              onClick={handleCopy}
              className="flex-shrink-0 p-2 rounded-md hover:bg-accent transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-muted-foreground" />}
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <MessageSquare className="w-4 h-4" />
            <span><strong className="text-foreground">60 minutos</strong> de uso ilimitado — ativa no primeiro comando</span>
          </div>
        </div>

        <Button onClick={onClose} className="w-full">Entendi!</Button>
      </DialogContent>
    </Dialog>
  );
};

export default TestKeySuccessModal;
