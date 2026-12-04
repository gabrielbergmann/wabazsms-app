import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { Convite, Membro } from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import {
  MENSAGEM_CONVITE_CANCELADO,
  MENSAGEM_CONVITE_REENVIADO,
} from '../componentes/aba-convites';
import {
  AVISO_SESSOES_ENCERRADAS,
  MENSAGEM_MEMBRO_REMOVIDO,
} from '../componentes/dialogo-acao-membro';
import { MENSAGEM_PERFIL_ATUALIZADO } from '../componentes/dialogo-alterar-perfil';
import { MENSAGEM_CONVITE_ENVIADO } from '../componentes/dialogo-convidar';
import { PaginaEquipe } from './pagina-equipe';

function membro(alteracoes: Partial<Membro>): Membro {
  return {
    id: 'm-joao',
    usuarioId: 'u-joao',
    nome: 'João Lima',
    email: 'joao@empresa.com.br',
    perfil: 'OPERADOR',
    status: 'ATIVO',
    ultimoAcessoEm: null,
    criadoEm: '2026-11-01T12:00:00.000Z',
    voce: false,
    ...alteracoes,
  };
}

function convite(alteracoes: Partial<Convite>): Convite {
  return {
    id: 'c-1',
    email: 'pedro@empresa.com.br',
    perfil: 'FINANCEIRO',
    situacao: 'PENDENTE',
    convidadoPor: { usuarioId: 'u-maria', nome: 'Maria Souza' },
    expiraEm: '2026-12-10T12:00:00.000Z',
    ultimoEnvioEm: '2026-12-03T10:00:00.000Z',
    envios: 1,
    aceitoEm: null,
    criadoEm: '2026-12-03T10:00:00.000Z',
    ...alteracoes,
  };
}

const MARIA = membro({
  id: 'm-maria',
  usuarioId: 'u-maria',
  nome: 'Maria Souza',
  email: 'maria@empresa.com.br',
  perfil: 'ADMIN',
  ultimoAcessoEm: '2026-12-03T11:00:00.000Z',
  voce: true,
});
const JOAO = membro({});
const CARLA = membro({
  id: 'm-carla',
  usuarioId: 'u-carla',
  nome: 'Carla Dias',
  email: 'carla@empresa.com.br',
  perfil: 'FINANCEIRO',
  status: 'DESATIVADO',
});

type Responder = (() => Response) | undefined;

interface Respostas {
  alterar?: Responder;
  desativar?: Responder;
  remover?: Responder;
  criar?: Responder;
  reenviar?: Responder;
  cancelar?: Responder;
}

function problema(status: number, codigo: string, detail: string) {
  return () => HttpResponse.json({ detail, codigo, rastreio: 'r-teste' }, { status });
}

