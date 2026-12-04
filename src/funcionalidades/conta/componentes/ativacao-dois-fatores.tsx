import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  useAtivarDoisFatores,
  useConfigurarDoisFatores,
} from '@/compartilhado/api/gerado/hooks/conta/conta';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { atributosCampoCodigo } from '@/compartilhado/dominio/dois-fatores';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { BotaoCopiar } from '@/compartilhado/ui/botao-copiar';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { QrCode } from '@/compartilhado/ui/qr-code';
import {
  esquemaFormularioCodigoAplicativo,
  type ValoresCodigoAplicativo,
} from '../esquemas/esquema-codigo-aplicativo';

/** Erros que mostram o estado atual em vez do formulário (RF32). */
const CODIGOS_ESTADO_MUDOU: readonly string[] = [
  'IDENTIDADE_SEGUNDO_FATOR_JA_ATIVO',
  'IDENTIDADE_SEGUNDO_FATOR_INATIVO',
];

export interface PropsAtivacaoDoisFatores {
  /** Recebe os códigos de recuperação da ativação, para mostrar uma vez (RF31). */
  aoAtivar: (codigos: readonly string[]) => void;
}

/**
 * Ativação da 2FA (RF30, RF32): segredo e QR Code ficam só nesta tela (`gcTime: 0` e
 * `reset` ao concluir), nunca em armazenamento do navegador (RF34).
 */
export function AtivacaoDoisFatores({ aoAtivar }: PropsAtivacaoDoisFatores) {
  const queryClient = useQueryClient();
  const [erro, definirErro] = useState<unknown>(null);
  const configurar = useConfigurarDoisFatores({
    mutation: { gcTime: 0, meta: { erroTratadoNaTela: true } },
  });
  const ativar = useAtivarDoisFatores({
    mutation: { gcTime: 0, meta: { erroTratadoNaTela: true } },
  });
  const formulario = useForm<ValoresCodigoAplicativo>({
    resolver: zodResolver(esquemaFormularioCodigoAplicativo),
    defaultValues: { codigo: '' },
  });
  const configuracao = configurar.data;

  function iniciar() {
    definirErro(null);
    configurar.mutate(undefined, { onError: definirErro });
  }

  function cancelar() {
    configurar.reset();
    formulario.reset();
    definirErro(null);
  }

  const enviar = formulario.handleSubmit((valores) => {
    definirErro(null);
    ativar.mutate(
      { data: valores },
      {
        onSuccess: ({ codigosRecuperacao }) => {
          cancelar();
          ativar.reset();
          aoAtivar(codigosRecuperacao);
        },
        onError: (falha) => {
          void (async () => {
            const codigo = falha instanceof ErroApi ? falha.codigo : '';
            if (codigo === 'IDENTIDADE_CODIGO_2FA_INVALIDO' && falha instanceof ErroApi) {
              formulario.resetField('codigo');
              formulario.setError(
                'codigo',
                { type: 'api', message: falha.detail },
                { shouldFocus: true },
              );
              return;
            }
            if (codigo === 'IDENTIDADE_SEGUNDO_FATOR_SEM_CONFIGURACAO') {
              cancelar();
              definirErro(falha);
              return;
            }
            if (CODIGOS_ESTADO_MUDOU.includes(codigo)) {
              cancelar();
              await queryClient.invalidateQueries({ queryKey: chaveSessao() });
              return;
            }
            definirErro(falha);
          })();
        },
      },
    );
  });

  if (configuracao === undefined) {
    return (
      <div className="flex flex-col gap-4">
        <AvisoErroApi erro={erro} />
        <p className="max-w-prose text-texto-2">
          Além da senha, peça um código do aplicativo autenticador (Google Authenticator, Microsoft
          Authenticator, 1Password e outros) ao entrar.
        </p>
        <div>
          <Botao
            variante="primario"
            icone={<ShieldCheck aria-hidden="true" size={15} />}
            carregando={configurar.isPending}
            onClick={iniciar}
          >
            Ativar verificação em duas etapas
          </Botao>
        </div>
      </div>
    );
  }

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(evento) => void enviar(evento)}>
      <AvisoErroApi erro={erro} />
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-texto-2">
        <li>Abra o aplicativo autenticador e leia o QR Code (ou digite a chave).</li>
        <li>Digite o código de 6 números que o aplicativo mostrar.</li>
      </ol>
      <div className="flex flex-wrap items-start gap-5">
        <QrCode
          valor={configuracao.otpauthUri}
          rotulo="QR Code para configurar o aplicativo autenticador"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <p className="text-[13px] font-medium">Chave para digitar no aplicativo</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 rounded-pequeno bg-superficie-3 px-2 py-1 font-mono text-[13px] break-all">
                {configuracao.segredoBase32}
              </code>
              <BotaoCopiar texto={configuracao.segredoBase32} rotulo="Copiar chave" somenteIcone />
            </div>
          </div>
          <CampoFormulario
            rotulo="Código do aplicativo"
            erro={formulario.formState.errors.codigo?.message}
            obrigatorio
          >
            <Entrada {...atributosCampoCodigo('aplicativo')} {...formulario.register('codigo')} />
          </CampoFormulario>
          <div className="flex flex-wrap gap-2">
            <Botao type="submit" variante="primario" carregando={ativar.isPending}>
              Ativar
            </Botao>
            <Botao disabled={ativar.isPending} onClick={cancelar}>
              Cancelar
            </Botao>
          </div>
        </div>
      </div>
    </form>
  );
}
