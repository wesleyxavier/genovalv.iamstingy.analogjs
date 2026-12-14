import Decimal from 'decimal.js';

// RN09: aritmética decimal exata; arredondamento apenas na exibição.
// Precisão alta + uma única divisão por regra garantem ranking sem erro de ponto flutuante.
export const D = Decimal.clone({ precision: 60, rounding: Decimal.ROUND_HALF_UP });
export type Dec = InstanceType<typeof D>;

/** Converte texto com vírgula ("1,5") em Decimal. Retorna null se vazio/inválido. */
export function parseDecimal(text: string): Dec | null {
  const t = (text ?? '').trim().replace(/,$/, '').replace(',', '.');
  if (t === '' || !/^\d+(\.\d+)?$/.test(t)) return null;
  return new D(t);
}

/** Mantém só dígitos e uma vírgula (aceita ponto como vírgula). Limita o tamanho. */
export function sanitizeDecimalInput(raw: string, maxLen = 9): string {
  const cleaned = (raw ?? '').replace(/\./g, ',').replace(/[^\d,]/g, '');
  const i = cleaned.indexOf(',');
  const out = i === -1 ? cleaned : cleaned.slice(0, i + 1) + cleaned.slice(i + 1).replace(/,/g, '');
  return out.slice(0, maxLen);
}

/** Somente dígitos (rolos). */
export function sanitizeIntegerInput(raw: string, maxLen = 4): string {
  return (raw ?? '').replace(/\D/g, '').slice(0, maxLen);
}