/** API simulada da equipe, com estado em memória (as mutações mudam as listas). */
function simular(
  respostas: Respostas = {},
  iniciais = {
    membros: [MARIA, JOAO, CARLA],
    convites: [convite({}), convite({ id: 'c-2', email: 'ana@x.com', situacao: 'ACEITO' })],
  },
) {
  let membros = [...iniciais.membros];
  let convites = [...iniciais.convites];
  const chamadas = {
    buscasMembros: [] as URLSearchParams[],
    buscasConvites: [] as URLSearchParams[],
    sessoes: 0,
    perfis: [] as unknown[],
    desativados: [] as string[],
    removidos: [] as string[],
    criados: [] as unknown[],
    reenviados: [] as string[],
    cancelados: [] as string[],
  };
  servidor.use(
    http.get(`${URL_API}/v1/sessao`, () => {
      chamadas.sessoes += 1;
      return HttpResponse.json(sessaoDeTeste());
    }),
    http.get(`${URL_API}/v1/membros`, ({ request }) => {
      const parametros = new URL(request.url).searchParams;
      chamadas.buscasMembros.push(parametros);
      const status = parametros.get('status');
      const perfil = parametros.get('perfil');
      const itens = membros.filter(
        (item) =>
          (status === null || item.status === status) &&
          (perfil === null || item.perfil === perfil),
      );
      return HttpResponse.json({ itens, pagina: 1, tamanho: 20, total: itens.length });
    }),
    http.patch(`${URL_API}/v1/membros/:id`, async ({ params, request }) => {
      const corpo = (await request.json()) as { perfil: Membro['perfil'] };
      chamadas.perfis.push(corpo);
      if (respostas.alterar !== undefined) return respostas.alterar();
      membros = membros.map((item) => (item.id === params.id ? { ...item, ...corpo } : item));
      return HttpResponse.json(membros.find((item) => item.id === params.id));
    }),
    http.post(`${URL_API}/v1/membros/:id/desativar`, ({ params }) => {
      chamadas.desativados.push(String(params.id));
      if (respostas.desativar !== undefined) return respostas.desativar();
      membros = membros.map((item) =>
        item.id === params.id ? { ...item, status: 'DESATIVADO' as const } : item,
      );
      return HttpResponse.json(membros.find((item) => item.id === params.id));
    }),
    http.post(`${URL_API}/v1/membros/:id/reativar`, ({ params }) => {
      membros = membros.map((item) =>
        item.id === params.id ? { ...item, status: 'ATIVO' as const } : item,
      );
      return HttpResponse.json(membros.find((item) => item.id === params.id));
    }),
    http.delete(`${URL_API}/v1/membros/:id`, ({ params }) => {
      chamadas.removidos.push(String(params.id));
      if (respostas.remover !== undefined) return respostas.remover();
      membros = membros.filter((item) => item.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${URL_API}/v1/convites`, ({ request }) => {
      const parametros = new URL(request.url).searchParams;
      chamadas.buscasConvites.push(parametros);
      const situacao = parametros.get('situacao');
      const itens = convites.filter((item) => situacao === null || item.situacao === situacao);
      return HttpResponse.json({ itens, pagina: 1, tamanho: 20, total: itens.length });
    }),
    http.post(`${URL_API}/v1/convites`, async ({ request }) => {
      const corpo = (await request.json()) as Pick<Convite, 'email' | 'perfil'>;
      chamadas.criados.push(corpo);
      if (respostas.criar !== undefined) return respostas.criar();
      const novo = convite({ id: 'c-novo', ...corpo });
      convites = [novo, ...convites];
      return HttpResponse.json(novo, { status: 201 });
    }),
    http.post(`${URL_API}/v1/convites/:id/reenviar`, ({ params }) => {
      chamadas.reenviados.push(String(params.id));
      if (respostas.reenviar !== undefined) return respostas.reenviar();
      return HttpResponse.json(convites.find((item) => item.id === params.id));
    }),
    http.post(`${URL_API}/v1/convites/:id/cancelar`, ({ params }) => {
      chamadas.cancelados.push(String(params.id));
      if (respostas.cancelar !== undefined) return respostas.cancelar();
      convites = convites.map((item) =>
        item.id === params.id ? { ...item, situacao: 'CANCELADO' as const } : item,
      );
      return HttpResponse.json(convites.find((item) => item.id === params.id));
    }),
  );
  return chamadas;
}

function montar(caminho = '/organizacao/equipe', sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaEquipe />, { caminho, cliente });
}

async function abrirMenu(usuario: ReturnType<typeof montar>['usuario'], nome: string) {
  await usuario.click(await screen.findByRole('button', { name: `Ações de ${nome}` }));
  return screen.findByRole('menu');
}

async function linha(texto: string) {
  const celula = await screen.findByText(texto);
  return celula.closest('tr')!;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PaginaEquipe, aba Membros (RF10 a RF15)', () => {
  it('(RF10) mostra "(você)", perfil, status e aplica ?status da URL', async () => {
    const chamadas = simular();
    montar('/organizacao/equipe?status=DESATIVADO');
    expect(await linha('Carla Dias')).toHaveTextContent('Financeiro');
    expect(screen.queryByText('Maria Souza')).toBeNull();
    expect(chamadas.buscasMembros.at(-1)?.get('status')).toBe('DESATIVADO');
    expect(screen.getByRole('tablist', { name: 'Equipe' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Membros' })).toHaveAttribute('aria-selected', 'true');
  });

  it('(RF10) linha do próprio usuário com "(você)" e o e-mail', async () => {
    simular();
    montar();
    const maria = await linha('Maria Souza');
    expect(maria).toHaveTextContent('Maria Souza (você)');
    expect(maria).toHaveTextContent('maria@empresa.com.br');
    expect(maria).toHaveTextContent('Administrador');
    expect(within(await linha('João Lima')).getByText('—')).toBeInTheDocument();
  });

  it('(RF11) alterar o próprio perfil chama o PATCH e recarrega membros e sessão', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    const menu = await abrirMenu(usuario, 'Maria Souza');
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Alterar perfil' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Alterar perfil de acesso' });
    expect(within(dialogo).getByRole('radio', { name: /^Administrador/ })).toBeChecked();
    await usuario.click(within(dialogo).getByRole('radio', { name: /^Operador/ }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar perfil' }));
    await vi.waitFor(() => {
      expect(chamadas.perfis).toEqual([{ perfil: 'OPERADOR' }]);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_PERFIL_ATUALIZADO });
      expect(chamadas.buscasMembros).toHaveLength(2);
      expect(chamadas.sessoes).toBe(1);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('salvar sem trocar o perfil só fecha', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    const menu = await abrirMenu(usuario, 'João Lima');
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Alterar perfil' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Alterar perfil de acesso' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar perfil' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(chamadas.perfis).toEqual([]);
  });

  it('(RF14) 422 do último Admin no perfil mantém o diálogo com o detail e o rastreio', async () => {
    simular({
      alterar: problema(422, 'ORGANIZACAO_SEM_ADMIN_ATIVO', 'A organização precisa de um Admin.'),
    });
    const { usuario } = montar();
    const menu = await abrirMenu(usuario, 'Maria Souza');
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Alterar perfil' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Alterar perfil de acesso' });
    await usuario.click(within(dialogo).getByRole('radio', { name: /^Financeiro/ }));
    await usuario.click(within(dialogo).getByRole('button', { name: 'Salvar perfil' }));
    expect(
      await within(dialogo).findByText('A organização precisa de um Admin.'),
    ).toBeInTheDocument();
    expect(within(dialogo).getByText('r-teste')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Alterar perfil de acesso' })).toBeInTheDocument();
  });

  it('(RF12, RF15) membro ativo: só "Desativar acesso", com o aviso das sessões', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    const menu = await abrirMenu(usuario, 'João Lima');
    expect(within(menu).queryByRole('menuitem', { name: 'Reativar acesso' })).toBeNull();
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Desativar acesso' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Desativar acesso?' });
    expect(dialogo).toHaveTextContent(AVISO_SESSOES_ENCERRADAS);
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desativar acesso' }));
    await vi.waitFor(() => {
      expect(chamadas.desativados).toEqual(['m-joao']);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Acesso desativado.' });
    });
    expect(await linha('João Lima')).toHaveTextContent('Desativado');
  });

  it('(RF15) membro desativado: só "Reativar acesso"', async () => {
    simular();
    const { usuario } = montar();
    const menu = await abrirMenu(usuario, 'Carla Dias');
    expect(within(menu).queryByRole('menuitem', { name: 'Desativar acesso' })).toBeNull();
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Reativar acesso' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Reativar acesso?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Reativar acesso' }));
    await vi.waitFor(async () => {
      expect(await linha('Carla Dias')).toHaveTextContent('Ativo');
    });
  });

  it('(RF13) remover confirma, chama o DELETE e tira a linha', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    const menu = await abrirMenu(usuario, 'João Lima');
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Remover da organização' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Remover usuário?' });
    expect(dialogo).toHaveTextContent('João Lima perderá imediatamente o acesso à organização.');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Remover' }));
    await vi.waitFor(() => {
      expect(chamadas.removidos).toEqual(['m-joao']);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_MEMBRO_REMOVIDO });
      expect(screen.queryByText('João Lima')).toBeNull();
    });
  });

  it('(RF14) 422 ao remover mantém a confirmação aberta com o detail', async () => {
    simular({
      remover: problema(422, 'ORGANIZACAO_SEM_ADMIN_ATIVO', 'A organização precisa de um Admin.'),
    });
    const { usuario } = montar();
    const menu = await abrirMenu(usuario, 'Maria Souza');
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Remover da organização' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Remover usuário?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Remover' }));
    expect(
      await within(dialogo).findByText('A organização precisa de um Admin.'),
    ).toBeInTheDocument();
    expect(within(dialogo).getByText('r-teste')).toBeInTheDocument();
    expect(screen.getByRole('table', { hidden: true })).toHaveTextContent('Maria Souza');
  });

  it('estado mudado por fora (409) fecha, avisa e recarrega a lista', async () => {
    const chamadas = simular({
      desativar: problema(
        409,
        'ORGANIZACAO_MEMBRO_JA_DESATIVADO',
        'Esse acesso já estava desativado.',
      ),
    });
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar();
    const menu = await abrirMenu(usuario, 'João Lima');
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Desativar acesso' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Desativar acesso?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desativar acesso' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'Esse acesso já estava desativado.',
        codigoRastreio: 'r-teste',
      });
      expect(chamadas.buscasMembros).toHaveLength(2);
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('filtro de perfil vai para a URL e "Limpar filtros" volta a listar todos', async () => {
    const chamadas = simular();
    const { usuario } = montar('/organizacao/equipe?perfil=ADMIN&status=DESATIVADO');
    expect(await screen.findByText('Nenhum membro com esses filtros')).toBeInTheDocument();
    expect(chamadas.buscasMembros.at(-1)?.get('perfil')).toBe('ADMIN');
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByText('Maria Souza')).toBeInTheDocument();
    expect(chamadas.buscasMembros.at(-1)?.get('perfil')).toBeNull();
  });

  it('sem equipe:gerenciar não há ações nem "Convidar usuário"', async () => {
    simular();
    montar('/organizacao/equipe', sessaoDeTeste({}, { permissoes: ['organizacao:ler'] }));
    expect(await screen.findByText('Maria Souza')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ações de/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Convidar usuário' })).toBeNull();
  });

  it('erro ao listar mostra o aviso com o detail', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/membros`, problema(500, 'INTERNO', 'Falhou ao listar membros.')),
    );
    montar();
    expect(await screen.findByText('Falhou ao listar membros.')).toBeInTheDocument();
  });
});

