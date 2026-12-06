import { contrast, ensureContrast, mix } from './color';

/** Los cuatro valores que define cada herramienta. Todo lo demás se deriva. */
export interface ThemeInput {
  /** Color de marca (botón primario, foco, enlaces). */
  accent: string;
  /** Color que da un matiz muy leve a los grises (≈5 %). */
  tint: string;
  /** Color de resalte secundario (gráficos, énfasis). */
  highlight: string;
  /** Radio base en px; el resto de radios salen de él. */
  radius: number;
}

export type Mode = 'light' | 'dark';
export type TokenMap = Record<string, string>;

export interface Theme {
  input: ThemeInput;
  light: TokenMap;
  dark: TokenMap;
  /** Contraste del texto del botón primario sobre su relleno, por modo. */
  contrast: { light: number; dark: number };
  /** true si hubo que oscurecer/aclarar el acento para llegar a AA. */
  adjusted: { light: boolean; dark: boolean };
}

const px = (n: number) => `${n}px`;

function radii(r: number): TokenMap {
  return {
    '--martia-radius': px(r),
    '--martia-radius-sm': px(Math.max(r - 2, 4)),
    '--martia-radius-lg': px(r + 2),
    '--martia-radius-xl': px(r + 4),
  };
}

const alpha = (hex: string, pct: number) => `color-mix(in srgb, ${hex} ${pct}%, transparent)`;

export function createTheme(input: ThemeInput): Theme {
  const { accent: A, tint: N, highlight, radius } = input;

  // ---- claro ----
  const lCard = '#ffffff';
  const lInk = mix('#18181b', N, 0.05);
  const lFill = ensureContrast(A, '#ffffff', 4.5, '#000000');
  const lText = ensureContrast(A, '#ffffff', 5.5, '#000000');
  const lMuted = mix('#52525b', N, 0.06);
  const light: TokenMap = {
    '--martia-bg': '#ffffff', '--martia-card': lCard,
    '--martia-ink': lInk, '--martia-muted': lMuted, '--martia-faint': mix(lMuted, lCard, 0.4),
    '--martia-line': mix('#e4e4e7', N, 0.05), '--martia-line-strong': mix('#d4d4d8', N, 0.05),
    '--martia-chip': mix('#f4f4f5', N, 0.03), '--martia-sel': mix(lCard, lInk, 0.09),
    '--martia-accent': A, '--martia-accent-text': lText, '--martia-accent-soft': mix('#ffffff', A, 0.06), '--martia-halo': alpha(A, 24),
    '--martia-fill': lFill, '--martia-fill-hover': mix(lFill, '#000000', 0.12), '--martia-fill-press': mix(lFill, '#000000', 0.22), '--martia-on-fill': '#ffffff',
    '--martia-highlight': highlight,
    '--martia-ok': '#067647', '--martia-ok-bg': '#f1faf5', '--martia-warn': '#b54708', '--martia-warn-bg': '#fdf7ec',
    '--martia-err': '#b42318', '--martia-err-bg': '#fdf3f2', '--martia-on-err': '#ffffff',
    '--martia-overlay': 'rgba(24, 24, 27, 0.42)',
    '--martia-shadow': `0 10px 30px -12px ${alpha(lInk, 18)}`,
    ...radii(radius),
  };

  // ---- oscuro ----
  const dCard = mix('#111113', N, 0.04);
  const dOn = '#06100f';
  const dFill = ensureContrast(mix(A, '#ffffff', 0.1), dOn, 4.5, '#ffffff');
  const dInk = mix('#fafafa', N, 0.04);
  const dMuted = mix('#a1a1aa', N, 0.06);
  const dark: TokenMap = {
    '--martia-bg': mix('#09090b', N, 0.04), '--martia-card': dCard,
    '--martia-ink': dInk, '--martia-muted': dMuted, '--martia-faint': mix(dMuted, dCard, 0.4),
    '--martia-line': mix('#27272a', N, 0.05), '--martia-line-strong': mix('#3f3f46', N, 0.06),
    '--martia-chip': mix('#1b1b1e', N, 0.04), '--martia-sel': mix(dCard, dInk, 0.12),
    '--martia-accent': dFill, '--martia-accent-text': mix(A, '#ffffff', 0.55), '--martia-accent-soft': mix(dCard, A, 0.12), '--martia-halo': alpha(A, 40),
    '--martia-fill': dFill, '--martia-fill-hover': mix(dFill, '#ffffff', 0.14), '--martia-fill-press': mix(dFill, '#000000', 0.12), '--martia-on-fill': dOn,
    '--martia-highlight': highlight,
    '--martia-ok': '#6ee79a', '--martia-ok-bg': '#10231a', '--martia-warn': '#ffd27a', '--martia-warn-bg': '#2a2110',
    '--martia-err': '#ff9baf', '--martia-err-bg': '#2d151b', '--martia-on-err': '#2a0610',
    '--martia-overlay': 'rgba(0, 0, 0, 0.62)',
    '--martia-shadow': `0 10px 30px -12px ${alpha('#000000', 70)}`,
    ...radii(radius),
  };

  return {
    input, light, dark,
    contrast: { light: contrast(lFill, '#ffffff'), dark: contrast(dFill, dOn) },
    adjusted: { light: lFill.toLowerCase() !== A.toLowerCase(), dark: dFill.toLowerCase() !== mix(A, '#ffffff', 0.1).toLowerCase() },
  };
}

const block = (selector: string, map: TokenMap) =>
  `${selector} {\n${Object.entries(map).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;

/** CSS de un tema: `.martia-theme-<name>` (claro) y `.martia-theme-<name>.martia-dark` (oscuro). */
export function themeToCss(name: string, theme: Theme): string {
  return [block(`.martia-theme-${name}`, theme.light), block(`.martia-theme-${name}.martia-dark`, theme.dark)].join('\n\n');
}

/**
 * Para temas calculados en ejecución (p. ej. un color elegido por la persona):
 * escribe las variables directamente en un elemento.
 */
export function applyTheme(el: HTMLElement, theme: Theme, mode: Mode = 'light'): void {
  for (const [k, v] of Object.entries(mode === 'dark' ? theme.dark : theme.light)) el.style.setProperty(k, v);
  el.classList.toggle('martia-dark', mode === 'dark');
}

export const presets = {
  mason: { accent: '#ea580c', tint: '#8a6a55', highlight: '#ff6b4a', radius: 8 },
  memtrace: { accent: '#00857f', tint: '#4d6a67', highlight: '#ff6b4a', radius: 6 },
} satisfies Record<string, ThemeInput>;

export type PresetName = keyof typeof presets;
