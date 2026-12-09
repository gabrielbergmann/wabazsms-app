import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useFieldArray } from 'react-hook-form';
import { AreaTexto } from '@/compartilhado/ui/area-texto';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import {
  CAMPOS_INSTITUCIONAL,
  corpoInstitucional,
  esquemaInstitucional,
  MAXIMO_SERVICOS,
  mensagensInstitucional,
  SERVICO_VAZIO,
  valoresInstitucional,
  type ValoresInstitucional,
} from '../esquemas/esquema-institucional';
import { useFormularioSecao } from '../hooks/use-formulario-secao';
import { DICA_OBRIGATORIO_PUBLICAR } from './etapa-empresa';
import { FormularioEtapa, type PropsEtapa } from './formulario-etapa';

/** Etapa Institucional (RF09 a RF11): texto "sobre" e de 0 a 8 produtos ou serviços. */
export function EtapaInstitucional({ landing, informarSujo, aoConcluir, ref }: PropsEtapa) {
  const { formulario, salvar, salvando, erroEnvio } = useFormularioSecao<ValoresInstitucional>({
    landing,
    secao: 'institucional',
    resolver: zodResolver(esquemaInstitucional, mensagensInstitucional),
    valores: valoresInstitucional,
    corpo: (valores) => ({ institucional: corpoInstitucional(valores) }),
    campos: CAMPOS_INSTITUCIONAL,
    informarSujo,
    ref,
  });
  const {
    register,
    control,
    formState: { errors },
  } = formulario;
  const servicos = useFieldArray({ control, name: 'servicos' });
  const cheio = servicos.fields.length >= MAXIMO_SERVICOS;

  return (
    <FormularioEtapa
      etapa="institucional"
      salvar={salvar}
      salvando={salvando}
      erroEnvio={erroEnvio}
      aoConcluir={aoConcluir}
    >
      <CampoFormulario
        rotulo="Sobre a empresa"
        dica={`História, missão e diferenciais. ${DICA_OBRIGATORIO_PUBLICAR}`}
        erro={errors.sobre?.message}
      >
        <AreaTexto rows={6} {...register('sobre')} />
      </CampoFormulario>
      <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
        <legend className="mb-1 text-[13px] font-semibold">Produtos e serviços</legend>
        <p className="text-[12.5px] text-texto-3">
          Até {MAXIMO_SERVICOS} itens. Inclua pelo menos um para publicar.
        </p>
        {errors.servicos?.message !== undefined && (
          <p role="alert" className="text-[12.5px] text-perigo">
            {errors.servicos.message}
          </p>
        )}
        <ol className="flex flex-col gap-3">
          {servicos.fields.map((campo, indice) => (
            <li
              key={campo.id}
              aria-label={`Produto ou serviço ${indice + 1}`}
              className="flex flex-col gap-3 rounded-cartao border border-borda p-3.5"
            >
              <div className="flex items-start gap-2">
                <CampoFormulario
                  rotulo={`Nome do item ${indice + 1}`}
                  erro={errors.servicos?.[indice]?.titulo?.message}
                  className="flex-1"
                >
                  <Entrada {...register(`servicos.${indice}.titulo`)} />
                </CampoFormulario>
                <Botao
                  type="button"
                  variante="fantasma"
                  tamanho="icone"
                  className="mt-6"
                  aria-label={`Remover o item ${indice + 1}`}
                  onClick={() => {
                    servicos.remove(indice);
                  }}
                >
                  <Trash2 aria-hidden="true" size={15} />
                </Botao>
              </div>
              <CampoFormulario
                rotulo={`Descrição do item ${indice + 1}`}
                erro={errors.servicos?.[indice]?.descricao?.message}
              >
                <AreaTexto rows={2} {...register(`servicos.${indice}.descricao`)} />
              </CampoFormulario>
            </li>
          ))}
        </ol>
        <div>
          <Botao
            type="button"
            disabled={cheio}
            onClick={() => {
              servicos.append({ ...SERVICO_VAZIO });
            }}
          >
            <Plus aria-hidden="true" size={15} />
            Adicionar produto ou serviço
          </Botao>
        </div>
      </fieldset>
    </FormularioEtapa>
  );
}
