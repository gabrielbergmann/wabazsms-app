import { useBuscaAdiada } from '@/compartilhado/hooks/use-busca-adiada';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';

export interface PropsCampoBuscaAdiada {
  rotulo: string;
  valor: string;
  aoMudar: (valor: string) => void;
  placeholder?: string;
}

/** Filtro de texto da barra (id, ação, slug): vai para a URL só depois de parar de digitar. */
export function CampoBuscaAdiada({ rotulo, valor, aoMudar, placeholder }: PropsCampoBuscaAdiada) {
  const busca = useBuscaAdiada(valor, aoMudar);
  return (
    <CampoFormulario rotulo={rotulo} className="flex-row flex-wrap items-center gap-2">
      <Entrada
        tamanho="sm"
        className="w-[220px]"
        value={busca.texto}
        {...(placeholder !== undefined && { placeholder })}
        onChange={(evento) => {
          busca.mudar(evento.target.value);
        }}
      />
    </CampoFormulario>
  );
}
