import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';

export interface PropsFiltroPeriodo {
  de: string;
  ate: string;
  aoMudar: (periodo: { de?: string; ate?: string }) => void;
  /** Erro do período (validação local ou `detail` da API), mostrado junto do "Até". */
  erro?: string | undefined;
}

/** Datas "De" e "Até" (`AAAA-MM-DD`) das barras de filtro da plataforma. */
export function FiltroPeriodo({ de, ate, aoMudar, erro }: PropsFiltroPeriodo) {
  return (
    <>
      <CampoFormulario rotulo="De" className="flex-row flex-wrap items-center gap-2">
        <Entrada
          type="date"
          tamanho="sm"
          value={de}
          onChange={(evento) => {
            aoMudar({ de: evento.target.value });
          }}
        />
      </CampoFormulario>
      <CampoFormulario rotulo="Até" erro={erro} className="flex-row flex-wrap items-center gap-2">
        <Entrada
          type="date"
          tamanho="sm"
          value={ate}
          onChange={(evento) => {
            aoMudar({ ate: evento.target.value });
          }}
        />
      </CampoFormulario>
    </>
  );
}
