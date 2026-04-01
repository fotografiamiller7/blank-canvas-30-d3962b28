import { Loader2, CheckCircle, XCircle } from "lucide-react";

export const PaymentProcessing = () => (
  <div className="flex flex-col items-center gap-4 py-8">
    <Loader2 className="w-10 h-10 text-primary animate-spin" />
    <p className="text-sm text-muted-foreground">Processando pagamento...</p>
  </div>
);

export const PaymentApproved = ({ tokenLabel, onClose }: { tokenLabel: string; onClose: () => void }) => (
  <div className="flex flex-col items-center gap-4 py-8">
    <CheckCircle className="w-12 h-12 text-green-600" />
    <p className="text-base font-semibold text-foreground">Pagamento aprovado!</p>
    <p className="text-sm text-muted-foreground text-center">Seu token {tokenLabel} foi gerado e adicionado à sua lista.</p>
    <button onClick={onClose} className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2 rounded-md transition-colors text-sm font-medium">Fechar</button>
  </div>
);

export const PaymentError = ({ onRetry }: { onRetry: () => void }) => (
  <div className="flex flex-col items-center gap-4 py-8">
    <XCircle className="w-12 h-12 text-destructive" />
    <p className="text-base font-semibold text-foreground">Erro no pagamento</p>
    <p className="text-sm text-muted-foreground text-center">Não foi possível processar o pagamento. Tente novamente.</p>
    <button onClick={onRetry} className="bg-secondary hover:bg-secondary/80 text-secondary-foreground px-6 py-2 rounded-md transition-colors text-sm font-medium">Tentar novamente</button>
  </div>
);
