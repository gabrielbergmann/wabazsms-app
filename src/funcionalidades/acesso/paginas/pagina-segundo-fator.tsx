import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useVerificarSegundoFator } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import {
  corpoCodigoDoisFatores,
  esquemaCodigoDoisFatores,
  type ValoresCodigoDoisFatores,
} from '@/compartilhado/dominio/dois-fatores';
import { Botao } from '@/compartilhado/ui/botao';
import { exibirToast } from '@/compartilhado/ui/toast';
import { caminhoSeguro } from '@/compartilhado/utilitarios/caminho-seguro';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import { CampoCodigoDoisFatores } from '@/compartilhado/ui/campo-codigo-dois-fatores';
import { comVoltar } from '../dominio/voltar';

export const MENSAGEM_DESAFIO_EXPIRADO = 'A verificação expirou. Entre de novo.';

/** `/entrar/segundo-fator` (RF22 a RF24, ADR-001). */
export function PaginaSegundoFator() {
  const [busca] = useSearchParams();
  const voltar = busca.get('voltar');
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const formulario = useForm<ValoresCodigoDoisFatores>({
    resolver: zodResolver(esquemaCodigoDoisFatores),
    mode: 'onSubmit',
    defaultValues: { modo: 'aplicativo', codigo: '' },
  });
  const verificar = useVerificarSegundoFator({ mutation: { meta: { erroTratadoNaTela: true } } });

  const enviar = formulario.handleSubmit((valores) => {
    definirErroEnvio(null);
    verificar.mutate(
      { data: corpoCodigoDoisFatores(valores) },
      {
        onSuccess: ({ retorno }) => {
          void (async () => {
            queryClient.clear();
            // `retorno` vem do login pelo Google; no login por senha vale o `voltar`.
            await navegar(caminhoSeguro(retorno ?? voltar));
          })();
        },
        onError: (erro) => {
          void (async () => {
            if (erro instanceof ErroApi && erro.codigo === 'IDENTIDADE_DESAFIO_INVALIDO') {
              exibirToast({ tom: 'erro', titulo: MENSAGEM_DESAFIO_EXPIRADO });
              await navegar(comVoltar('/entrar', voltar));
              return;
            }
            if (erro instanceof ErroApi && erro.codigo === 'IDENTIDADE_CODIGO_2FA_INVALIDO') {
              formulario.resetField('codigo');
              formulario.setError(
                'codigo',
                { type: 'api', message: erro.detail },
                { shouldFocus: true },
              );
              return;
            }
            definirErroEnvio(erro);
          })();
        },
      },
    );
  });

  return (
    <>
      <CabecalhoAcesso
        titulo="Verificação em duas etapas"
        descricao="Confirme que é você para terminar de entrar."
      />
      <form noValidate className="flex flex-col gap-4" onSubmit={(evento) => void enviar(evento)}>
        <AvisoErroApi erro={erroEnvio} />
        <CampoCodigoDoisFatores formulario={formulario} />
        <Botao
          type="submit"
          variante="primario"
          tamanho="lg"
          className="w-full"
          carregando={verificar.isPending}
        >
          Verificar e entrar
        </Botao>
        <p className="text-center text-texto-2">
          <Link
            to={comVoltar('/entrar', voltar)}
            className="font-medium text-texto underline-offset-2 hover:underline"
          >
            Voltar para entrar
          </Link>
        </p>
      </form>
    </>
  );
}
