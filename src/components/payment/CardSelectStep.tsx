interface CardSelectStepProps {
  onNational: () => void;
  onInternational: () => void;
  onBack: () => void;
}

const CardSelectStep = ({ onNational, onInternational, onBack }: CardSelectStepProps) => (
  <div className="space-y-3">
    <p className="text-sm text-muted-foreground text-center">Como deseja pagar com cartão?</p>
    <div className="grid grid-cols-2 gap-3">
      <button onClick={onNational} className="flex flex-col items-center gap-2 border border-border rounded-md p-4 hover:bg-secondary transition-colors">
        <span className="text-2xl">🇧🇷</span>
        <span className="text-sm font-medium text-foreground">Nacional</span>
        <span className="text-xs text-muted-foreground text-center">Mercado Pago</span>
      </button>
      <button onClick={onInternational} className="flex flex-col items-center gap-2 border border-border rounded-md p-4 hover:bg-secondary transition-colors">
        <span className="text-2xl">🌐</span>
        <span className="text-sm font-medium text-foreground">Internacional</span>
        <span className="text-xs text-muted-foreground text-center">Stripe</span>
      </button>
    </div>
    <button onClick={onBack} className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors">← Voltar</button>
  </div>
);

export default CardSelectStep;
