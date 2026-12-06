import type { SVGProps } from 'react';

const P = {
  chevD: 'M5 8l5 5 5-5', chevR: 'M8 5l5 5-5 5', chevU: 'M5 12l5-5 5 5', check: 'M4.5 10.5l3.5 3.5 7.5-8', x: 'M5 5l10 10M15 5L5 15', plus: 'M10 4.5v11M4.5 10h11',
  search: 'M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM13.2 13.2l3.3 3.3', copy: 'M7.5 7.5h8v8h-8zM12.5 7.5v-2h-8v8h2', dots: 'M4.5 10h.01M10 10h.01M15.5 10h.01',
  info: 'M10 17.5a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM10 9.2v4.3M10 6.6v.01', ok: 'M10 17.5a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM6.9 10.2l2.2 2.2 4-4.4',
  warn: 'M8.7 4L2.5 14.6a1.5 1.5 0 001.3 2.3h12.4a1.5 1.5 0 001.3-2.3L11.3 4a1.5 1.5 0 00-2.6 0zM10 8.2v3.3M10 14v.01', err: 'M10 17.5a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM10 6.6v4.2M10 13.4v.01',
  edit: 'M4 16l.8-3.2L13 4.6a1.6 1.6 0 012.3 2.3L7.2 15.2zM11.5 6.2l2.3 2.3', trash: 'M5 6h10M8 6V4.5h4V6M6.5 6l.6 9h5.8l.6-9', archive: 'M4 5.5h12v3H4zM5 8.5v6.5h10V8.5M8.2 11.5h3.6',
  folder: 'M3.5 6.5v8h13v-7h-6l-1.5-2h-5.5z', home: 'M3.5 9.5L10 4l6.5 5.5V16h-4v-4.5h-5V16h-4z', grid: 'M3.5 3.5h5v5h-5zM11.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM11.5 11.5h5v5h-5z',
  inbox: 'M3.5 11.5l2-6h9l2 6v4h-13zM3.5 11.5h4l1 2h3l1-2h4', layers: 'M10 3.5l7 3.5-7 3.5-7-3.5zM3 10.5l7 3.5 7-3.5M3 13.5l7 3.5 7-3.5', list: 'M4 5h12M4 10h12M4 15h7',
  users: 'M7.5 9a2.8 2.8 0 100-5.6 2.8 2.8 0 000 5.6zM2.5 16c.4-2.6 2.2-4 5-4s4.6 1.4 5 4M13.5 8.2a2.4 2.4 0 000-4.6M14.5 12.2c1.8.3 2.8 1.6 3 3.8', arrowL: 'M16 10H4M9 5l-5 5 5 5',
  arrowR: 'M4 10h12M11 5l5 5-5 5', arrowUp: 'M10 16V4M5 9l5-5 5 5', arrowDown: 'M10 4v12M5 11l5 5 5-5', sort: 'M7 8l3-3 3 3M7 12l3 3 3-3',
  sidebar: 'M3.5 4.5h13v11h-13zM8 4.5v11', agent: 'M6.5 7h7a2 2 0 012 2v4.5a2 2 0 01-2 2h-7a2 2 0 01-2-2V9a2 2 0 012-2zM10 4v3M8 11.2h.01M12 11.2h.01',
  llm: 'M10 3.5l1.6 4.4 4.4 1.6-4.4 1.6L10 15.5l-1.6-4.4L4 9.5l4.4-1.6z', tool: 'M12.6 4.4a3.4 3.4 0 00-3.3 4.6l-4.9 4.9 1.7 1.7 4.9-4.9a3.4 3.4 0 004.6-3.3l-2.1 2-1.8-.5-.5-1.8z',
  chain: 'M8.5 11.5l3-3M7.5 9.5L6 11a2.8 2.8 0 004 4l1.5-1.5M12.5 10.5L14 9a2.8 2.8 0 00-4-4L8.5 6.5', shield: 'M10 3.5l5.5 2v4.2c0 3.2-2.3 5.6-5.5 6.8-3.2-1.2-5.5-3.6-5.5-6.8V5.5z',
  bell: 'M5.5 8a4.5 4.5 0 019 0c0 4.5 1.5 5.5 1.5 5.5H4S5.5 12.5 5.5 8zM8.5 16a1.6 1.6 0 003 0',
  gear: 'M10 12.8a2.8 2.8 0 100-5.6 2.8 2.8 0 000 5.6zM10 2.8v2M10 15.2v2M2.8 10h2M15.2 10h2M5 5l1.4 1.4M13.6 13.6L15 15M15 5l-1.4 1.4M6.4 13.6L5 15',
} as const;

export type IconName = keyof typeof P;
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> { name: IconName; size?: number; strokeWidth?: number }

/** Icono de trazo (viewBox 20). Decorativo por defecto; pasa `aria-label` para que se anuncie. */
export function Icon({ name, size = 18, strokeWidth = 1.7, ...rest }: IconProps) {
  const labelled = rest['aria-label'] != null;
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden={labelled ? undefined : true} role={labelled ? 'img' : undefined} focusable="false" {...rest}>
      <path d={P[name]} />
    </svg>
  );
}
export const ICON_NAMES = Object.keys(P) as IconName[];
