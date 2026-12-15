import { describe, expect, it } from 'vitest';
import { bmDeTeste, wabaDeTeste } from '@/testes/meta';
import {
  avisosDaConexao,
  ehUrlDeLoginMeta,
  lerRetornoMeta,
  mensagemConectadas,
} from './login-meta';

describe('login da Meta (spec 006)', () => {
  it('(RF04) só aceita https em www.facebook.com', () => {
    expect(ehUrlDeLoginMeta('https://www.facebook.com/v27.0/dialog/oauth?state=e')).toBe(true);
    for (const url of [
      'http://www.facebook.com/v27.0/dialog/oauth',
      'https://www.facebook.com.evil.example/dialog/oauth',
      'https://www.facebook.com@evil.example/dialog/oauth',
      'https://alguem@www.facebook.com/dialog/oauth',
      'https://www.facebook.com:8443/dialog/oauth',
      'javascript:alert(1)',
      'nada',
    ]) {
      expect(ehUrlDeLoginMeta(url)).toBe(false);
    }
  });

  it('(RF05, RF07) lê o código com o state, ou a recusa', () => {
    const ler = (busca: string) => lerRetornoMeta(new URLSearchParams(busca));
    expect(ler('code=c&state=e')).toEqual({ tipo: 'codigo', codigo: 'c', estado: 'e' });
    expect(ler('error=access_denied&state=e')).toEqual({ tipo: 'recusado' });
    expect(ler('code=c')).toBeNull();
    expect(ler('')).toBeNull();
  });

  it('(RF06) mensagens no singular e no plural', () => {
    expect(mensagemConectadas(1)).toBe('Conta Meta conectada.');
    expect(mensagemConectadas(3)).toBe('3 contas Meta conectadas.');
    const conexao = {
      bm: bmDeTeste(),
      wabas: [wabaDeTeste()],
      reautorizada: false,
      contasLidas: true,
    };
    expect(avisosDaConexao({ conexoes: [conexao], contasIgnoradas: 0 })).toEqual([]);
    expect(avisosDaConexao({ conexoes: [conexao], contasIgnoradas: 1 })[0]).toContain(
      '1 conta do WhatsApp',
    );
    const [ignoradas, semLeitura] = avisosDaConexao({
      conexoes: [
        { ...conexao, contasLidas: false },
        { ...conexao, bm: bmDeTeste({ nome: null, metaBmId: '9' }), contasLidas: false },
      ],
      contasIgnoradas: 3,
    });
    expect(ignoradas).toContain('3 contas do WhatsApp');
    expect(semLeitura).toContain('Loja Exemplo BM, BM 9');
  });

  it('(RF14b) avisa as BMs lidas que não têm conta do WhatsApp', () => {
    const conexao = { bm: bmDeTeste(), wabas: [], reautorizada: false, contasLidas: true };
    const avisos = avisosDaConexao({
      conexoes: [
        conexao,
        { ...conexao, bm: bmDeTeste({ nome: null, metaBmId: '9' }) },
        { ...conexao, bm: bmDeTeste({ nome: 'Com conta' }), wabas: [wabaDeTeste()] },
      ],
      contasIgnoradas: 0,
    });
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toContain('encontrada em: Loja Exemplo BM, BM 9.');
  });
});
