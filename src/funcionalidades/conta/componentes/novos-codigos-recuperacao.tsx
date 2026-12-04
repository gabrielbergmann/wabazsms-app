import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useGerarCodigosRecuperacao } from '@/compartilhado/api/gerado/hooks/conta/conta';
import { atributosCampoCodigo } from '@/compartilhado/dominio/dois-fatores';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { Modal } from '@/compartilhado/ui/modal';
import {
  esquemaFormularioCodigoAplicativo,
  type ValoresCodigoAplicativo,
} from '../esquemas/esquema-codigo-aplicativo';

export interface PropsNovosCodigosRecuperacao {
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  aoGerar: (codigos: readonly string[]) => void;
}

/** "Gerar novos códigos de recuperação" (RF33): pede o código do aplicativo. */
export function NovosCodigosRecuperacao({
  aberto,
  aoMudarAberto,
  aoGerar,
}: PropsNovosCodigosRecuperacao) {
  const [erro, definirErro] = useState<unknown>(null);
  const formulario = useForm<ValoresCodigoAplicativo>({
    resolver: zodResolver(esquemaFormularioCodigoAplicativo),
    defaultValues: { codigo: '' },
  });
  const gerar = useGerarCodigosRecuperacao({
    mutation: { gcTime: 0, meta: { erroTratadoNaTela: true } },
  });

  function fechar() {
    formulario.reset();
    definirErro(null);
    aoMudarAberto(false);
  }

  const enviar = formulario.handleSubmit((valores) => {
    definirErro(null);
    gerar.mutate(
      { data: valores },
      {
        onSuccess: ({ codigosRecuperacao }) => {
          gerar.reset();
          fechar();
          aoGerar(codigosRecuperacao);
        },
        onError: (falha) => {
          if (falha instanceof ErroApi && falha.codigo === 'IDENTIDADE_CODIGO_2FA_INVALIDO') {
            formulario.resetField('codigo');
            formulario.setError(
              'codigo',
              { type: 'api', message: falha.detail },
              { shouldFocus: true },
            );
            return;
          }
          definirErro(falha);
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
      bloquearFechamento={gerar.isPending}
      titulo="Gerar novos códigos de recuperação"
      rodape={
        <>
          <Botao disabled={gerar.isPending} onClick={fechar}>
            Cancelar
          </Botao>
          <Botao
            type="submit"
            form="formulario-novos-codigos"
            variante="primario"
            carregando={gerar.isPending}
          >
            Gerar códigos
          </Botao>
        </>
      }
    >
      <form
        id="formulario-novos-codigos"
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(evento) => void enviar(evento)}
      >
        <Aviso tom="alerta">Os códigos anteriores deixam de valer.</Aviso>
        <AvisoErroApi erro={erro} />
        <CampoFormulario
          rotulo="Código do aplicativo"
          erro={formulario.formState.errors.codigo?.message}
          obrigatorio
        >
          <Entrada {...atributosCampoCodigo('aplicativo')} {...formulario.register('codigo')} />
        </CampoFormulario>
      </form>
    </Modal>
  );
}
