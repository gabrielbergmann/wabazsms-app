import { describe, expect, it } from 'vitest';
import { ehStatusLanding, STATUS_LANDING, statusLanding } from './status-landing';

describe('status da landing', () => {
  it('tem rótulo e tom para cada status; só a publicada tem ponto', () => {
    expect(STATUS_LANDING).toEqual(['RASCUNHO', 'PUBLICADA', 'VENCIDA', 'RETIRADA', 'APAGADA']);
    expect(statusLanding.RASCUNHO).toEqual({ rotulo: 'Rascunho', tom: 'neutro' });
    expect(statusLanding.PUBLICADA).toEqual({ rotulo: 'Publicada', tom: 'sucesso', ponto: true });
    expect(statusLanding.VENCIDA).toEqual({ rotulo: 'Vencida', tom: 'alerta' });
    expect(statusLanding.RETIRADA).toEqual({ rotulo: 'Retirada', tom: 'erro' });
    expect(statusLanding.APAGADA).toEqual({ rotulo: 'Apagada', tom: 'contorno' });
  });

  it('reconhece só os valores do enum', () => {
    expect(ehStatusLanding('PUBLICADA')).toBe(true);
    expect(ehStatusLanding('publicada')).toBe(false);
  });
});
