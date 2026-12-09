import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { UsuarioPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import {
  ID_ORGANIZACAO,
  ID_USUARIO,
  problema,
  sessaoPlataforma,
  usuarioDetalheDeTeste,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaUsuario } from './pagina-usuario';

const MOTIVO = 'Uso indevido da conta';

function simular({
  usuario = usuarioDetalheDeTeste(),
  bloquear,
}: { usuario?: UsuarioPlataformaDetalhe; bloquear?: () => Response } = {}) {
  const chamadas = { bloqueios: [] as unknown[], desbloqueios: [] as unknown[] };
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/usuarios/:id`, () => HttpResponse.json(usuario)),
    http.post(`${URL_API}/v1/plataforma/usuarios/:id/bloquear`, async ({ request }) => {
      chamadas.bloqueios.push(await request.json());
      return (
        bloquear?.() ??
        HttpResponse.json({
          ...usuario,
          status: 'BLOQUEADO',
          bloqueioMotivo: MOTIVO,
          bloqueadoEm: '2026-12-08T12:00:00.000Z',
        })
      );
    }),
    http.post(`${URL_API}/v1/plataforma/usuarios/:id/desbloquear`, async ({ request }) => {
      chamadas.desbloqueios.push(await request.json());
      return HttpResponse.json({
        ...usuario,
        status: 'ATIVO',
        bloqueioMotivo: null,
        bloqueadoEm: null,
      });
    }),
  );
  return chamadas;
}

function montar(sessao = sessaoPlataforma()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<p>fora</p>, {
    caminho: `/plataforma/usuarios/${ID_USUARIO}`,
    cliente,
    rotasExtras: [{ path: '/plataforma/usuarios/:idUsuario', element: <PaginaUsuario /> }],
  });
}

describe('PaginaUsuario', () => {
  it('mostra os dados e as organizações do usuário (RF23)', async () => {
    simular();
    montar();

    expect(await screen.findByRole('heading', { name: 'Bruno Lima' })).toBeVisible();
    expect(screen.getByText('CPF ***.***.***-**')).toBeVisible();
    expect(screen.getByText('b***@empresa.com.br')).toBeVisible();
    const tabela = screen.getByRole('table', { name: 'Organizações do usuário' });
    expect(within(tabela).getByRole('link', { name: 'Empresa X' })).toHaveAttribute(
      'href',
      `/plataforma/organizacoes/${ID_ORGANIZACAO}`,
    );
    expect(within(tabela).getByText('Administrador')).toBeVisible();
  });

  it('motivo com 9 caracteres impede o envio; com 10 chama bloquear (RF24)', async () => {
    const chamadas = simular();
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Bloquear' }));
    const modal = await screen.findByRole('dialog', { name: 'Bloquear usuário' });
    const motivo = within(modal).getByRole('textbox', { name: /Motivo/ });
    await usuario.type(motivo, '123456789');
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));

    expect(motivo).toHaveAttribute('aria-invalid', 'true');
    expect(within(modal).getByText('Escreva o motivo com 10 a 500 caracteres.')).toBeVisible();
    expect(screen.queryByRole('dialog', { name: 'Confirmar bloqueio' })).not.toBeInTheDocument();

    await usuario.type(motivo, '0');
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar bloqueio' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Bloquear' }));

    await vi.waitFor(() => {
      expect(chamadas.bloqueios).toEqual([{ motivo: '1234567890' }]);
    });
    expect(await screen.findByRole('button', { name: 'Desbloquear' })).toBeVisible();
    expect(screen.getAllByText('Bloqueado').length).toBeGreaterThan(0);
  });

  it('422 PLATAFORMA_USUARIO_PROTEGIDO mostra o detail no modal (RF25)', async () => {
    simular({
      bloquear: () =>
        problema(
          422,
          'PLATAFORMA_USUARIO_PROTEGIDO',
          'Não é possível bloquear o último Super Admin.',
        ),
    });
    const { usuario } = montar();

    await usuario.click(await screen.findByRole('button', { name: 'Bloquear' }));
    const modal = await screen.findByRole('dialog', { name: 'Bloquear usuário' });
    await usuario.type(within(modal).getByRole('textbox', { name: /Motivo/ }), MOTIVO);
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar bloqueio' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Bloquear' }));

    const reaberto = await screen.findByRole('dialog', { name: 'Bloquear usuário' });
    expect(
      await within(reaberto).findByText('Não é possível bloquear o último Super Admin.'),
    ).toBeVisible();
  });

  it('desbloqueia um usuário bloqueado', async () => {
    const chamadas = simular({
      usuario: usuarioDetalheDeTeste({
        status: 'BLOQUEADO',
        bloqueioMotivo: MOTIVO,
        bloqueadoEm: '2026-12-07T12:00:00.000Z',
      }),
    });
    const { usuario } = montar();

    expect(await screen.findByText(MOTIVO)).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Desbloquear' }));
    const modal = await screen.findByRole('dialog', { name: 'Desbloquear usuário' });
    await usuario.type(
      within(modal).getByRole('textbox', { name: /Motivo/ }),
      'Contestação aceita',
    );
    await usuario.click(within(modal).getByRole('button', { name: 'Continuar' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar desbloqueio' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Desbloquear' }));

    await vi.waitFor(() => {
      expect(chamadas.desbloqueios).toEqual([{ motivo: 'Contestação aceita' }]);
    });
  });

  it('só leitura: sem "Bloquear" (RF04)', async () => {
    simular();
    montar(sessaoPlataforma({ perfil: 'SUPORTE', permissoes: ['plataforma:ler'] }));

    expect(await screen.findByRole('heading', { name: 'Bruno Lima' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Bloquear' })).not.toBeInTheDocument();
  });

  it('404 mostra "Não encontrado" com volta à lista (RF34)', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/plataforma/usuarios/:id`, () =>
        problema(404, 'PLATAFORMA_USUARIO_NAO_ENCONTRADO', 'Usuário não encontrado.'),
      ),
    );
    montar();

    expect(await screen.findByText('Não encontrado')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar para usuários' })).toHaveAttribute(
      'href',
      '/plataforma/usuarios',
    );
  });
});
