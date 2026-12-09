import { describe, expect, it } from 'vitest';
import {
  campoNaSecao,
  caminhoNosDados,
  ehEtapaLanding,
  ETAPAS_LANDING,
  etapaAnterior,
  etapaDoCampo,
  indiceDaEtapa,
  proximaEtapa,
} from './etapas-landing';

describe('etapas da landing', () => {
  it('tem as seis etapas na ordem do RF09', () => {
    expect(ETAPAS_LANDING.map((etapa) => etapa.rotulo)).toEqual([
      'Empresa',
      'Contato',
      'Institucional',
      'Legal',
      'Identidade visual',
      'Prévia e publicação',
    ]);
    expect(indiceDaEtapa('legal')).toBe(3);
  });

  it('reconhece só ids de etapa', () => {
    expect(ehEtapaLanding('identidade')).toBe(true);
    expect(ehEtapaLanding('identidadeVisual')).toBe(false);
    expect(ehEtapaLanding(null)).toBe(false);
  });

  it('anda para a próxima e para a anterior', () => {
    expect(proximaEtapa('empresa')).toBe('contato');
    expect(proximaEtapa('publicacao')).toBeUndefined();
    expect(etapaAnterior('contato')).toBe('empresa');
    expect(etapaAnterior('empresa')).toBeUndefined();
  });

  it('leva cada campo da API à etapa da seção, com ou sem o prefixo dados.', () => {
    expect(etapaDoCampo('empresa.nomeEmpresa')).toBe('empresa');
    expect(etapaDoCampo('dados.contato.email')).toBe('contato');
    expect(etapaDoCampo('institucional.servicos')).toBe('institucional');
    expect(etapaDoCampo('legal.termosUso')).toBe('legal');
    expect(etapaDoCampo('identidadeVisual.corPrincipal')).toBe('identidade');
    expect(etapaDoCampo('slug')).toBe('publicacao');
    expect(etapaDoCampo('nome')).toBe('publicacao');
    expect(etapaDoCampo('constructor')).toBeUndefined();
    expect(etapaDoCampo('')).toBeUndefined();
  });

  it('converte o caminho da API no campo do formulário da seção', () => {
    expect(caminhoNosDados('dados.contato.email')).toBe('contato.email');
    expect(caminhoNosDados('slug')).toBe('slug');
    expect(campoNaSecao('contato', 'dados.contato.redesSociais.site')).toBe('redesSociais.site');
    expect(campoNaSecao('institucional', 'institucional.servicos.0.titulo')).toBe(
      'servicos.0.titulo',
    );
    expect(campoNaSecao('legal', 'slug')).toBe('slug');
  });
});
