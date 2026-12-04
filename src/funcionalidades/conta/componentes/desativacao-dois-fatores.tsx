import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useDesativarDoisFatores } from '@/compartilhado/api/gerado/hooks/conta/conta';
import type { SessaoAtual } from '@/compartilhado/api/gerado/modelos';
import { chaveSessao } from '@/compartilhado/api/sessao';
import {
  corpoCodigoDoisFatores,
  esquemaCodigoDoisFatores,
  type ValoresCodigoDoisFatores,
} from '@/compartilhado/dominio/dois-fatores';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoCodigoDoisFatores } from '@/compartilhado/ui/campo-codigo-dois-fatores';
import { Modal } from '@/compartilhado/ui/modal';
import { exibirToast } from '@/compartilhado/ui/toast';

export const MENSAGEM_DOIS_FATORES_DESATIVADA = 'Verificação em duas etapas desativada.';

/** Áreas que deixam de abrir sem a 2FA (RF33 e RF41). */
export function areasQueExigemSegundoFator(sessao: SessaoAtual): string[] {
  const areas: string[] = [];
  const admin = sessao.organizacoes.filter((organizacao) => organizacao.perfil === 'ADMIN');
  if (admin.length > 0) {
    const nomes = admin.map((organizacao) => organizacao.nome).join(', ');
    areas.push(`Equipe, Meta e integrações de ${nomes}`);
  }
  if (sessao.usuario.perfilPlataforma !== null) areas.push('Painel da plataforma');
  return areas;
}

export interface PropsDesativacaoDoisFatores {
  sessao: SessaoAtual;
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
}

/** Desativação com código do aplicativo ou de recuperação (RF33). */
export function DesativacaoDoisFatores({
  sessao,
  aberto,
  aoMudarAberto,
}: PropsDesativacaoDoisFatores) {
  const queryClient = useQueryClient();
  const [erro, definirErro] = useState<unknown>(null);
  const formulario = useForm<ValoresCodigoDoisFatores>({
    resolver: zodResolver(esquemaCodigoDoisFatores),
    defaultValues: { modo: 'aplicativo', codigo: '' },
  });
  const desativar = useDesativarDoisFatores({ mutation: { meta: { erroTratadoNaTela: true } } });
  const areas = areasQueExigemSegundoFator(sessao);

  function fechar() {
    formulario.reset();
    definirErro(null);
    aoMudarAberto(false);
  }

  const enviar = formulario.handleSubmit((valores) => {
    definirErro(null);
    desativar.mutate(
      { data: corpoCodigoDoisFatores(valores) },
      {
        onSuccess: () => {
          void (async () => {
            fechar();
            await queryClient.invalidateQueries({ queryKey: chaveSessao() });
            exibirToast({ tom: 'sucesso', titulo: MENSAGEM_DOIS_FATORES_DESATIVADA });
          })();
        },
        onError: (falha) => {
          void (async () => {
            if (falha instanceof ErroApi && falha.codigo === 'IDENTIDADE_CODIGO_2FA_INVALIDO') {
              formulario.resetField('codigo');
              formulario.setError(
                'codigo',
                { type: 'api', message: falha.detail },
                { shouldFocus: true },
              );
              return;
            }
            if (falha instanceof ErroApi && falha.codigo === 'IDENTIDADE_SEGUNDO_FATOR_INATIVO') {
              fechar();
              await queryClient.invalidateQueries({ queryKey: chaveSessao() });
              return;
            }
            definirErro(falha);
          })();
        },
      },
    );
  });

  return (
    <Modal
      aberto={aberto}
      aoMudarAberto={(proximo) => {
        if (!proximo) fechar();
      }}
      bloquearFechamento={desativar.isPending}
      titulo="Desativar verificação em duas etapas"
      descricao="Sua conta fica protegida só pela senha."
      rodape={
        <>
          <Botao disabled={desativar.isPending} onClick={fechar}>
            Cancelar
          </Botao>
          <Botao
            type="submit"
            form="formulario-desativar-2fa"
            variante="perigoSolido"
            carregando={desativar.isPending}
          >
            Desativar
          </Botao>
        </>
      }
    >
      <form
        id="formulario-desativar-2fa"
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(evento) => void enviar(evento)}
      >
        {areas.length > 0 && (
          <Aviso tom="alerta" titulo="Estas áreas deixarão de abrir para você:">
            <ul className="mt-1 list-disc pl-5">
              {areas.map((area) => (
                <li key={area}>{area}</li>
              ))}
            </ul>
          </Aviso>
        )}
        <AvisoErroApi erro={erro} />
        <CampoCodigoDoisFatores formulario={formulario} />
      </form>
    </Modal>
  );
}
