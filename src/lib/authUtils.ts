import { AlertCircle } from "lucide-react";

// ─── Types ───────────────────────────────────────────────────
export type FieldErrors = Partial<
  Record<"username" | "fullName" | "cpf" | "email" | "phone" | "password" | "confirmPassword" | "otp", string>
>;

// ─── Constants ───────────────────────────────────────────────
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ALLOWED_EMAIL_DOMAINS = ["gmail.com", "hotmail.com", "icloud.com"];

// ─── Bot pattern detection (client-side) ────────────────────
const SUSPICIOUS_USERNAME_PREFIXES = ["ql_", "bot_", "test_", "tmp_", "auto_", "fake_"];

// Detect gibberish: no vowels, or very low vowel ratio in short strings
const isGibberishUsername = (name: string): boolean => {
  const lower = name.toLowerCase().replace(/[^a-z]/g, "");
  if (lower.length < 3) return false;
  const vowels = (lower.match(/[aeiou]/g) || []).length;
  const ratio = vowels / lower.length;
  // Pure consonant strings like "dsfdf", "sfddf", "bqmctz"
  if (ratio < 0.15 && lower.length >= 4) return true;
  // Very short repeated-looking gibberish (e.g. "dsfdf" — 5 chars, <2 vowels)
  if (lower.length <= 6 && vowels <= 1) return true;
  return false;
};

// Detect random alphanumeric strings like "gyzmx4un327", "4uwudv38181"
const isRandomAlphanumeric = (name: string): boolean => {
  const lower = name.toLowerCase().trim();
  // Mix of letters and digits with no clear word pattern, length 6+
  if (lower.length >= 6 && /^[a-z0-9]+$/i.test(lower)) {
    const digits = (lower.match(/\d/g) || []).length;
    const letters = (lower.match(/[a-z]/g) || []).length;
    // Has both letters and digits mixed together
    if (digits >= 2 && letters >= 2) {
      const vowels = (lower.match(/[aeiou]/g) || []).length;
      const letterRatio = vowels / Math.max(letters, 1);
      // Low vowel ratio among letters = random
      if (letterRatio < 0.25) return true;
    }
  }
  return false;
};

export const validateUsernamePattern = (username: string): string | null => {
  const lower = username.toLowerCase().trim();
  if (SUSPICIOUS_USERNAME_PREFIXES.some(p => lower.startsWith(p))) {
    return "Nome de usuário inválido";
  }
  // Short prefix + underscore + random alphanumeric
  if (/^[a-z]{1,4}_[a-z0-9]{6,}$/i.test(lower)) {
    return "Nome de usuário inválido";
  }
  // Gibberish detection
  if (isGibberishUsername(lower)) {
    return "Use um nome de usuário real e legível";
  }
  // Random alphanumeric detection
  if (isRandomAlphanumeric(lower)) {
    return "Use um nome de usuário real e legível";
  }
  return null;
};

export const validateEmailPattern = (email: string): string | null => {
  const localPart = email.split("@")[0]?.toLowerCase() || "";
  // 10+ consecutive digits (timestamp pattern)
  if (/\d{10,}/.test(localPart)) {
    return "E-mail inválido";
  }
  // High digit ratio in long local part
  if (localPart.length > 15) {
    const digitCount = (localPart.match(/\d/g) || []).length;
    if (digitCount / localPart.length > 0.4) {
      return "E-mail inválido";
    }
  }
  return null;
};

// ─── Domain validation ──────────────────────────────────────
export const validateEmailDomain = (email: string): string | null => {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain || !ALLOWED_EMAIL_DOMAINS.includes(domain)) {
    return "Apenas e-mails Gmail, Hotmail ou iCloud são aceitos";
  }
  return null;
};

// ─── Helpers ─────────────────────────────────────────────────
export const rawPhone = (countryCode: string, digits: string) =>
  countryCode + digits.replace(/\D/g, "");

export const translateAuthError = (msg: string): string => {
  if (!msg) return "Erro desconhecido";
  const lower = msg.toLowerCase();
  if (lower.includes("invalid login credentials")) return "E-mail ou senha incorretos";
  if (lower.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar";
  if (lower.includes("user already registered") || lower.includes("already registered")) return "Este e-mail já está cadastrado";
  if (lower.includes("password should be") || lower.includes("signup requires a valid password")) return "A senha deve ter no mínimo 6 caracteres";
  if (lower.includes("email rate limit exceeded") || lower.includes("rate limit")) return "Muitas tentativas. Aguarde alguns minutos.";
  if (lower.includes("unable to validate email") || lower.includes("invalid email")) return "E-mail inválido";
  if (lower.includes("network") || lower.includes("fetch") || lower.includes("failed to fetch")) return "Erro de conexão. Verifique sua internet.";
  if (lower.includes("timeout")) return "Tempo de conexão esgotado. Tente novamente.";
  if (lower.includes("phone already") || lower.includes("telefone já") || lower.includes("409")) return "Este número de telefone já está cadastrado";
  if (lower.includes("cpf já") || lower.includes("cpf already")) return "Este CPF já está cadastrado";
  if (lower.includes("too many requests") || lower.includes("429")) return "Muitas tentativas. Aguarde antes de tentar novamente.";
  if (lower.includes("invalid otp") || lower.includes("código inválido")) return "Código inválido. Verifique e tente novamente.";
  if (lower.includes("otp expired") || lower.includes("expirado")) return "Código expirado. Solicite um novo código.";
  return msg;
};

export const getEdgeFunctionError = async (error: any, data: any): Promise<string> => {
  if (data?.error) return data.error;
  if (error?.context) {
    try {
      const body = await error.context.json();
      return body?.error || error.message;
    } catch {
      return error.message;
    }
  }
  return error?.message || "Erro desconhecido";
};

export const getPasswordStrength = (pw: string): { level: number; label: string; color: string } => {
  if (!pw) return { level: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { level: 1, label: "Fraca", color: "bg-destructive" };
  if (score <= 2) return { level: 2, label: "Razoável", color: "bg-amber-500" };
  if (score <= 3) return { level: 3, label: "Boa", color: "bg-yellow-500" };
  if (score <= 4) return { level: 4, label: "Forte", color: "bg-emerald-500" };
  return { level: 5, label: "Muito forte", color: "bg-emerald-600" };
};

export const buildInputClass = (
  field: keyof FieldErrors,
  base: string,
  errors: FieldErrors,
  shakeFields?: Set<string>
) =>
  `${base} ${errors[field] ? "border-destructive focus:ring-destructive" : "border-border focus:ring-ring"} ${shakeFields?.has(field) ? "animate-shake" : ""}`;
