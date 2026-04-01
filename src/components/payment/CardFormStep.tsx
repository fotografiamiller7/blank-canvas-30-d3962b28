import { CreditCard, Lock, ShieldCheck, Loader2 } from "lucide-react";

interface CardFormStepProps {
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  cardName: string;
  cardCpf: string;
  cardProcessing: boolean;
  formattedPrice: string;
  onCardNumberChange: (v: string) => void;
  onCardExpiryChange: (v: string) => void;
  onCardCvvChange: (v: string) => void;
  onCardNameChange: (v: string) => void;
  onCardCpfChange: (v: string) => void;
  onSubmit: () => void;
  onBack: () => void;
}

const inputClass = "w-full mt-1 h-10 rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all";

const CardFormStep = ({
  cardNumber, cardExpiry, cardCvv, cardName, cardCpf, cardProcessing, formattedPrice,
  onCardNumberChange, onCardExpiryChange, onCardCvvChange, onCardNameChange, onCardCpfChange,
  onSubmit, onBack,
}: CardFormStepProps) => (
  <div className="space-y-4">
    <div className="flex items-center justify-center gap-2 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg px-3 py-2">
      <ShieldCheck className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" />
      <span className="text-xs text-green-700 dark:text-green-400 font-medium">Pagamento seguro · Criptografia SSL 256-bit</span>
    </div>

    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Número do Cartão</label>
      <div className="relative">
        <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
        <input
          type="text" value={cardNumber}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, "").slice(0, 16);
            onCardNumberChange(raw.replace(/(\d{4})(?=\d)/g, "$1 "));
          }}
          placeholder="0000 0000 0000 0000"
          className={`${inputClass} pl-10 font-mono tracking-wider`}
          maxLength={19} inputMode="numeric"
        />
        <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/40" />
      </div>
    </div>

    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Validade</label>
        <input
          type="text" value={cardExpiry}
          onChange={(e) => {
            let val = e.target.value.replace(/\D/g, "");
            if (val.length >= 2) val = val.slice(0, 2) + "/" + val.slice(2);
            onCardExpiryChange(val.slice(0, 5));
          }}
          placeholder="MM/AA"
          className={`${inputClass} font-mono tracking-wider text-center`}
          maxLength={5} inputMode="numeric"
        />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">CVV</label>
        <input
          type="password" value={cardCvv}
          onChange={(e) => onCardCvvChange(e.target.value.replace(/\D/g, ""))}
          placeholder="•••"
          className={`${inputClass} font-mono tracking-widest text-center`}
          maxLength={4} inputMode="numeric"
        />
      </div>
    </div>

    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Nome no Cartão</label>
      <input type="text" value={cardName} onChange={(e) => onCardNameChange(e.target.value)} placeholder="Como aparece no cartão" className={`${inputClass} uppercase`} />
    </div>

    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">CPF do Titular</label>
      <input
        type="text" value={cardCpf}
        onChange={(e) => {
          const raw = e.target.value.replace(/\D/g, "").slice(0, 11);
          onCardCpfChange(raw.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"));
        }}
        placeholder="000.000.000-00"
        className={`${inputClass} font-mono`}
        maxLength={14} inputMode="numeric"
      />
    </div>

    <button onClick={onSubmit} disabled={cardProcessing || !cardNumber || !cardExpiry || !cardCvv || !cardName || !cardCpf}
      className="w-full flex items-center justify-center gap-2.5 bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed text-primary-foreground px-6 py-3 rounded-lg transition-all text-sm font-semibold shadow-md hover:shadow-lg">
      {cardProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
      Pagar {formattedPrice} com segurança
    </button>

    <div className="flex items-center justify-center gap-4 pt-1">
      <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1"><Lock className="w-3 h-3" /> SSL</span>
      <span className="text-[10px] text-muted-foreground/60">Mercado Pago</span>
      <span className="text-[10px] text-muted-foreground/60">PCI DSS</span>
    </div>

    <button onClick={onBack} className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors">← Voltar</button>
  </div>
);

export default CardFormStep;
