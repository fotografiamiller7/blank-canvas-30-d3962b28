declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
  }
}

const CONVERSION_ID = "AW-17977446760";
const PURCHASE_LABEL = "AW-17977446760/J_HECN6-kv8bEOiiqPxC";

export const trackGoogleConversion = (params?: { value?: number; currency?: string; transactionId?: string }) => {
  if (typeof window.gtag !== "function") return;
  window.gtag("event", "conversion", {
    send_to: PURCHASE_LABEL,
    ...(params?.value != null && {
      value: params.value,
      currency: params.currency || "BRL",
    }),
    ...(params?.transactionId && {
      transaction_id: params.transactionId,
    }),
  });
};
