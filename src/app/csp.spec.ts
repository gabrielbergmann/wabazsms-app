import { describe, expect, it } from 'vitest';
import modelo from '../../docker/default.conf.template?raw';

const politicas = [...modelo.matchAll(/Content-Security-Policy "([^"]+)"/g)].map(
  (achado) => achado[1] ?? '',
);

function diretiva(politica: string, nome: string): string {
  return (
    politica
      .split(';')
      .map((parte) => parte.trim())
      .find((parte) => parte.startsWith(`${nome} `)) ?? ''
  );
}

describe('CSP do nginx (spec 002, RNF02)', () => {
  it('as duas locations têm a mesma política', () => {
    expect(politicas).toHaveLength(2);
    expect(politicas[0]).toBe(politicas[1]);
  });

  it('acrescenta só a Cloudflare do Turnstile e as origens da Meta (spec 006, RNF02)', () => {
    const politica = politicas[0] ?? '';
    expect(diretiva(politica, 'script-src')).toBe(
      "script-src 'self' https://challenges.cloudflare.com https://connect.facebook.net",
    );
    expect(diretiva(politica, 'frame-src')).toBe(
      "frame-src 'self' https://challenges.cloudflare.com https://www.facebook.com https://web.facebook.com ${LANDING_ORIGEM}",
    );
    expect(diretiva(politica, 'connect-src')).toBe(
      "connect-src 'self' ${API_URL} https://*.facebook.com",
    );
    expect(politica.match(/https:\/\/[^\s;]+/g)).toEqual([
      'https://challenges.cloudflare.com',
      'https://connect.facebook.net',
      'https://challenges.cloudflare.com',
      'https://www.facebook.com',
      'https://web.facebook.com',
      'https://*.facebook.com',
    ]);
    expect(diretiva(politica, 'frame-ancestors')).toBe("frame-ancestors 'none'");
  });

  it('libera só a origem das landings em frame-src e a API em img-src (spec 007, RNF03)', () => {
    const politica = politicas[0] ?? '';
    expect(diretiva(politica, 'frame-src')).toContain('${LANDING_ORIGEM}');
    expect(diretiva(politica, 'img-src')).toBe("img-src 'self' data: ${API_URL}");
    expect(politica).not.toMatch(/(^|\s)\*(\s|;|$)/);
  });
});
