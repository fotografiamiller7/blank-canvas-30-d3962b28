import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { usePaymentFlow } from "@/hooks/usePaymentFlow";
import PaymentMethodSelect from "./payment/PaymentMethodSelect";
import CardSelectStep from "./payment/CardSelectStep";
import CardFormStep from "./payment/CardFormStep";
import PixPaymentStep from "./payment/PixPaymentStep";
import { PaymentProcessing, PaymentApproved, PaymentError } from "./payment/PaymentStatusSteps";
import { useState } from "react";

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (key: { id: string; key: string; type: string; expires_at: string | null; created_at: string }) => void;
  userId: string;
  price?: number;
  tokenType?: "basic" | "pro" | "pack" | string;
  creditAmount?: number;
  isReseller?: boolean;
}

const PaymentModal = React.forwardRef<HTMLDivElement, PaymentModalProps>(
  ({ open, onClose, onSuccess, userId, price = 150, tokenType = "pro", creditAmount, isReseller }, ref) => {
    const tokenLabel = tokenType === "pack" ? `Pacote ${creditAmount || 50} créditos` : 
                       tokenType === "basic" ? "Premium" : 
                       tokenType === "pro" ? "PRO" : 
                       tokenType.startsWith("timed_") ? `${tokenType.split('_')[1]} Ilimitado` : tokenType;
    const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

    const pf = usePaymentFlow({ open, price, tokenType, tokenLabel, creditAmount, isReseller, onSuccess });

    const handleOpenChange = (o: boolean) => {
      if (!o) {
        // If PIX is active, ask for confirmation instead of closing
        if (pf.isPixActive) {
          setConfirmCloseOpen(true);
          return;
        }
        onClose();
      }
    };

    const handleConfirmClose = () => {
      setConfirmCloseOpen(false);
      pf.forceClose();
      onClose();
    };

    return (
      <>
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogContent
            ref={ref}
            className="bg-card border-border max-w-md w-[calc(100vw-2rem)]"
            onPointerDownOutside={(e) => { if (pf.isPixActive) e.preventDefault(); }}
            onEscapeKeyDown={(e) => { if (pf.isPixActive) e.preventDefault(); }}
            onInteractOutside={(e) => { if (pf.isPixActive) e.preventDefault(); }}
          >
            <DialogHeader>
              <DialogTitle className="text-foreground text-center text-lg font-heading">
                Token {tokenLabel} — {pf.formattedPrice}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 min-w-0 w-full">
              {pf.step === "select" && (
                <PaymentMethodSelect onPix={pf.handlePixPayment} onCard={() => pf.setStep("card_select")} pixReady={pf.gatewayReady} cardEnabled={pf.cardEnabled} />
              )}

              {pf.step === "card_select" && (
                <CardSelectStep
                  onNational={() => pf.setStep("card_form")}
                  onInternational={pf.handleStripePayment}
                  onBack={() => pf.setStep("select")}
                />
              )}

              {pf.step === "processing" && <PaymentProcessing />}

              {pf.step === "pix" && (
                <PixPaymentStep
                  tokenLabel={tokenLabel} tokenType={tokenType}
                  creditAmount={creditAmount} formattedPrice={pf.formattedPrice}
                  pixQrCode={pf.pixQrCode} pixQrCodeBase64={pf.pixQrCodeBase64}
                  copied={pf.copied} onCopy={pf.copyPixCode}
                />
              )}

              {pf.step === "card_form" && (
                <CardFormStep
                  cardNumber={pf.cardNumber} cardExpiry={pf.cardExpiry}
                  cardCvv={pf.cardCvv} cardName={pf.cardName} cardCpf={pf.cardCpf}
                  cardProcessing={pf.cardProcessing} formattedPrice={pf.formattedPrice}
                  onCardNumberChange={pf.setCardNumber} onCardExpiryChange={pf.setCardExpiry}
                  onCardCvvChange={pf.setCardCvv} onCardNameChange={pf.setCardName}
                  onCardCpfChange={pf.setCardCpf}
                  onSubmit={pf.handleCardPayment} onBack={() => pf.setStep("card_select")}
                />
              )}

              {pf.step === "approved" && <PaymentApproved tokenLabel={tokenLabel} onClose={onClose} />}
              {pf.step === "error" && <PaymentError onRetry={() => pf.setStep("select")} />}
            </div>
          </DialogContent>
        </Dialog>

        {/* Confirmation dialog when trying to close during active PIX */}
        <AlertDialog open={confirmCloseOpen} onOpenChange={setConfirmCloseOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Pagamento PIX em andamento</AlertDialogTitle>
              <AlertDialogDescription>
                Você tem um pagamento PIX pendente. Se fechar agora, precisará gerar um novo QR Code. 
                Tem certeza que deseja cancelar?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Continuar aguardando</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmClose} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Cancelar pagamento
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }
);

PaymentModal.displayName = "PaymentModal";
export default PaymentModal;
