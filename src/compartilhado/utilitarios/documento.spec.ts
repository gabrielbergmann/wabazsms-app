import { describe, expect, it } from 'vitest';
import {
  cnpjValido,
  cpfValido,
  documentoValido,
  mascararDocumento,
  normalizarDocumento,
} from './documento';

describe('cpfValido', () => {
  it('aceita CPF com dígitos corretos, com ou sem máscara', () => {
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('52998224725')).toBe(true);
  });

  it.each(['529.982.247-24', '111.111.111-11', '123', ''])('recusa %s', (cpf) => {
    expect(cpfValido(cpf)).toBe(false);
  });
});

describe('cnpjValido', () => {
  it('aceita CNPJ numérico', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
  });

  it('aceita CNPJ alfanumérico (exemplo oficial da Receita)', () => {
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true);
    expect(cnpjValido('12abc34501de35')).toBe(true);
  });

  it.each(['11.222.333/0001-82', '00.000.000/0000-00', '12.ABC.345/01DE-3A', '123'])(
    'recusa %s',
    (cnpj) => {
      expect(cnpjValido(cnpj)).toBe(false);
    },
  );
});

describe('documentoValido', () => {
  it('decide entre CPF e CNPJ pelo tamanho', () => {
    expect(documentoValido('529.982.247-25')).toBe(true);
    expect(documentoValido('11.222.333/0001-81')).toBe(true);
    expect(documentoValido('1234567')).toBe(false);
  });
});

describe('máscara', () => {
  it('normaliza', () => {
    expect(normalizarDocumento('12.abc.345/01de-35')).toBe('12ABC34501DE35');
  });

  it.each([
    ['529', '529'],
    ['5299822', '529.982.2'],
    ['52998224725', '529.982.247-25'],
    ['112223330001', '11.222.333/0001'],
    ['11222333000181', '11.222.333/0001-81'],
    ['12abc34501de35', '12.ABC.345/01DE-35'],
    ['1122233300018199', '11.222.333/0001-81'],
    ['', ''],
  ])('%s -> %s', (entrada, esperado) => {
    expect(mascararDocumento(entrada)).toBe(esperado);
  });
});
