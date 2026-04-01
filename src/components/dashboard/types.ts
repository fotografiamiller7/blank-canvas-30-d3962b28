export interface UserKey {
  id: string;
  key: string;
  type: string;
  expires_at: string | null;
  created_at: string;
  use_count: number;
  command_count: number;
  credit_limit: number | null;
}

export interface PackOption {
  credits: number;
  price: number;
  key: string;
}

export interface TimedOption {
  duration: string;
  price: number;
  key: string;
}

export const isExpired = (expiresAt: string | null) => {
  if (!expiresAt) return false;
  return new Date(expiresAt) < new Date();
};

export const generateTokenString = (prefix: string) => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const segment = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${prefix}-${segment()}-${segment()}-${segment()}`;
};

export const loadMercadoPagoSDK = () => {
  if (document.getElementById("mercadopago-sdk")) return;
  const script = document.createElement("script");
  script.id = "mercadopago-sdk";
  script.src = "https://sdk.mercadopago.com/js/v2";
  script.async = true;
  document.head.appendChild(script);
};
