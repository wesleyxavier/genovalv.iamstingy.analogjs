import { D, Dec } from './decimal';

const MAX_PRICE_DIGITS = 9;

/** Máscara monetária: apenas dígitos viram centavos (1590 -> 1590 centavos = R$ 15,90). */
export function priceCentsFromInput(raw: string): number {
  const digits = (raw ?? '').replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_PRICE_DIGITS);
  return digits === '' ? 0 : Number(digits);
}

/** Formata número decimal em pt-BR com N casas (arredonda só aqui, half-up). */
export function formatNumber(value: Dec, places = 2): string {
  const fixed = value.toFixed(places, D.ROUND_HALF_UP);
  const [int, frac] = fixed.split('.');
  const withThousands = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return frac === undefined ? withThousands : `${withThousands},${frac}`;
}

/** Texto do campo de preço: "15,90" (vazio quando 0). */
export function formatCentsField(cents: number): string {
  return cents > 0 ? formatNumber(new D(cents).div(100), 2) : '';
}

/** "R$ 15,90" */
export function formatBRL(value: Dec): string {
  return `R$ ${formatNumber(value, 2)}`;
}

export function centsToDecimal(cents: number): Dec {
  return new D(cents).div(100);
}
