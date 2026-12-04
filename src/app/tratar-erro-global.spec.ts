import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  MENSAGEM_ERRO_INESPERADO,
  MENSAGEM_MUITAS_TENTATIVAS,
} from '@/compartilhado/api/mensagens-padrao';
import * as toast from '@/compartilhado/ui/toast';
import { criarTratadorErroGlobal, ehRotaAcesso } from './tratar-erro-global';

function erro(
  status: number,
  extra: Partial<{ detail: string; rastreio: string; codigo: string }> = {},
) {
  return new ErroApi({
    status,
    codigo: extra.codigo ?? 'X',
    titulo: 'Erro',
    detail: extra.detail ?? 'Mensagem da API.',
    rastreio: extra.rastreio,
    erros: [],
  });
}

describe('tratarErroGlobal', () => {
  const limparCache = vi.fn();
  const navegar = vi.fn(() => Promise.resolve());
  const recarregarSessao = vi.fn();
  let caminho = '/pedidos?pagina=2';
  const tratar = criarTratadorErroGlobal({
    limparCache,
    navegar,
    caminhoAtual: () => caminho,
    recarregarSessao,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    caminho = '/pedidos?pagina=2';
  });

  it('401 leva à entrada com o caminho de volta e depois limpa o cache', async () => {
    await act(async () => {
      tratar(erro(401), undefined);
      tratar(erro(401), undefined);
      await Promise.resolve();
    });
    expect(navegar).toHaveBeenCalledOnce();
    expect(navegar).toHaveBeenCalledWith('/entrar?voltar=%2Fpedidos%3Fpagina%3D2');
    expect(limparCache).toHaveBeenCalledOnce();
  });

  it('401 numa tela de acesso ou da consulta da sessão não faz nada', async () => {
    caminho = '/entrar?voltar=%2F';
    tratar(erro(401), undefined);
    caminho = '/pedidos';
    tratar(erro(401), { sessaoPeloRoteador: true });
    await Promise.resolve();
    expect(navegar).not.toHaveBeenCalled();
  });

  it('demais erros viram toast com o código de rastreio', () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    tratar(
      erro(403, { detail: 'Você não tem permissão para fazer isso.', rastreio: 'r1' }),
      undefined,
    );
    expect(exibir).toHaveBeenLastCalledWith({
      tom: 'erro',
      titulo: 'Você não tem permissão para fazer isso.',
      codigoRastreio: 'r1',
    });
    expect(navegar).not.toHaveBeenCalled();
    tratar(erro(429, { detail: 'Outra coisa' }), undefined);
    expect(exibir).toHaveBeenLastCalledWith(
      expect.objectContaining({ titulo: MENSAGEM_MUITAS_TENTATIVAS }),
    );
    tratar(new Error('quebrou'), undefined);
    expect(exibir).toHaveBeenLastCalledWith({ tom: 'erro', titulo: MENSAGEM_ERRO_INESPERADO });
  });

  it('respeita a tela que trata o erro sozinha', () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    tratar(erro(500), { erroTratadoNaTela: true });
    expect(exibir).not.toHaveBeenCalled();
  });

  it('403 de 2FA obrigatória recarrega a sessão e oferece a ativação, sem sair', () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    caminho = '/organizacao/equipe';
    tratar(
      erro(403, {
        codigo: 'IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO',
        detail: 'Ative a verificação em duas etapas.',
      }),
      { erroTratadoNaTela: true },
    );
    expect(recarregarSessao).toHaveBeenCalledOnce();
    expect(limparCache).not.toHaveBeenCalled();
    const dados = exibir.mock.lastCall?.[0];
    expect(dados?.titulo).toBe('Ative a verificação em duas etapas.');
    expect(dados?.acao?.rotulo).toBe('Ativar verificação em duas etapas');
    dados?.acao?.aoClicar();
    expect(navegar).toHaveBeenCalledWith(
      '/conta/seguranca?obrigatoria=1&voltar=%2Forganizacao%2Fequipe',
    );
    tratar(erro(403, { codigo: 'ACESSO_SEGUNDO_FATOR_OBRIGATORIO' }), undefined);
    expect(recarregarSessao).toHaveBeenCalledTimes(2);
  });

  it('403 de organização bloqueada recarrega a sessão, mostra o detail e não sai (RF04 da 005)', () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    caminho = '/organizacao/equipe';
    const bloqueada = erro(403, {
      codigo: 'ORGANIZACAO_BLOQUEADA',
      detail: 'Esta organização está bloqueada.',
      rastreio: 'r-b',
    });
    tratar(bloqueada, undefined);
    expect(recarregarSessao).toHaveBeenCalledOnce();
    expect(navegar).not.toHaveBeenCalled();
    expect(limparCache).not.toHaveBeenCalled();
    expect(exibir).toHaveBeenCalledWith({
      tom: 'erro',
      titulo: 'Esta organização está bloqueada.',
      codigoRastreio: 'r-b',
    });
    // Com a tela tratando o erro, recarrega a sessão sem toast.
    exibir.mockClear();
    tratar(bloqueada, { erroTratadoNaTela: true });
    expect(recarregarSessao).toHaveBeenCalledTimes(2);
    expect(exibir).not.toHaveBeenCalled();
  });

  it('reconhece as rotas de acesso', () => {
    expect(ehRotaAcesso('/entrar')).toBe(true);
    expect(ehRotaAcesso('/entrar/segundo-fator')).toBe(true);
    expect(ehRotaAcesso('/esqueci-senha')).toBe(true);
    expect(ehRotaAcesso('/convites/aceitar')).toBe(true);
    expect(ehRotaAcesso('/dois-fatores')).toBe(false);
    expect(ehRotaAcesso('/confirmar-email')).toBe(true);
    expect(ehRotaAcesso('/entrarx')).toBe(false);
    expect(ehRotaAcesso('/')).toBe(false);
  });
});
