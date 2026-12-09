import { describe, expect, it } from 'vitest';
import { STATUS_USUARIO, statusUsuario } from './status-usuario';

describe('status do usuário', () => {
  it('tem rótulo e tom para cada status', () => {
    expect(STATUS_USUARIO).toEqual(['ATIVO', 'BLOQUEADO']);
    expect(statusUsuario.ATIVO).toEqual({ rotulo: 'Ativo', tom: 'sucesso' });
    expect(statusUsuario.BLOQUEADO).toEqual({ rotulo: 'Bloqueado', tom: 'erro' });
  });
});
