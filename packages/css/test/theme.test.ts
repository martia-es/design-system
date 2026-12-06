import { describe, expect, it } from 'vitest';
import { contrast, createTheme, presets, themeToCss, mix, parseHex, ensureContrast } from '../src';

describe('color', () => {
  it('parsea hex corto y largo', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255]);
    expect(parseHex('#ea580c')).toEqual([234, 88, 12]);
  });
  it('rechaza valores no válidos', () => {
    expect(() => parseHex('naranja')).toThrow(/no válido/);
  });
  it('mezcla en los extremos', () => {
    expect(mix('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mix('#000000', '#ffffff', 1)).toBe('#ffffff');
  });
  it('contraste blanco/negro = 21', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });
  it('ensureContrast no toca un color que ya cumple', () => {
    expect(ensureContrast('#000000', '#ffffff', 4.5, '#000000')).toBe('#000000');
  });
});

describe('createTheme', () => {
  for (const [name, input] of Object.entries(presets)) {
    it(`${name}: el botón primario cumple AA en claro y en oscuro`, () => {
      const t = createTheme(input);
      expect(t.contrast.light).toBeGreaterThanOrEqual(4.5);
      expect(t.contrast.dark).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.light['--martia-accent-text'], '#ffffff')).toBeGreaterThanOrEqual(5.5);
    });
  }
  it('Mason: el naranja puro no llega a AA, así que se oscurece el relleno pero se conserva el acento', () => {
    const t = createTheme(presets.mason);
    expect(contrast('#ea580c', '#ffffff')).toBeLessThan(4.5);
    expect(t.adjusted.light).toBe(true);
    expect(t.light['--martia-accent']).toBe('#ea580c');
    expect(t.light['--martia-fill']).not.toBe('#ea580c');
  });
  it('MemTrace: el verde azulado llega a AA sin ajuste visible grande', () => {
    expect(createTheme(presets.memtrace).contrast.light).toBeGreaterThanOrEqual(4.5);
  });
  it('un acento arbitrario (incluso muy claro) acaba cumpliendo AA', () => {
    for (const accent of ['#f59e0b', '#facc15', '#22d3ee', '#2563eb', '#ffffff']) {
      const t = createTheme({ accent, tint: '#5b6475', highlight: '#f59e0b', radius: 8 });
      expect(t.contrast.light, accent).toBeGreaterThanOrEqual(4.5);
      expect(t.contrast.dark, accent).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('light y dark exponen exactamente las mismas variables', () => {
    const t = createTheme(presets.mason);
    expect(Object.keys(t.dark).sort()).toEqual(Object.keys(t.light).sort());
  });
  it('los radios salen del radio base', () => {
    const t = createTheme({ ...presets.mason, radius: 10 });
    expect(t.light['--martia-radius']).toBe('10px');
    expect(t.light['--martia-radius-sm']).toBe('8px');
    expect(t.light['--martia-radius-lg']).toBe('12px');
    expect(t.light['--martia-radius-xl']).toBe('14px');
  });
  it('el radio pequeño nunca baja de 4px', () => {
    expect(createTheme({ ...presets.mason, radius: 4 }).light['--martia-radius-sm']).toBe('4px');
  });
  it('el tinte cambia los grises pero apenas', () => {
    const a = createTheme({ ...presets.mason, tint: '#ff0000' }).light['--martia-ink'];
    const b = createTheme({ ...presets.mason, tint: '#0000ff' }).light['--martia-ink'];
    expect(a).not.toBe(b);
    expect(contrast(a, '#ffffff')).toBeGreaterThan(14);
  });
  it('genera CSS con selectores de tema y de modo oscuro', () => {
    const css = themeToCss('mason', createTheme(presets.mason));
    expect(css).toContain('.martia-theme-mason {');
    expect(css).toContain('.martia-theme-mason.martia-dark {');
    expect(css).toContain('--martia-fill:');
  });
});
