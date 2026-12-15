import { ProductInput } from './models';

/** Cria um cartão vazio. Única fonte da forma de um `ProductInput` novo. */
export function createCard(id: number, defaultUnit: string): ProductInput {
  return {
    id,
    priceCents: 0,
    qty: '',
    unit: defaultUnit,
    rolls: '',
    meters: '',
    layers: 1,
  };
}
