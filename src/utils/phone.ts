// Numéros Mobile Money camerounais : 9 chiffres commençant par 6 (+237 facultatif).
// Même règle que public.normalize_cm_phone côté base.
export function normalizeCmPhone(input: string): string | null {
  const cleaned = input.replace(/[\s.\-()]/g, '').replace(/^(\+|00)/, '');
  if (!/^(237)?6\d{8}$/.test(cleaned)) return null;
  return cleaned.length === 9 ? `237${cleaned}` : cleaned;
}

export function isValidCmPhone(input: string): boolean {
  return normalizeCmPhone(input) !== null;
}

export function formatCmPhone(input: string): string {
  const n = normalizeCmPhone(input);
  if (!n) return input;
  const l = n.slice(3);
  return `+237 ${l.slice(0, 1)} ${l.slice(1, 3)} ${l.slice(3, 5)} ${l.slice(5, 7)} ${l.slice(7, 9)}`;
}
