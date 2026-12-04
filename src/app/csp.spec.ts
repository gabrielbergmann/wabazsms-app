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

  it('acrescenta só a Cloudflare do Turnstile em script-src e frame-src', () => {
    const politica = politicas[0] ?? '';
    expect(diretiva(politica, 'script-src')).toBe(
      "script-src 'self' https://challenges.cloudflare.com",
    );
    expect(diretiva(politica, 'frame-src')).toBe(
      "frame-src 'self' https://challenges.cloudflare.com",
    );
    expect(politica.match(/https:\/\/[^\s;]+/g)).toEqual([
      'https://challenges.cloudflare.com',
      'https://challenges.cloudflare.com',
    ]);
    expect(diretiva(politica, 'frame-ancestors')).toBe("frame-ancestors 'none'");
  });
});
