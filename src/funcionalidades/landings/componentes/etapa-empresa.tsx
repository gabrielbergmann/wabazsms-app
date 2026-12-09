import { zodResolver } from '@hookform/resolvers/zod';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { AreaTexto } from '@/compartilhado/ui/area-texto';
import { Entrada } from '@/compartilhado/ui/entrada';
import {
  CAMPOS_EMPRESA,
  corpoEmpresa,
  esquemaEmpresa,
  mensagensEmpresa,
  valoresEmpresa,
  type ValoresEmpresa,
} from '../esquemas/esquema-empresa';
import { useFormularioSecao } from '../hooks/use-formulario-secao';
import { FormularioEtapa, type PropsEtapa } from './formulario-etapa';

export const DICA_OBRIGATORIO_PUBLICAR = 'Necessário para publicar.';

/** Etapa Empresa (RF09 a RF11): seção `dados.empresa`. */
export function EtapaEmpresa({ landing, informarSujo, aoConcluir, ref }: PropsEtapa) {
  const { formulario, salvar, salvando, erroEnvio } = useFormularioSecao<ValoresEmpresa>({
    landing,
    secao: 'empresa',
    resolver: zodResolver(esquemaEmpresa, mensagensEmpresa),
    valores: valoresEmpresa,
    corpo: (valores) => ({ empresa: corpoEmpresa(valores) }),
    campos: CAMPOS_EMPRESA,
    informarSujo,
    ref,
  });
  const {
    register,
    formState: { errors },
  } = formulario;

  return (
    <FormularioEtapa
      etapa="empresa"
      salvar={salvar}
      salvando={salvando}
      erroEnvio={erroEnvio}
      aoConcluir={aoConcluir}
    >
      <div className="grid grid-cols-2 gap-4 max-[601px]:grid-cols-1">
        <CampoFormulario
          rotulo="Nome da empresa"
          dica={DICA_OBRIGATORIO_PUBLICAR}
          erro={errors.nomeEmpresa?.message}
        >
          <Entrada autoComplete="organization" {...register('nomeEmpresa')} />
        </CampoFormulario>
        <CampoFormulario rotulo="Razão social" erro={errors.razaoSocial?.message}>
          <Entrada {...register('razaoSocial')} />
        </CampoFormulario>
        <CampoFormulario
          rotulo="Segmento"
          dica="Ex.: Marketing digital, Clínica odontológica."
          erro={errors.segmento?.message}
        >
          <Entrada {...register('segmento')} />
        </CampoFormulario>
        <CampoFormulario rotulo="CNPJ" dica="Só os números." erro={errors.cnpj?.message}>
          <Entrada inputMode="numeric" autoComplete="off" {...register('cnpj')} />
        </CampoFormulario>
        <CampoFormulario rotulo="Ano de fundação" erro={errors.anoFundacao?.message}>
          <Entrada inputMode="numeric" autoComplete="off" {...register('anoFundacao')} />
        </CampoFormulario>
      </div>
      <CampoFormulario
        rotulo="Descrição curta"
        dica={`Até 300 caracteres. ${DICA_OBRIGATORIO_PUBLICAR}`}
        erro={errors.descricao?.message}
      >
        <AreaTexto rows={3} {...register('descricao')} />
      </CampoFormulario>
    </FormularioEtapa>
  );
}
