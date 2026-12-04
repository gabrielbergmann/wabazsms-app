/** Ordem importa: Edge e Opera se anunciam também como Chrome; Chrome, como Safari. */
const NAVEGADORES: readonly (readonly [RegExp, string])[] = [
  [/Edg(A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Version\/[\d.]+.*Safari\//, 'Safari'],
];

/** iPhone e iPad trazem "Mac OS X" no texto: vêm antes do macOS. */
const SISTEMAS: readonly (readonly [RegExp, string])[] = [
  [/Windows NT/, 'Windows'],
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Android/, 'Android'],
  [/CrOS/, 'ChromeOS'],
  [/Macintosh|Mac OS X/, 'macOS'],
  [/Linux/, 'Linux'],
];

export const DISPOSITIVO_DESCONHECIDO = 'Dispositivo desconhecido';

function primeiro(texto: string, regras: readonly (readonly [RegExp, string])[]): string | null {
  return regras.find(([padrao]) => padrao.test(texto))?.[1] ?? null;
}

/** "Chrome no macOS" a partir do `agenteUsuario` da sessão (RF35). */
export function descreverAgente(agente: string | null | undefined): string {
  if (agente === null || agente === undefined || agente.trim() === '') {
    return DISPOSITIVO_DESCONHECIDO;
  }
  const navegador = primeiro(agente, NAVEGADORES);
  const sistema = primeiro(agente, SISTEMAS);
  if (navegador !== null && sistema !== null) return `${navegador} no ${sistema}`;
  return navegador ?? sistema ?? DISPOSITIVO_DESCONHECIDO;
}
