import { describe, expect, it } from 'vitest';
import {
  rotuloLimite,
  seloQualidade,
  seloSaude,
  seloStatusNome,
  seloStatusNumero,
  situacaoConta,
  statusBm,
} from './rotulos-meta';

describe('rótulos da Meta (RF15)', () => {
  it('qualidade GREEN é "Alta" e valor fora do mapa é "Desconhecida" neutro com o valor bruto', () => {
    expect(seloQualidade('GREEN')).toEqual({ rotulo: 'Alta', tom: 'sucesso' });
    expect(seloQualidade('YELLOW').rotulo).toBe('Média');
    expect(seloQualidade('RED')).toEqual({ rotulo: 'Baixa', tom: 'erro' });
    expect(seloQualidade('UNKNOWN')).toEqual({
      rotulo: 'Desconhecida',
      tom: 'neutro',
      valorBruto: 'UNKNOWN',
    });
    expect(seloQualidade(null)).toEqual({ rotulo: 'Desconhecida', tom: 'neutro' });
  });

  it('saúde, status do número e do nome nunca viram sucesso quando desconhecidos', () => {
    expect(seloSaude('AVAILABLE').rotulo).toBe('Disponível');
    expect(seloSaude('LIMITED').tom).toBe('alerta');
    expect(seloSaude('BLOCKED')).toEqual({ rotulo: 'Sem envio de mensagens', tom: 'erro' });
    expect(seloSaude('OUTRO').tom).toBe('neutro');
    expect(seloSaude('')).toEqual({ rotulo: 'Desconhecida', tom: 'neutro' });
    expect(seloStatusNumero('CONNECTED')).toEqual({ rotulo: 'Conectado', tom: 'sucesso' });
    expect(seloStatusNumero('MIGRATED')).toEqual({
      rotulo: 'Desconhecido',
      tom: 'neutro',
      valorBruto: 'MIGRATED',
    });
    expect(seloStatusNome('PENDING_REVIEW').rotulo).toBe('Em análise');
    expect(seloStatusNome(null).rotulo).toBe('Desconhecido');
  });

  it('status da BM e situação da conta cobrem os enums do contrato', () => {
    expect(statusBm.CONECTADA).toEqual({ rotulo: 'Conectada', tom: 'sucesso' });
    expect(statusBm.EXIGE_REAUTORIZACAO.rotulo).toBe('Exige reautorização');
    expect(situacaoConta.BANIMENTO_AGENDADO).toEqual({ rotulo: 'Banimento agendado', tom: 'erro' });
    expect(situacaoConta.RESTRITA.tom).toBe('alerta');
  });

  it('formata o limite conhecido e mostra o outro como veio', () => {
    expect(rotuloLimite('TIER_1K')).toBe('1 mil conversas por dia');
    expect(rotuloLimite('TIER_UNLIMITED')).toBe('Ilimitado');
    expect(rotuloLimite('TIER_NOT_SET')).toBe('TIER_NOT_SET');
    expect(rotuloLimite(null)).toBe('—');
  });
});
