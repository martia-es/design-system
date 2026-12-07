import { createContext, useContext, useMemo, type CSSProperties, type ElementType, type ReactNode } from 'react';
import { createTheme, type Theme, type Mode, type PresetName } from '@martia_es/css';
import { cx } from './utils';

export interface ThemeScope { className: string; style?: CSSProperties }
const Ctx = createContext<ThemeScope>({ className: '' });
/** Clase y variables del tema activo; los componentes con portal las reaplican fuera del árbol. */
export const useThemeScope = (): ThemeScope => useContext(Ctx);

export interface ThemeProviderProps {
  /** Nombre de un tema incluido en @martia_es/css (`mason`, `memtrace`) o un tema calculado con `createTheme`. */
  theme: PresetName | Theme;
  mode?: Mode;
  /** `compact`: densidad de herramienta de trabajo (tablas, filtros, formularios largos). */
  density?: 'comfortable' | 'compact';
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/**
 * Activa un tema para todo lo que contiene. Para los presets basta la clase; para un tema
 * propio escribe las variables en línea (no necesitas CSS extra).
 */
export function ThemeProvider({ theme, mode = 'light', density = 'comfortable', as: Tag = 'div', className, style, children }: ThemeProviderProps) {
  const scope = useMemo<ThemeScope>(() => {
    const dark = mode === 'dark';
    if (typeof theme === 'string') return { className: cx('martia-root', `martia-theme-${theme}`, dark && 'martia-dark', density === 'compact' && 'martia-compact') };
    return { className: cx('martia-root', dark && 'martia-dark', density === 'compact' && 'martia-compact'), style: (dark ? theme.dark : theme.light) as CSSProperties };
  }, [theme, mode, density]);
  return (
    <Ctx.Provider value={scope}>
      <Tag className={cx(scope.className, className)} style={{ ...scope.style, ...style }}>{children}</Tag>
    </Ctx.Provider>
  );
}

export { createTheme };