describe('PaginaEquipe, aba Convites (RF16 a RF20)', () => {
  it('(RF16) lista com selo da situação e aplica ?situacao da URL', async () => {
    const chamadas = simular();
    montar('/organizacao/equipe?aba=convites&situacao=PENDENTE');
    const pedro = await linha('pedro@empresa.com.br');
    expect(pedro).toHaveTextContent('Convite pendente');
    expect(pedro).toHaveTextContent('Financeiro');
    expect(pedro).toHaveTextContent('Maria Souza');
    expect(chamadas.buscasConvites.at(-1)?.get('situacao')).toBe('PENDENTE');
    expect(screen.queryByText('ana@x.com')).toBeNull();
    expect(chamadas.buscasMembros).toHaveLength(0);
  });

  it('trocar de aba limpa os filtros da outra', async () => {
    const chamadas = simular();
    const { usuario, roteador } = montar('/organizacao/equipe?status=DESATIVADO');
    await screen.findByText('Carla Dias');
    await usuario.click(screen.getByRole('tab', { name: 'Convites' }));
    expect(await screen.findByText('ana@x.com')).toBeInTheDocument();
    expect(roteador.state.location.search).toBe('?aba=convites');
    expect(chamadas.buscasConvites.at(-1)?.get('situacao')).toBeNull();
  });

  it('(RF17) convidar envia { email, perfil } com Operador por padrão e vai para Convites', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario, roteador } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Convidar usuário' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Convidar usuário' });
    expect(within(dialogo).getByRole('radio', { name: /^Operador/ })).toBeChecked();
    await usuario.type(
      within(dialogo).getByRole('textbox', { name: /E-mail/ }),
      'novo@empresa.com.br',
    );
    await usuario.click(within(dialogo).getByRole('button', { name: 'Enviar convite' }));
    await vi.waitFor(() => {
      expect(chamadas.criados).toEqual([{ email: 'novo@empresa.com.br', perfil: 'OPERADOR' }]);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_CONVITE_ENVIADO });
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(roteador.state.location.search).toBe('?aba=convites');
    expect(await screen.findByText('novo@empresa.com.br')).toBeInTheDocument();
  });

  it('e-mail inválido fica no campo sem chamar a API', async () => {
    const chamadas = simular();
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Convidar usuário' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Convidar usuário' });
    await usuario.type(within(dialogo).getByRole('textbox', { name: /E-mail/ }), 'nao-e-email');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Enviar convite' }));
    expect(
      await within(dialogo).findByText('Informe um e-mail válido, como maria@empresa.com.br.'),
    ).toBeInTheDocument();
    expect(chamadas.criados).toEqual([]);
  });

  it('(RF18) 409 de convite pendente vai para o campo e-mail', async () => {
    simular({
      criar: problema(409, 'ORGANIZACAO_CONVITE_PENDENTE_EXISTENTE', 'Já existe convite pendente.'),
    });
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Convidar usuário' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Convidar usuário' });
    const email = within(dialogo).getByRole('textbox', { name: /E-mail/ });
    await usuario.type(email, 'pedro@empresa.com.br');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Enviar convite' }));
    expect(await within(dialogo).findByText('Já existe convite pendente.')).toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'true');
  });

  it('(RF18) 422 do limite de convites aparece num aviso do diálogo', async () => {
    simular({ criar: problema(422, 'ORGANIZACAO_LIMITE_CONVITES', 'Limite de 50 convites.') });
    const { usuario } = montar();
    await usuario.click(await screen.findByRole('button', { name: 'Convidar usuário' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Convidar usuário' });
    await usuario.type(
      within(dialogo).getByRole('textbox', { name: /E-mail/ }),
      'x@empresa.com.br',
    );
    await usuario.click(within(dialogo).getByRole('button', { name: 'Enviar convite' }));
    expect(await within(dialogo).findByText('Limite de 50 convites.')).toBeInTheDocument();
    expect(within(dialogo).getByText('r-teste')).toBeInTheDocument();
  });

  it('(RF19) reenviar mostra o toast; o 429 mostra o detail como erro', async () => {
    const chamadas = simular({
      reenviar: problema(429, 'ORGANIZACAO_CONVITE_REENVIO_MUITO_CEDO', 'Aguarde 1 minuto.'),
    });
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar('/organizacao/equipe?aba=convites');
    await usuario.click(
      await screen.findByRole('button', { name: 'Ações do convite de pedro@empresa.com.br' }),
    );
    await usuario.click(await screen.findByRole('menuitem', { name: 'Reenviar convite' }));
    await vi.waitFor(() => {
      expect(chamadas.reenviados).toEqual(['c-1']);
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'Aguarde 1 minuto.',
        codigoRastreio: 'r-teste',
      });
    });
  });

  it('(RF19) reenvio com sucesso', async () => {
    simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar('/organizacao/equipe?aba=convites');
    await usuario.click(
      await screen.findByRole('button', { name: 'Ações do convite de pedro@empresa.com.br' }),
    );
    await usuario.click(await screen.findByRole('menuitem', { name: 'Reenviar convite' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_CONVITE_REENVIADO });
    });
  });

  it('(RF20) cancelar confirma, chama a API e a linha passa a "Cancelado"', async () => {
    const chamadas = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar('/organizacao/equipe?aba=convites');
    await usuario.click(
      await screen.findByRole('button', { name: 'Ações do convite de pedro@empresa.com.br' }),
    );
    await usuario.click(await screen.findByRole('menuitem', { name: 'Cancelar convite' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar convite?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar convite' }));
    await vi.waitFor(async () => {
      expect(chamadas.cancelados).toEqual(['c-1']);
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: MENSAGEM_CONVITE_CANCELADO });
      expect(await linha('pedro@empresa.com.br')).toHaveTextContent('Cancelado');
    });
    expect(
      screen.queryByRole('button', { name: 'Ações do convite de pedro@empresa.com.br' }),
    ).toBeNull();
  });

  it('(RF20) 409 NAO_PENDENTE fecha, mostra o detail e recarrega', async () => {
    const chamadas = simular({
      cancelar: problema(
        409,
        'ORGANIZACAO_CONVITE_NAO_PENDENTE',
        'Esse convite não está pendente.',
      ),
    });
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar('/organizacao/equipe?aba=convites');
    await usuario.click(
      await screen.findByRole('button', { name: 'Ações do convite de pedro@empresa.com.br' }),
    );
    await usuario.click(await screen.findByRole('menuitem', { name: 'Cancelar convite' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Cancelar convite?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar convite' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'Esse convite não está pendente.',
        codigoRastreio: 'r-teste',
      });
      expect(chamadas.buscasConvites).toHaveLength(2);
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('sem convites mostra o estado vazio com "Convidar usuário"', async () => {
    simular({}, { membros: [MARIA], convites: [] });
    const { usuario } = montar('/organizacao/equipe?aba=convites');
    expect(await screen.findByText('Nenhum convite enviado')).toBeInTheDocument();
    const botoes = screen.getAllByRole('button', { name: 'Convidar usuário' });
    await usuario.click(botoes.at(-1)!);
    expect(await screen.findByRole('dialog', { name: 'Convidar usuário' })).toBeInTheDocument();
  });

  it('filtro sem resultado oferece "Limpar filtros"', async () => {
    simular();
    const { usuario } = montar('/organizacao/equipe?aba=convites&situacao=EXPIRADO');
    expect(await screen.findByText('Nenhum convite com essa situação')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(await screen.findByText('pedro@empresa.com.br')).toBeInTheDocument();
  });
});
