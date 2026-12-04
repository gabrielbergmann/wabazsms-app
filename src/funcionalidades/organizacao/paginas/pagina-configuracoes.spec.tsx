import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { Organizacao } from '@/compartilhado/api/gerado/modelos';
import { MENSAGEM_DOCUMENTO_INVALIDO } from '@/compartilhado/utilitarios/documento';
import * as toast from '@/compartilhado/ui/toast';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { MENSAGEM_ORGANIZACAO_SALVA } from '../componentes/formulario-organizacao';
import { MENSAGEM_TELEFONE_INVALIDO } from '../esquemas/esquema-organizacao';
import { PaginaConfiguracoes } from './pagina-configuracoes';

const ORGANIZACAO: Organizacao = {
  id: '0193a1b2-0000-7000-8000-000000000001',
  nome: 'Empresa X',
  documento: { tipo: 'CNPJ', numero: '11222333000181' },
  emailContato: 'contato@empresa.com.br',
  telefone: '+5511988887777',
  status: 'ATIVA',
  criadoEm: '2026-11-01T12:00:00.000Z',
};

function simular(responder?: (corpo: unknown) => Response) {
  const chamadas = { corpos: [] as unknown[], sessoes: 0 };
  servidor.use(
    http.get(`${URL_API}/v1/organizacao`, () => HttpResponse.json(ORGANIZACAO)),
    http.patch(`${URL_API}/v1/organizacao`, async ({ request }) => {
      const corpo: unknown = await request.json();
      chamadas.corpos.push(corpo);
      if (responder !== undefined) return responder(corpo);
      return HttpResponse.json({ ...ORGANIZACAO, ...(corpo as Partial<Organizacao>) });
    }),
    http.get(`${URL_API}/v1/sessao`, () => {
      chamadas.sessoes += 1;
      return HttpResponse.json(sessaoDeTeste());
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaConfiguracoes />, { caminho: '/organizacao/configuracoes', cliente });
}

describe('PaginaConfiguracoes (RF06 a RF09)', () => {
  it('carrega os dados com máscara e o selo de status', async () => {
    simular();
    montar();
    expect(await screen.findByRole('textbox', { name: /Nome da organização/ })).toHaveValue(
      'Empresa X',
    );
    expect(screen.getByRole('textbox', { name: /CPF ou CNPJ/ })).toHaveValue('11.222.333/0001-81');
    expect(screen.getByRole('textbox', { name: /Telefone/ })).toHaveValue('+55 (11) 98888-7777');
    expect(screen.getByText('Ativa')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Alterações não salvas' })).toBeNull();
  });

  it('(RF06, RF07) alterar o nome mostra a barra; "Descartar" restaura e esconde', async () => {
    simular();
    const { usuario } = montar();
    const nome = await screen.findByRole('textbox', { name: /Nome da organização/ });
    await usuario.clear(nome);
    await usuario.type(nome, 'Empresa Nova');
    const barra = screen.getByRole('region', { name: 'Alterações não salvas' });
    await usuario.click(within(barra).getByRole('button', { name: 'Descartar' }));
    expect(screen.queryByRole('region', { name: 'Alterações não salvas' })).toBeNull();
    expect(screen.getByRole('textbox', { name: /Nome da organização/ })).toBe(nome);
    expect(nome).toHaveValue('Empresa X');
  });

  it('(RF08) apagar só o telefone envia exatamente { telefone: null }', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    await usuario.clear(await screen.findByRole('textbox', { name: /Telefone/ }));
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }));
    await vi.waitFor(() => {
      expect(chamadas.corpos).toEqual([{ telefone: null }]);
    });
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_ORGANIZACAO_SALVA });
      expect(chamadas.sessoes).toBe(1);
    });
    expect(screen.queryByRole('region', { name: 'Alterações não salvas' })).toBeNull();
    exibir.mockRestore();
  });

  it('(RF09) documento com dígitos inválidos não chama a API', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    const documento = await screen.findByRole('textbox', { name: /CPF ou CNPJ/ });
    await usuario.clear(documento);
    await usuario.type(documento, '11222333000182');
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText(MENSAGEM_DOCUMENTO_INVALIDO)).toBeInTheDocument();
    expect(chamadas.corpos).toEqual([]);
  });

  it('telefone incompleto mostra a mensagem do campo', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    const telefone = await screen.findByRole('textbox', { name: /Telefone/ });
    await usuario.clear(telefone);
    await usuario.type(telefone, '1198');
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText(MENSAGEM_TELEFONE_INVALIDO)).toBeInTheDocument();
    expect(chamadas.corpos).toEqual([]);
  });

  it('(RF09) o 400 da API com erros[] vai para o campo e-mail', async () => {
    simular(() =>
      HttpResponse.json(
        {
          type: 'about:blank',
          title: 'Dados inválidos',
          status: 400,
          detail: 'Confira os campos.',
          codigo: 'VALIDACAO',
          rastreio: 'r-1',
          erros: [{ campo: 'emailContato', mensagem: 'E-mail recusado pela API.' }],
        },
        { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
      ),
    );
    const { usuario } = montar();
    const email = await screen.findByRole('textbox', { name: /E-mail de contato/ });
    await usuario.clear(email);
    await usuario.type(email, 'novo@empresa.com.br');
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('E-mail recusado pela API.')).toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'true');
  });

  it('outro erro da API aparece num aviso com o código de rastreio', async () => {
    simular(() =>
      HttpResponse.json(
        {
          type: 'about:blank',
          title: 'Bloqueada',
          status: 403,
          detail: 'Organização bloqueada.',
          codigo: 'OUTRO',
          rastreio: 'r-2',
        },
        { status: 403, headers: { 'Content-Type': 'application/problem+json' } },
      ),
    );
    const { usuario } = montar();
    const nome = await screen.findByRole('textbox', { name: /Nome da organização/ });
    await usuario.type(nome, ' 2');
    await usuario.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(await screen.findByText('Organização bloqueada.')).toBeInTheDocument();
    expect(screen.getByText('r-2')).toBeInTheDocument();
  });

  it('sem organizacao:editar o formulário fica só de leitura', async () => {
    simular();
    montar(sessaoDeTeste({}, { permissoes: ['organizacao:ler'] }));
    expect(await screen.findByRole('textbox', { name: /Nome da organização/ })).toBeDisabled();
  });

  it('erro ao carregar mostra o aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/organizacao`, () =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Erro',
            status: 500,
            detail: 'Falhou ao carregar.',
            codigo: 'INTERNO',
            rastreio: 'r-3',
          },
          { status: 500, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    montar();
    expect(await screen.findByText('Falhou ao carregar.')).toBeInTheDocument();
  });
});
