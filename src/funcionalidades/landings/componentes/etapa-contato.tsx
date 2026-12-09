import { zodResolver } from '@hookform/resolvers/zod';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { Selecao } from '@/compartilhado/ui/selecao';
import {
  CAMPOS_CONTATO,
  corpoContato,
  esquemaContato,
  mensagensContato,
  UFS,
  valoresContato,
  type ValoresContato,
} from '../esquemas/esquema-contato';
import { useFormularioSecao } from '../hooks/use-formulario-secao';
import { DICA_OBRIGATORIO_PUBLICAR } from './etapa-empresa';
import { FormularioEtapa, type PropsEtapa } from './formulario-etapa';

const OPCOES_UF = UFS.map((uf) => ({ valor: uf, rotulo: uf }));

/** Etapa Contato (RF09 a RF11): seção `dados.contato`. */
export function EtapaContato({ landing, informarSujo, aoConcluir, ref }: PropsEtapa) {
  const { formulario, salvar, salvando, erroEnvio } = useFormularioSecao<ValoresContato>({
    landing,
    secao: 'contato',
    resolver: zodResolver(esquemaContato, mensagensContato),
    valores: valoresContato,
    corpo: (valores) => ({ contato: corpoContato(valores) }),
    campos: CAMPOS_CONTATO,
    informarSujo,
    ref,
  });
  const {
    register,
    formState: { errors },
  } = formulario;

  return (
    <FormularioEtapa
      etapa="contato"
      salvar={salvar}
      salvando={salvando}
      erroEnvio={erroEnvio}
      aoConcluir={aoConcluir}
    >
      <div className="grid grid-cols-2 gap-4 max-[601px]:grid-cols-1">
        <CampoFormulario
          rotulo="E-mail"
          dica={DICA_OBRIGATORIO_PUBLICAR}
          erro={errors.email?.message}
        >
          <Entrada type="email" autoComplete="email" {...register('email')} />
        </CampoFormulario>
        <CampoFormulario
          rotulo="WhatsApp"
          dica="Com DDD. Informe o WhatsApp ou o telefone para publicar."
          erro={errors.whatsapp?.message}
        >
          <Entrada type="tel" inputMode="tel" autoComplete="tel" {...register('whatsapp')} />
        </CampoFormulario>
        <CampoFormulario rotulo="Telefone" dica="Com DDD." erro={errors.telefone?.message}>
          <Entrada type="tel" inputMode="tel" autoComplete="tel" {...register('telefone')} />
        </CampoFormulario>
        <CampoFormulario rotulo="Horário de atendimento" erro={errors.horarioAtendimento?.message}>
          <Entrada {...register('horarioAtendimento')} />
        </CampoFormulario>
        <CampoFormulario
          rotulo="Endereço"
          dica={DICA_OBRIGATORIO_PUBLICAR}
          erro={errors.endereco?.message}
          className="col-span-full"
        >
          <Entrada autoComplete="street-address" {...register('endereco')} />
        </CampoFormulario>
        <CampoFormulario
          rotulo="Cidade"
          dica={DICA_OBRIGATORIO_PUBLICAR}
          erro={errors.cidade?.message}
        >
          <Entrada autoComplete="address-level2" {...register('cidade')} />
        </CampoFormulario>
        <CampoFormulario rotulo="UF" dica={DICA_OBRIGATORIO_PUBLICAR} erro={errors.uf?.message}>
          <Selecao opcoes={OPCOES_UF} textoVazio="Selecione" {...register('uf')} />
        </CampoFormulario>
        <CampoFormulario rotulo="País" erro={errors.pais?.message}>
          <Entrada autoComplete="country-name" {...register('pais')} />
        </CampoFormulario>
      </div>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 text-[13px] font-semibold">Redes sociais</legend>
        <div className="grid grid-cols-2 gap-4 max-[601px]:grid-cols-1">
          <CampoFormulario
            rotulo="Instagram"
            dica="Só o usuário, sem @."
            erro={errors.redesSociais?.instagram?.message}
          >
            <Entrada autoComplete="off" {...register('redesSociais.instagram')} />
          </CampoFormulario>
          <CampoFormulario
            rotulo="Facebook"
            dica="Só o nome da página."
            erro={errors.redesSociais?.facebook?.message}
          >
            <Entrada autoComplete="off" {...register('redesSociais.facebook')} />
          </CampoFormulario>
          <CampoFormulario
            rotulo="LinkedIn"
            dica="Só o identificador da empresa."
            erro={errors.redesSociais?.linkedin?.message}
          >
            <Entrada autoComplete="off" {...register('redesSociais.linkedin')} />
          </CampoFormulario>
          <CampoFormulario
            rotulo="Site"
            dica="Com https://."
            erro={errors.redesSociais?.site?.message}
          >
            <Entrada type="url" autoComplete="url" {...register('redesSociais.site')} />
          </CampoFormulario>
        </div>
      </fieldset>
    </FormularioEtapa>
  );
}
