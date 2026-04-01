import { QrCode, Copy, Check, Loader2, Lock, ShieldCheck } from "lucide-react";

interface PixPaymentStepProps {
  tokenLabel: string;
  tokenType: string;
  creditAmount?: number;
  formattedPrice: string;
  pixQrCode: string;
  pixQrCodeBase64: string;
  copied: boolean;
  onCopy: () => void;
}

const PixPaymentStep = ({
  tokenLabel, tokenType, creditAmount, formattedPrice,
  pixQrCode, pixQrCodeBase64, copied, onCopy,
}: PixPaymentStepProps) => (
  <div className="space-y-5">
    {/* Order summary */}
    <div className="bg-secondary/50 border border-border rounded-lg p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Produto</span>
        <span className="text-sm font-medium text-foreground">Token {tokenLabel}</span>
      </div>
      {tokenType === "pack" && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Créditos</span>
          <span className="text-sm font-medium text-foreground">{creditAmount || 50} créditos</span>
        </div>
      )}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">Método</span>
        <span className="text-sm font-medium text-foreground flex items-center gap-1.5">
          <QrCode className="w-3.5 h-3.5" /> PIX
        </span>
      </div>
      <div className="border-t border-border pt-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Total</span>
        <span className="text-base font-bold text-primary">{formattedPrice}</span>
      </div>
    </div>

    {/* QR Code */}
    {pixQrCodeBase64 && (
      <div className="flex flex-col items-center gap-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Escaneie o QR Code</p>
        <div className="bg-white p-3 rounded-xl border border-border shadow-sm">
          <img
            src={pixQrCodeBase64.startsWith("data:") ? pixQrCodeBase64 : `data:image/png;base64,${pixQrCodeBase64}`}
            alt="QR Code PIX"
            className="w-44 h-44"
          />
        </div>
      </div>
    )}

    {/* Copy-paste code */}
    {pixQrCode && (
      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-center">
          Ou copie o código PIX
        </p>
        <div className="flex items-center gap-2 min-w-0 w-full">
          <code className="flex-1 text-xs font-mono text-foreground/80 bg-secondary border border-border rounded-lg p-2.5 truncate block min-w-0">
            {pixQrCode}
          </code>
          <button
            onClick={onCopy}
            className={`shrink-0 p-2.5 rounded-lg transition-all text-sm font-medium flex items-center gap-1.5 ${
              copied
                ? "bg-primary/10 border border-primary/30 text-primary"
                : "border border-border hover:bg-secondary text-muted-foreground"
            }`}
          >
            {copied ? <><Check className="w-4 h-4" /><span className="text-xs">Copiado!</span></> : <><Copy className="w-4 h-4" /><span className="text-xs">Copiar</span></>}
          </button>
        </div>
      </div>
    )}

    {/* Waiting indicator */}
    <div className="flex flex-col items-center gap-2 py-2">
      <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-2.5 w-full justify-center">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-400" />
        <span className="text-xs font-medium text-amber-700 dark:text-amber-400">Aguardando confirmação do pagamento...</span>
      </div>
      <p className="text-[10px] text-muted-foreground/60 text-center">O pagamento é confirmado automaticamente em alguns segundos</p>
    </div>

    {/* Trust badges */}
    <div className="flex items-center justify-center gap-4 pt-1">
      <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1"><ShieldCheck className="w-3 h-3" /> Seguro</span>
      <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1"><Lock className="w-3 h-3" /> Criptografado</span>
      <span className="text-[10px] text-muted-foreground/60">Banco Central</span>
    </div>
  </div>
);

export default PixPaymentStep;
