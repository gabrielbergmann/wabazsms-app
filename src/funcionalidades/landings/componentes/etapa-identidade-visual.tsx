import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useWatch } from 'react-hook-form';
import { useListarModelosLanding } from '@/compartilhado/api/gerado/hooks/landings/landings';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { Escolha, GrupoEscolha } from '@/compartilhado/ui/escolha';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import {
  CAMPOS_IDENTIDADE_VISUAL,
  corpoIdentidadeVisual,
  esquemaIdentidadeVisual,
  mensagensIdentidadeVisual,
  valoresIdentidadeVisual,
  type ValoresIdentidadeVisual,
} from '../esquemas/esquema-identidade-visual';
import { useFormularioSecao } from '../hooks/use-formulario-secao';
import { CampoImagemLanding } from './campo-imagem-landing';
import { FormularioEtapa, type PropsEtapa } from './formulario-etapa';

function Amostra({ cor }: { cor: string }) {
  return (
    <span
      aria-hidden="true"
      className="block size-5 rounded-full border border-borda"
      style={{ backgroundColor: cor }}
    />
  );
}

/**
 * Etapa Identidade visual (RF13, RF17 a RF20): modelo, cor e estilo do catálogo da API
 * (`GET /v1/landings/modelos`), mais o logotipo e a galeria, que têm envio próprio.
 */
export function EtapaIdentidadeVisual({ landing, informarSujo, aoConcluir, ref }: PropsEtapa) {
  const catalogo = useListarModelosLanding({ query: { meta: { erroTratadoNaTela: true } } });
  const { formulario, salvar, salvando, erroEnvio } = useFormularioSecao<ValoresIdentidadeVisual>({
    landing,
    secao: 'identidadeVisual',
    resolver: zodResolver(esquemaIdentidadeVisual, mensagensIdentidadeVisual),
    valores: valoresIdentidadeVisual,
    corpo: (valores, atual) => ({ identidadeVisual: corpoIdentidadeVisual(valores, atual) }),
    campos: CAMPOS_IDENTIDADE_VISUAL,
    informarSujo,
    ref,
  });
  const {
    register,
    control,
    formState: { errors },
  } = formulario;
  const corAtual = useWatch({ control, name: 'corPrincipal' });

  return (
    <FormularioEtapa
      etapa="identidade"
      salvar={salvar}
      salvando={salvando}
      erroEnvio={erroEnvio}
      aoConcluir={aoConcluir}
    >
      {catalogo.isPending ? (
        <Esqueleto linhas={6} rotulo="Carregando os modelos" />
      ) : catalogo.isError ? (
        <AvisoErroApi erro={catalogo.error} />
      ) : (
        <>
          <Controller
            control={control}
            name="modelo"
            render={({ field }) => (
              <GrupoEscolha legenda="Modelo" className="grid grid-cols-3 max-[901px]:grid-cols-1">
                {catalogo.data.modelos.map((modelo) => (
                  <Escolha
                    key={modelo.id}
                    nome={field.name}
                    valor={modelo.id}
                    selecionada={field.value === modelo.id}
                    aoSelecionar={() => {
                      field.onChange(modelo.id);
                    }}
                    titulo={modelo.nome}
                    descricao={modelo.descricao}
                  />
                ))}
              </GrupoEscolha>
            )}
          />
          <Controller
            control={control}
            name="corPrincipal"
            render={({ field }) => (
              <GrupoEscolha legenda="Cor principal" className="flex flex-row flex-wrap gap-2">
                {catalogo.data.cores.map((cor) => (
                  <div key={cor} className="w-[150px]">
                    <Escolha
                      nome="corSugerida"
                      valor={cor}
                      selecionada={field.value.toLowerCase() === cor.toLowerCase()}
                      aoSelecionar={() => {
                        field.onChange(cor);
                      }}
                      icone={<Amostra cor={cor} />}
                      titulo={<span className="font-mono text-[12.5px]">{cor}</span>}
                    />
                  </div>
                ))}
              </GrupoEscolha>
            )}
          />
          <CampoFormulario
            rotulo="Outra cor"
            dica="No formato #RRGGBB."
            erro={errors.corPrincipal?.message}
            className="max-w-[260px]"
          >
            <Entrada
              autoComplete="off"
              spellCheck={false}
              icone={<Amostra cor={corAtual} />}
              {...register('corPrincipal')}
            />
          </CampoFormulario>
          <Controller
            control={control}
            name="estilo"
            render={({ field }) => (
              <GrupoEscolha legenda="Estilo" className="grid grid-cols-3 max-[901px]:grid-cols-1">
                {catalogo.data.estilos.map((estilo) => (
                  <Escolha
                    key={estilo.id}
                    nome={field.name}
                    valor={estilo.id}
                    selecionada={field.value === estilo.id}
                    aoSelecionar={() => {
                      field.onChange(estilo.id);
                    }}
                    titulo={estilo.nome}
                  />
                ))}
              </GrupoEscolha>
            )}
          />
        </>
      )}
      <div className="flex flex-col gap-5 border-t border-borda pt-4">
        <CampoImagemLanding landing={landing} uso="LOGO" />
        <CampoImagemLanding landing={landing} uso="GALERIA" />
      </div>
    </FormularioEtapa>
  );
}
