import { describe, expect, it } from 'vitest';
import { rotasPlataforma } from './rotas';

describe('rotasPlataforma', () => {
  it('toda rota exige o perfil de plataforma e a 2FA (RF01, RF02)', () => {
    for (const rota of rotasPlataforma) {
      expect(rota.handle).toMatchObject({ permissao: 'plataforma', segundoFator: 'plataforma' });
    }
    expect(rotasPlataforma.map((rota) => rota.path)).not.toContain('plataforma/ajustes');
  });

  it('cada página da plataforma carrega sob demanda (RNF01)', async () => {
    const paginas = rotasPlataforma.filter((rota) => typeof rota.lazy === 'function');
    expect(paginas).toHaveLength(13);
    for (const rota of paginas) {
      const carregar = rota.lazy as () => Promise<{ Component?: unknown }>;
      const modulo = await carregar();
      expect(typeof modulo.Component).toBe('function');
    }
  });

  it('redireciona os caminhos /admin das notificações (RF05)', async () => {
    async function destino(caminho: string, params: Record<string, string>) {
      const { loader } = rotasPlataforma.find((rota) => rota.path === caminho)!;
      if (typeof loader !== 'function') throw new Error(`${caminho} sem loader`);
      const resposta: unknown = await loader(
        { params, request: new Request('http://localhost/'), context: undefined } as never,
        undefined,
      );
      return resposta instanceof Response ? resposta.headers.get('Location') : null;
    }

    expect(await destino('admin/provedores', {})).toBe('/plataforma/provedores');
    expect(await destino('admin/recargas/:idRecarga', { idRecarga: 'abc' })).toBe(
      '/plataforma/recargas?status=EM_ANALISE&destaque=abc',
    );
  });
});
