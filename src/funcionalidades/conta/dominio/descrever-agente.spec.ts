import { describe, expect, it } from 'vitest';
import { descreverAgente, DISPOSITIVO_DESCONHECIDO } from './descrever-agente';

const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const EDGE_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const FIREFOX_LINUX = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';
const CHROME_ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

describe('descreverAgente', () => {
  it.each([
    [CHROME_MAC, 'Chrome no macOS'],
    [SAFARI_IPHONE, 'Safari no iOS'],
    [EDGE_WINDOWS, 'Edge no Windows'],
    [FIREFOX_LINUX, 'Firefox no Linux'],
    [CHROME_ANDROID, 'Chrome no Android'],
    ['curl/8.7.1', DISPOSITIVO_DESCONHECIDO],
    ['Something (Windows NT 10.0)', 'Windows'],
    ['', DISPOSITIVO_DESCONHECIDO],
    [null, DISPOSITIVO_DESCONHECIDO],
  ])('%s → %s', (agente, esperado) => {
    expect(descreverAgente(agente)).toBe(esperado);
  });
});
