export type ClassValue = string | false | null | undefined;
/** Une clases ignorando los valores vacíos. */
export const cx = (...v: ClassValue[]): string => v.filter(Boolean).join(' ');
export const MODIFIER = (base: string, ...mods: ClassValue[]): string => cx(base, ...mods.map((m) => (m ? `${base}--${m}` : null)));
