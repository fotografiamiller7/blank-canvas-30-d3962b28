import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { trackAddToCart, trackInitiateCheckout, trackPurchase } from "@/lib/metaTracking";
import { trackGoogleConversion } from "@/lib/googleAdsTracking";

export type PaymentStep = "select" | "card_select" | "processing" | "pix" | "card_form" | "approved" | "error";
export type PaymentGateway = "mercadopago" | "versellpay" | "hybrid" | "stripe";

const PIX_STORAGE_KEY = "nexus_pix_payment";

interface PixPersisted {
  orderId: string;
  pixQrCode: string;
  pixQrCodeBase64: string;
  gateway: "mercadopago" | "versellpay" | "stripe";
  tokenType: string;
  tokenLabel: string;
  price: number;
  creditAmount?: number;
  createdAt: number;
}

function savePixState(state: PixPersisted) {
  try { sessionStorage.setItem(PIX_STORAGE_KEY, JSON.stringify(state)); } catch {}
}

function loadPixState(): PixPersisted | null {
  try {
    const raw = sessionStorage.getItem(PIX_STORAGE_KEY);
    if (!raw) return null;
    const state: PixPersisted = JSON.parse(raw);
    // Expire after 30 minutes
    if (Date.now() - state.createdAt > 30 * 60 * 1000) {
      sessionStorage.removeItem(PIX_STORAGE_KEY);
      return null;
    }
    return state;
  } catch { return null; }
}

function clearPixState() {
  try { sessionStorage.removeItem(PIX_STORAGE_KEY); } catch {}
}

interface UsePaymentFlowOptions {
  open: boolean;
  price: number;
  tokenType: "basic" | "pro" | "pack" | string;
  tokenLabel: string;
  creditAmount?: number;
  isReseller?: boolean;
  onSuccess: (key: any) => void;
}

