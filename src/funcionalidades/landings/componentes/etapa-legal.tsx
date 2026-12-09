import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { useState } from 'react';
import { getObterTextosLegaisPadraoLandingQueryOptions } from '@/compartilhado/api/gerado/hooks/landings/landings';
import { AreaTexto } from '@/compartilhado/ui/area-texto';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import {
  CAMPOS_LEGAL,
  corpoLegal,
  esquemaLegal,
  mensagensLegal,
  valoresLegal,
  type ValoresLegal,
} from '../esquemas/esquema-legal';
import { useFormularioSecao } from '../hooks/use-formulario-secao';
import { DICA_OBRIGATORIO_PUBLICAR } from './etapa-empresa';
import { FormularioEtapa, type PropsEtapa } from './formulario-etapa';

/** RF14 (RF-LP-07). */
export const TEXTO_REVISAO_JURIDICA =
  'Os modelos são genéricos. Revise os textos com o seu jurídico antes de publicar.';

/**
 * Etapa Legal (RF09 a RF11, RF14): "Usar modelo" preenche Política de Privacidade e Termos de
 * Uso com os textos padrão da API; eles continuam editáveis e só vão para a API ao salvar.
 */
export function EtapaLegal({ landing, informarSujo, aoConcluir, ref }: PropsEtapa) {
  const queryClient = useQueryClient();
  const [buscandoModelo, definirBuscandoModelo] = useState(false);
  const [erroModelo, definirErroModelo] = useState<unknown>(null);
  const { formulario, salvar, salvando, erroEnvio } = useFormularioSecao<ValoresLegal>({
    landing,
    secao: 'legal',
    resolver: zodResolver(esquemaLegal, mensagensLegal),
    valores: valoresLegal,
    corpo: (valores) => ({ legal: corpoLegal(valores) }),
    campos: CAMPOS_LEGAL,
    informarSujo,
    ref,
  });
  const {
    register,
    setValue,
    formState: { errors },
  } = formulario;

  async function usarModelo() {
    definirErroModelo(null);
    definirBuscandoModelo(true);
    try {
      const textos = await queryClient.query({
        ...getObterTextosLegaisPadraoLandingQueryOptions(landing.id),
        meta: { erroTratadoNaTela: true },
      });
      const opcoes = { shouldDirty: true, shouldValidate: true } as const;
      setValue('politicaPrivacidade', textos.politicaPrivacidade, opcoes);
      setValue('termosUso', textos.termosUso, opcoes);
    } catch (erro) {
      definirErroModelo(erro);
    } finally {
      definirBuscandoModelo(false);
    }
  }

  return (
    <FormularioEtapa
      etapa="legal"
      salvar={salvar}
      salvando={salvando}
      erroEnvio={erroEnvio}
      aoConcluir={aoConcluir}
    >
      <Aviso
        tom="alerta"
        acao={
          <Botao
            type="button"
            tamanho="sm"
            carregando={buscandoModelo}
            onClick={() => {
              void usarModelo();
            }}
          >
            <FileText aria-hidden="true" size={14} />
            Usar modelo
          </Botao>
        }
      >
        {TEXTO_REVISAO_JURIDICA}
      </Aviso>
      <AvisoErroApi erro={erroModelo} />
      <CampoFormulario
        rotulo="Política de Privacidade"
        dica={DICA_OBRIGATORIO_PUBLICAR}
        erro={errors.politicaPrivacidade?.message}
      >
        <AreaTexto rows={10} {...register('politicaPrivacidade')} />
      </CampoFormulario>
      <CampoFormulario
        rotulo="Termos de Uso"
        dica={DICA_OBRIGATORIO_PUBLICAR}
        erro={errors.termosUso?.message}
      >
        <AreaTexto rows={10} {...register('termosUso')} />
      </CampoFormulario>
      <CampoFormulario
        rotulo="Informações adicionais"
        dica="Opcional. Ex.: dados do encarregado de dados (DPO)."
        erro={errors.informacoesAdicionais?.message}
      >
        <AreaTexto rows={4} {...register('informacoesAdicionais')} />
      </CampoFormulario>
    </FormularioEtapa>
  );
}
