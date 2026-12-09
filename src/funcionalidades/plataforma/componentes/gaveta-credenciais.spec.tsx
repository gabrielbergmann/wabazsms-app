import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { problema, provedorDeTeste } from '@/testes/plataforma';
import { renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { GavetaCredenciais } from './gaveta-credenciais';

const SEGREDO = 'chave-super-secreta-123';
const WEBHOOK = 'segredo-do-webhook-456';

function simular(responder?: () => Response) {
  const corpos: unknown[] = [];
  servidor.use(
    http.put(`${URL_API}/v1/plataforma/provedores/:id/credenciais`, async ({ request, params }) => {
      corpos.push({ id: params.id, corpo: await request.json() });
      return (
        responder?.() ??
        HttpResponse.json({
          credenciaisConfiguradas: true,
          credenciaisAtualizadasEm: '2026-12-08T12:30:00.000Z',
        })
      );
    }),
  );
  return corpos;
}

function montar() {
  const aoFechar = vi.fn();
  const resultado = renderizar(
    <GavetaCredenciais provedor={provedorDeTeste()} aoFechar={aoFechar} />,
  );
  return { ...resultado, aoFechar };
}

describe('GavetaCredenciais', () => {
  it('abre vazia, envia, limpa e mostra só "Credenciais configuradas em" (RF12, RNF03)', async () => {
    const corpos = simular();
    const { usuario, cliente } = montar();

    const gaveta = await screen.findByRole('dialog', { name: 'Credenciais de SMS24h' });
    const credencial = within(gaveta).getByLabelText(/^Credencial/);
    const webhook = within(gaveta).getByLabelText(/^Segredo do webhook/);
    expect(credencial).toHaveValue('');
    expect(credencial).toHaveAttribute('type', 'password');
    expect(webhook).toHaveValue('');

    await usuario.type(credencial, SEGREDO);
    await usuario.type(webhook, WEBHOOK);
    await usuario.click(within(gaveta).getByRole('button', { name: 'Salvar credenciais' }));

    expect(
      await within(gaveta).findByText(/Credenciais configuradas em 08\/12\/2026/),
    ).toBeVisible();
    expect(corpos).toEqual([
      { id: 'SMS24H', corpo: { credenciais: { credencial: SEGREDO, segredoWebhook: WEBHOOK } } },
    ]);
    expect(credencial).toHaveValue('');
    expect(webhook).toHaveValue('');
    expect(document.body.innerHTML).not.toContain(SEGREDO);
    expect(document.body.innerHTML).not.toContain(WEBHOOK);
    const cache = JSON.stringify([
      cliente
        .getQueryCache()
        .getAll()
        .map((consulta) => consulta.state),
      cliente
        .getMutationCache()
        .getAll()
        .map((mutacao) => mutacao.state),
    ]);
    expect(cache).not.toContain(SEGREDO);
    expect(cache).not.toContain(WEBHOOK);
  });

  it('sem segredo do webhook envia só a credencial', async () => {
    const corpos = simular();
    const { usuario } = montar();

    const gaveta = await screen.findByRole('dialog', { name: 'Credenciais de SMS24h' });
    await usuario.type(within(gaveta).getByLabelText(/^Credencial/), SEGREDO);
    await usuario.click(within(gaveta).getByRole('button', { name: 'Salvar credenciais' }));

    await vi.waitFor(() => {
      expect(corpos).toEqual([{ id: 'SMS24H', corpo: { credenciais: { credencial: SEGREDO } } }]);
    });
  });

  it('credencial vazia mostra o erro no campo e não chama a API', async () => {
    const corpos = simular();
    const { usuario } = montar();

    const gaveta = await screen.findByRole('dialog', { name: 'Credenciais de SMS24h' });
    await usuario.click(within(gaveta).getByRole('button', { name: 'Salvar credenciais' }));

    const credencial = within(gaveta).getByLabelText(/^Credencial/);
    expect(credencial).toHaveAttribute('aria-invalid', 'true');
    expect(within(gaveta).getByText(/Informe a credencial do provedor/)).toBeVisible();
    expect(corpos).toHaveLength(0);
  });

  it('erro da API limpa os campos e mostra o detail sem o valor digitado (RF14)', async () => {
    simular(() =>
      problema(422, 'PROVEDORES_CONFIGURACAO_INVALIDA', 'Credencial em formato inválido.'),
    );
    const { usuario } = montar();

    const gaveta = await screen.findByRole('dialog', { name: 'Credenciais de SMS24h' });
    const credencial = within(gaveta).getByLabelText(/^Credencial/);
    await usuario.type(credencial, SEGREDO);
    await usuario.click(within(gaveta).getByRole('button', { name: 'Salvar credenciais' }));

    expect(await within(gaveta).findByText('Credencial em formato inválido.')).toBeVisible();
    expect(credencial).toHaveValue('');
    expect(document.body.innerHTML).not.toContain(SEGREDO);
  });

  it('"Fechar" zera o formulário e avisa o pai', async () => {
    simular();
    const { usuario, aoFechar } = montar();

    const gaveta = await screen.findByRole('dialog', { name: 'Credenciais de SMS24h' });
    await usuario.type(within(gaveta).getByLabelText(/^Credencial/), SEGREDO);
    await usuario.click(within(gaveta).getByRole('button', { name: 'Fechar' }));

    expect(aoFechar).toHaveBeenCalledOnce();
    expect(document.body.innerHTML).not.toContain(SEGREDO);
  });
});