export const usePaymentFlow = ({ open, price, tokenType, tokenLabel, creditAmount, isReseller, onSuccess }: UsePaymentFlowOptions) => {
  const [step, setStep] = useState<PaymentStep>("select");
  const [pixQrCode, setPixQrCode] = useState("");
  const [pixQrCodeBase64, setPixQrCodeBase64] = useState("");
  const [orderId, setOrderId] = useState("");
  const [copied, setCopied] = useState(false);
  const [polling, setPolling] = useState(false);
  const [pixGateway, setPixGateway] = useState<PaymentGateway | null>(null);
  const [cardEnabled, setCardEnabled] = useState(false);
  const [usedGateway, setUsedGateway] = useState<"mercadopago" | "versellpay" | "stripe">("mercadopago");

  // Card state
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardCpf, setCardCpf] = useState("");
  const [cardProcessing, setCardProcessing] = useState(false);

  const formattedPrice = `R$${price.toFixed(2).replace('.', ',')}`;

  // Whether modal is in a non-closeable state
  const isPixActive = step === "pix" || step === "processing";

  // Track if we already restored from storage this session
  const restoredRef = useRef(false);

  // Restore persisted PIX state on open
  useEffect(() => {
    if (!open) {
      restoredRef.current = false;
      return;
    }
    if (restoredRef.current) return;
    restoredRef.current = true;

    const persisted = loadPixState();
    if (persisted && persisted.tokenType === tokenType) {
      setOrderId(persisted.orderId);
      setPixQrCode(persisted.pixQrCode);
      setPixQrCodeBase64(persisted.pixQrCodeBase64);
      setUsedGateway(persisted.gateway);
      setStep("pix");
      setPolling(true);
      toast({ title: "Pagamento PIX pendente", description: "Seu QR Code ainda está ativo. Aguardando confirmação." });
    }
  }, [open, tokenType]);

  // Reset on close — only if not in PIX active state
  useEffect(() => {
    if (!open && !isPixActive) {
      setStep("select"); setPixQrCode(""); setPixQrCodeBase64(""); setOrderId("");
      setCopied(false); setPolling(false);
      setCardNumber(""); setCardExpiry(""); setCardCvv(""); setCardName(""); setCardCpf("");
      setCardProcessing(false);
      return;
    }
    if (open) {
      trackAddToCart({ value: price, currency: "BRL", content_name: `Token ${tokenLabel}` });
      supabase.from("app_settings").select("key, value").in("key", ["pix_payment_gateway", "card_payment_gateway"]).then(({ data }) => {
        const pix = data?.find(s => s.key === "pix_payment_gateway");
        setPixGateway((pix?.value as PaymentGateway) || "versellpay");
        const card = data?.find(s => s.key === "card_payment_gateway");
        setCardEnabled(!!card && card.value !== "none");
      });
    }
  }, [open]);

  // Clear persisted state when payment completes or errors
  useEffect(() => {
    if (step === "approved" || step === "error" || step === "select") {
      clearPixState();
    }
  }, [step]);

  // ─── PIX ─────────────────────────────────────────────────
  const gatewayReady = pixGateway !== null;

  const handlePixPayment = async () => {
    if (!gatewayReady) {
      toast({ title: "Aguarde", description: "Carregando configuração de pagamento...", variant: "destructive" });
      return;
    }
    trackInitiateCheckout({ value: price, currency: "BRL" });
    setStep("processing");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      let data: any;
      if (pixGateway === "versellpay") {
        data = await supabase.functions.invoke("create-payment-versell", { body: { token_type: tokenType, credit_amount: creditAmount, is_reseller: isReseller } }).then(r => { if (r.error) throw r.error; return r.data; });
        setUsedGateway("versellpay");
      } else if (pixGateway === "mercadopago") {
        data = await supabase.functions.invoke("create-payment", { body: { payment_method: "pix", token_type: tokenType, credit_amount: creditAmount, is_reseller: isReseller } }).then(r => { if (r.error) throw r.error; return r.data; });
        setUsedGateway("mercadopago");
      } else {
        try {
          data = await supabase.functions.invoke("create-payment", { body: { payment_method: "pix", token_type: tokenType, credit_amount: creditAmount, is_reseller: isReseller } }).then(r => { if (r.error) throw r.error; return r.data; });
          setUsedGateway("mercadopago");
        } catch {
          toast({ title: "Aviso", description: "Gateway principal indisponível, usando alternativo." });
          data = await supabase.functions.invoke("create-payment-versell", { body: { token_type: tokenType, credit_amount: creditAmount, is_reseller: isReseller } }).then(r => { if (r.error) throw r.error; return r.data; });
          setUsedGateway("versellpay");
        }
      }
      setOrderId(data.order_id); setPixQrCode(data.qr_code || ""); setPixQrCodeBase64(data.qr_code_base64 || "");
      setStep("pix"); setPolling(true);

      // Persist PIX state
      const gw = pixGateway === "versellpay" ? "versellpay" as const : "mercadopago" as const;
      savePixState({
        orderId: data.order_id,
        pixQrCode: data.qr_code || "",
        pixQrCodeBase64: data.qr_code_base64 || "",
        gateway: gw,
        tokenType,
        tokenLabel,
        price,
        creditAmount,
        createdAt: Date.now(),
      });
    } catch (err) {
      console.error("PIX error:", err);
      toast({ title: "Erro", description: "Falha ao gerar pagamento PIX.", variant: "destructive" });
      setStep("error");
    }
  };

  // ─── Card (MP) ───────────────────────────────────────────
  const handleCardPayment = async () => {
    setCardProcessing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const mp = (window as any).MercadoPago;
      if (!mp) { toast({ title: "Erro", description: "SDK do Mercado Pago não carregado.", variant: "destructive" }); setCardProcessing(false); return; }

      const { data: mpKeySetting } = await supabase.from("app_settings").select("value").eq("key", "mercadopago_public_key").single();
      if (!mpKeySetting?.value) { toast({ title: "Erro", description: "Chave pública do Mercado Pago não configurada.", variant: "destructive" }); setCardProcessing(false); return; }

      const mpInstance = new mp(mpKeySetting.value, { locale: "pt-BR" });
      const [expMonth, expYear] = cardExpiry.split("/").map(s => s.trim());
      const cardTokenResult = await mpInstance.createCardToken({
        cardNumber: cardNumber.replace(/\s/g, ""), cardholderName: cardName,
        cardExpirationMonth: expMonth, cardExpirationYear: expYear?.length === 2 ? `20${expYear}` : expYear,
        securityCode: cardCvv, identificationType: "CPF", identificationNumber: cardCpf.replace(/\D/g, ""),
      });
      if (!cardTokenResult?.id) throw new Error("Failed to tokenize card");

      setStep("processing"); setUsedGateway("mercadopago");
      const { data, error } = await supabase.functions.invoke("create-payment", {
        body: { payment_method: "credit_card", card_token: cardTokenResult.id, installments: 1, token_type: tokenType, credit_amount: creditAmount, is_reseller: isReseller },
      });
      if (error) throw error;

      if (data.status === "approved" || data.status === "paid") {
        trackPurchase({ value: price, currency: "BRL", content_name: `Token ${tokenLabel}` });
        trackGoogleConversion({ value: price, currency: "BRL" });
        if (data.key) onSuccess(data.key);
        setStep("approved");
        toast({ title: "Pagamento aprovado!", description: `Seu token ${tokenLabel} foi gerado.` });
      } else {
        setOrderId(data.order_id); setPolling(true); setStep("processing");
      }
    } catch (err: any) {
      console.error("Card error:", err);
      toast({ title: "Erro no pagamento", description: err?.message || "Falha ao processar cartão.", variant: "destructive" });
      setStep("error");
    } finally { setCardProcessing(false); }
  };

  // ─── Stripe ──────────────────────────────────────────────
  const handleStripePayment = async () => {
    setStep("processing");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");
      trackInitiateCheckout({ value: price, currency: "BRL" });
      const { data, error } = await supabase.functions.invoke("create-payment-stripe", {
        body: { token_type: tokenType, credit_amount: creditAmount, currency: "brl", is_reseller: isReseller },
      });
      if (error) throw error;
      if (data?.checkout_url) {
        window.open(data.checkout_url, "_blank");
        setOrderId(data.order_id || ""); setUsedGateway("stripe"); setStep("select");
        toast({ title: "Stripe Checkout", description: "Complete o pagamento na aba que foi aberta. Sua chave será gerada automaticamente." });
      } else throw new Error("No checkout URL returned");
    } catch (err: any) {
      console.error("Stripe error:", err);
      toast({ title: "Erro", description: "Falha ao iniciar pagamento via Stripe.", variant: "destructive" });
      setStep("error");
    }
  };

  // ─── Polling ─────────────────────────────────────────────
  const checkPayment = useCallback(async () => {
    if (!orderId) return;
    try {
      const fnName = usedGateway === "versellpay" ? "check-payment-versell" : "check-payment";
      const { data, error } = await supabase.functions.invoke(fnName, { body: { order_id: orderId } });
      if (error) throw error;
      if (data.status === "approved" || data.status === "paid" || data.status === "processed") {
        setPolling(false);
        clearPixState();
        trackPurchase({ value: price, currency: "BRL", content_name: `Token ${tokenLabel}` });
        trackGoogleConversion({ value: price, currency: "BRL" });
        if (data.key) onSuccess(data.key);
        setStep("approved");
        toast({ title: "Pagamento aprovado!", description: `Seu token ${tokenLabel} foi gerado.` });
      }
    } catch (err) { console.error("Check payment error:", err); }
  }, [orderId, usedGateway, onSuccess, tokenLabel]);

  useEffect(() => {
    if (!polling || !orderId) return;
    const interval = setInterval(checkPayment, 5000);
    return () => clearInterval(interval);
  }, [polling, orderId, checkPayment]);

  const copyPixCode = () => {
    if (pixQrCode) {
      navigator.clipboard.writeText(pixQrCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Force-close: user explicitly confirms they want to cancel
  const forceClose = () => {
    clearPixState();
    setStep("select"); setPixQrCode(""); setPixQrCodeBase64(""); setOrderId("");
    setCopied(false); setPolling(false);
  };

  return {
    step, setStep, formattedPrice, gatewayReady, cardEnabled,
    pixQrCode, pixQrCodeBase64, copied,
    cardNumber, setCardNumber, cardExpiry, setCardExpiry,
    cardCvv, setCardCvv, cardName, setCardName, cardCpf, setCardCpf,
    cardProcessing,
    handlePixPayment, handleCardPayment, handleStripePayment,
    copyPixCode,
    isPixActive,
    forceClose,
  };
};
