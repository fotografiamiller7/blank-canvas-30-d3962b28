/**
 * CPF Validation - Brazilian Individual Taxpayer Registry
 */

export function cleanCPF(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

export function formatCPF(cpf: string): string {
  const digits = cleanCPF(cpf);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function validateCPF(cpf: string): { valid: boolean; error?: string } {
  const digits = cleanCPF(cpf);

  if (digits.length !== 11) {
    return { valid: false, error: "CPF deve ter 11 dígitos" };
  }

  // Reject all same digits
  if (/^(\d)\1{10}$/.test(digits)) {
    return { valid: false, error: "CPF inválido" };
  }

  // First check digit
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(digits[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== parseInt(digits[9])) {
    return { valid: false, error: "CPF inválido" };
  }

  // Second check digit
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(digits[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== parseInt(digits[10])) {
    return { valid: false, error: "CPF inválido" };
  }

  return { valid: true };
}
