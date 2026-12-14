import { describe, expect, it } from 'vitest';
import { D, parseDecimal, sanitizeDecimalInput, sanitizeIntegerInput } from './decimal';
import { formatBRL, formatCentsField, formatNumber, priceCentsFromInput } from './money';

describe('máscara de preço', () => {
  it('digitar 1590 vira 15,90', () => {
    expect(priceCentsFromInput('1590')).toBe(1590);
    expect(formatCentsField(1590)).toBe('15,90');
  });
  it('digitação progressiva', () => {
    expect(formatCentsField(priceCentsFromInput('1'))).toBe('0,01');
    expect(formatCentsField(priceCentsFromInput('15'))).toBe('0,15');
    expect(formatCentsField(priceCentsFromInput('159'))).toBe('1,59');
  });
  it('re-aplicar a máscara sobre o texto formatado é estável', () => {
    expect(priceCentsFromInput('15,90')).toBe(1590);
    expect(priceCentsFromInput('R$ 15,90')).toBe(1590);
  });
  it('ignora letras, zeros à esquerda e vazio', () => {
    expect(priceCentsFromInput('abc')).toBe(0);
    expect(priceCentsFromInput('0005')).toBe(5);
    expect(formatCentsField(0)).toBe('');
  });
  it('limita tamanho', () => {
    expect(priceCentsFromInput('12345678901234')).toBe(123456789);
  });
  it('formata moeda com milhar', () => {
    expect(formatBRL(new D('15.9'))).toBe('R$ 15,90');
    expect(formatBRL(new D('1234.5'))).toBe('R$ 1.234,50');
  });
});

describe('RN02 arredondamento só na exibição', () => {
  it('2 casas half-up', () => {
    expect(formatNumber(new D('1.005'))).toBe('1,01');
    expect(formatNumber(new D('2.675'))).toBe('2,68');
    expect(formatNumber(new D('6.08333333'))).toBe('6,08');
  });
});

describe('quantidade com vírgula', () => {
  it('parse', () => {
    expect(parseDecimal('1,5')!.toString()).toBe('1.5');
    expect(parseDecimal('700')!.toString()).toBe('700');
    expect(parseDecimal('2,')!.toString()).toBe('2');
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
  });
  it('sanitiza', () => {
    expect(sanitizeDecimalInput('1.5')).toBe('1,5');
    expect(sanitizeDecimalInput('1,5,3')).toBe('1,53');
    expect(sanitizeDecimalInput('a7b0c0')).toBe('700');
    expect(sanitizeIntegerInput('1a2,5')).toBe('125');
  });
});
