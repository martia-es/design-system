/** Utilidades de color sin dependencias: mezcla, luminancia y contraste WCAG. */

export type Rgb = [number, number, number];

export function parseHex(hex: string): Rgb {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`Color hexadecimal no válido: "${hex}"`);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function toHex([r, g, b]: Rgb): string {
  return '#' + [r, g, b].map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('');
}

/** Mezcla `a` con `b`: t=0 devuelve `a`, t=1 devuelve `b`. */
export function mix(a: string, b: string, t: number): string {
  const x = parseHex(a), y = parseHex(b);
  return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t) as Rgb);
}

export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Relación de contraste WCAG entre dos colores (1 a 21). */
export function contrast(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Acerca `color` hacia `toward` en pasos de 2 % hasta que alcance `min` de contraste con `against`.
 * Si no llega, devuelve el último intento (el más cercano a `toward`).
 */
export function ensureContrast(color: string, against: string, min: number, toward: string): string {
  let out = color;
  for (let t = 0; t <= 0.9 && contrast(out, against) < min; t += 0.02) out = mix(color, toward, t);
  return out;
}
