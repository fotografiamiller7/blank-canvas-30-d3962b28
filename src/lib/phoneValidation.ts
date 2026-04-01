// Valid Brazilian area codes (DDDs)
const VALID_DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, // SP
  21, 22, 24, // RJ
  27, 28, // ES
  31, 32, 33, 34, 35, 37, 38, // MG
  41, 42, 43, 44, 45, 46, // PR
  47, 48, 49, // SC
  51, 53, 54, 55, // RS
  61, // DF
  62, 64, // GO
  63, // TO
  65, 66, // MT
  67, // MS
  68, // AC
  69, // RO
  71, 73, 74, 75, 77, // BA
  79, // SE
  81, 82, // PE/AL
  83, // PB
  84, // RN
  85, 88, // CE
  86, 89, // PI
  87, // PE
  91, 93, 94, // PA
  92, 97, // AM
  95, // RR
  96, // AP
  98, 99, // MA
]);

export interface PhoneValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates a Brazilian phone number in local format (without country code).
 * Expects 10-11 raw digits: DDD (2) + number (8-9).
 */
export function validateBrazilianPhone(digits: string): PhoneValidationResult {
  const clean = digits.replace(/\D/g, "");

  if (!clean) {
    return { valid: false, error: "Número de telefone é obrigatório" };
  }

  if (clean.length < 10 || clean.length > 11) {
    return { valid: false, error: "Número deve ter DDD + 8 ou 9 dígitos" };
  }

  const ddd = parseInt(clean.slice(0, 2), 10);
  if (!VALID_DDDS.has(ddd)) {
    return { valid: false, error: `DDD ${clean.slice(0, 2)} inválido` };
  }

  if (clean.length === 11 && clean[2] !== "9") {
    return { valid: false, error: "Celular com 9 dígitos deve começar com 9" };
  }

  const numberPart = clean.slice(2);
  if (/^(\d)\1+$/.test(numberPart)) {
    return { valid: false, error: "Número inválido" };
  }

  return { valid: true };
}

/**
 * Validates an international phone number.
 * @param countryCode - The country code (e.g. "55", "1", "351")
 * @param digits - The local phone digits (without country code)
 */
export function validateInternationalPhone(countryCode: string, digits: string): PhoneValidationResult {
  const clean = digits.replace(/\D/g, "");

  if (!clean) {
    return { valid: false, error: "Número de telefone é obrigatório" };
  }

  // For Brazil, use strict validation
  if (countryCode === "55") {
    return validateBrazilianPhone(clean);
  }

  // Generic international validation
  if (clean.length < 7) {
    return { valid: false, error: "Número muito curto" };
  }

  if (clean.length > 15) {
    return { valid: false, error: "Número muito longo" };
  }

  // Reject all repeated digits
  if (/^(\d)\1+$/.test(clean)) {
    return { valid: false, error: "Número inválido" };
  }

  return { valid: true };
}

/**
 * Validates a phone number with country code 55 (as stored/sent to APIs).
 * Expects 12-13 digits: 55 + DDD (2) + number (8-9).
 */
export function validateBrazilianPhoneWithCountryCode(phone: string): PhoneValidationResult {
  const clean = phone.replace(/\D/g, "");

  if (!clean.startsWith("55")) {
    return { valid: false, error: "Número deve iniciar com código do país 55" };
  }

  return validateBrazilianPhone(clean.slice(2));
}
