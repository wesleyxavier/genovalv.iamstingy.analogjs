import { describe, expect, it } from 'vitest';
import { createCard } from './card-factory';

describe('createCard', () => {
  it('cria um cartão vazio com id e unidade informados', () => {
    expect(createCard(7, 'ml')).toEqual({
      id: 7,
      priceCents: 0,
      qty: '',
      unit: 'ml',
      rolls: '',
      meters: '',
      layers: 1,
    });
  });
});
