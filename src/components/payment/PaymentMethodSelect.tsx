import { QrCode, CreditCard, Loader2 } from "lucide-react";

interface PaymentMethodSelectProps {
  onPix: () => void;
  onCard: () => void;
  pixReady?: boolean;
  cardEnabled?: boolean;
}

const PaymentMethodSelect = ({ onPix, onCard, pixReady = true, cardEnabled = true }: PaymentMethodSelectProps) => {
  const showCard = pixReady && cardEnabled;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground text-center">Selecione a forma de pagamento:</p>
      <div className={`grid ${showCard ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
        <button onClick={onPix} disabled={!pixReady} className="flex flex-col items-center gap-2 border border-border rounded-md p-4 hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
          {pixReady ? <QrCode className="w-8 h-8 text-primary" /> : <Loader2 className="w-8 h-8 text-primary animate-spin" />}
          <span className="text-sm font-medium text-foreground">PIX</span>
          <span className="text-xs text-muted-foreground">{pixReady ? "Aprovação instantânea" : "Carregando..."}</span>
        </button>
        {showCard && (
          <button onClick={onCard} className="flex flex-col items-center gap-2 border border-border rounded-md p-4 hover:bg-secondary transition-colors">
            <CreditCard className="w-8 h-8 text-primary" />
            <span className="text-sm font-medium text-foreground">Cartão</span>
            <span className="text-xs text-muted-foreground">Crédito / Internacional</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default PaymentMethodSelect;
