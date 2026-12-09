import { describe, expect, it } from 'vitest';
import { ativacaoDeTeste } from '@/testes/meta';
import { etapaAtivacao, etapasDaAtivacao, statusAtivacao } from './rotulos-ativacao';

const SEM_ETAPAS = {
  numeroAdicionadoEm: null,
  codigoSolicitadoEm: null,
  codigoRecebidoEm: null,
  codigoConfirmadoEm: null,
  registradoEm: null,
  falhouEm: null,
};

describe('rótulos e etapas da ativação', () => {
  it('cobre os enums do contrato', () => {
    expect(etapaAtivacao.AGUARDANDO_NUMERO).toBe('Aguardando o número');
    expect(etapaAtivacao.REGISTRADO).toBe('Número registrado');
    expect(statusAtivacao.EM_ANDAMENTO).toEqual({
      rotulo: 'Em andamento',
      tom: 'alerta',
      pulsar: true,
    });
    expect(statusAtivacao.FALHOU.tom).toBe('erro');
  });

  it('em CODIGO_SOLICITADO, duas concluídas com horário e "Código recebido" como atual', () => {
    const etapas = etapasDaAtivacao(ativacaoDeTeste());
    expect(etapas.map((etapa) => [etapa.rotulo, etapa.estado])).toEqual([
      ['Número adicionado na WABA', 'concluida'],
      ['Código pedido à Meta', 'concluida'],
      ['Código recebido', 'atual'],
      ['Código confirmado', 'pendente'],
      ['Número registrado', 'pendente'],
    ]);
    expect(etapas[1]?.ocorridaEm).toBe('2026-12-03T15:00:03.000Z');
  });

  it('aguardando o número, a primeira etapa é a atual', () => {
    const etapas = etapasDaAtivacao({ status: 'EM_ANDAMENTO', etapas: SEM_ETAPAS });
    expect(etapas[0]?.estado).toBe('atual');
    expect(etapas.slice(1).every((etapa) => etapa.estado === 'pendente')).toBe(true);
  });

  it('com FALHOU, a etapa que não chegou é a falha, com o horário da falha', () => {
    const etapas = etapasDaAtivacao({
      status: 'FALHOU',
      etapas: {
        ...SEM_ETAPAS,
        numeroAdicionadoEm: '2026-12-03T15:00:02.000Z',
        falhouEm: '2026-12-03T15:00:04.000Z',
      },
    });
    expect(etapas[1]).toMatchObject({ estado: 'falha', ocorridaEm: '2026-12-03T15:00:04.000Z' });
    expect(etapas[2]?.estado).toBe('pendente');
  });

  it('concluída sem horário de alguma etapa não destaca nenhuma como atual', () => {
    const etapas = etapasDaAtivacao({
      status: 'CONCLUIDA',
      etapas: { ...SEM_ETAPAS, registradoEm: '2026-12-03T15:01:00.000Z' },
    });
    expect(etapas.filter((etapa) => etapa.estado === 'atual')).toEqual([]);
    expect(etapas.at(-1)?.estado).toBe('concluida');
  });
});
