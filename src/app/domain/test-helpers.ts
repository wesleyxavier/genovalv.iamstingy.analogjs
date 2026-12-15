import { ProductInput } from './models';

let seq = 0;
export function card(p: Partial<ProductInput> = {}): ProductInput {
  return {
    id: ++seq,
    priceCents: 0,
    qty: '',
    unit: 'g',
    rolls: '',
    meters: '',
    layers: 1,
    ...p,
  };
}
