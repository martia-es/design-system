import { useCallback, useEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { cx } from './utils';
import { Icon } from './icons';
import { Spinner } from './actions';

/* ---------- SelectMenu: listbox propio ---------- */
export interface MenuOption<T extends string | number = string> { value: T; label: ReactNode; /** Punto de estado antes de la etiqueta. */ dot?: boolean; disabled?: boolean }
export interface MenuGroup<T extends string | number = string> { group: string; options: MenuOption<T>[] }
export type MenuOptionOrGroup<T extends string | number = string> = MenuOption<T> | MenuGroup<T>;

export interface SelectMenuProps<T extends string | number = string> extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'className' | 'style'> {
  value: T | null | undefined;
  onChange: (value: T) => void;
  options: MenuOptionOrGroup<T>[];
  'aria-label': string;
  placeholder?: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
  emptyLabel?: string;
  size?: 'sm' | 'md';
  /** Contenido fijo al final del menú (p. ej. «Crear nuevo»). */
  footer?: ReactNode;
  className?: string;
  /** Clase extra para el botón disparador (la raíz usa `className`). */
  triggerClassName?: string;
  style?: CSSProperties;
  /** `chip`: el disparador es un filtro compacto con etiqueta y valor (lo usa FilterMenu). */
  appearance?: 'field' | 'chip';
  /** Texto atenuado antes del valor en el modo `chip`. */
  keyLabel?: ReactNode;
  active?: boolean;
}

const flat = <T extends string | number>(items: MenuOptionOrGroup<T>[]): MenuOption<T>[] => items.flatMap((i) => ('group' in i ? i.options : [i]));

/**
 * Selector de una opción con menú propio: teclas ↑ ↓ Inicio Fin Esc, grupos, punto de estado, pie y estado de carga.
 * El menú es `fixed` (se abre hacia arriba si no cabe debajo) para que ningún contenedor con scroll lo recorte.
 */
export function SelectMenu<T extends string | number = string>({
  value, onChange, options, placeholder, loading, loadingLabel = 'Cargando…', emptyLabel = 'Sin opciones', size = 'md', footer, className, triggerClassName, style,
  appearance = 'field', keyLabel, active, disabled, ...rest
}: SelectMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<CSSProperties>({});
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const all = useMemo(() => flat(options), [options]);
  const selected = all.find((o) => o.value === value);
  const ariaLabel = rest['aria-label'];

  const place = useCallback(() => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 12;
    const up = below < 200 && r.top > below;
    setPos({ left: r.left, minWidth: r.width, maxHeight: Math.max(120, Math.min(320, up ? r.top - 12 : below)), ...(up ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) });
  }, []);
  const items = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="option"]:not(:disabled)') ?? [])];
  const close = (refocus = false) => { setOpen(false); if (refocus) trigger.current?.focus(); };
  const show = (focus: 'selected' | 'first' | 'last' | null = null) => {
    if (disabled || loading) return;
    place(); setOpen(true);
    if (focus) requestAnimationFrame(() => { const l = items(); (focus === 'last' ? l.at(-1) : focus === 'first' ? l[0] : l.find((o) => o.getAttribute('aria-selected') === 'true') ?? l[0])?.focus(); });
  };

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => { const t = e.target as Node; if (!root.current?.contains(t) && !menu.current?.contains(t)) setOpen(false); };
    const scroll = (e: Event) => { if (!menu.current?.contains(e.target as Node)) setOpen(false); };
    const resize = () => setOpen(false);
    document.addEventListener('click', outside);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', resize);
    return () => { document.removeEventListener('click', outside); window.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', resize); };
  }, [open]);

  const choose = (v: T) => { onChange(v); close(true); };
  const chip = appearance === 'chip';
  return (
    <div ref={root} className={cx('martia-sm', size === 'sm' && 'martia-sm--sm', chip && 'martia-sm--inline', className)} style={style} onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); close(true); } }}>
      <button {...rest} ref={trigger} type="button" disabled={disabled || loading}
        className={cx('martia-sm__trigger', chip ? 'martia-filter martia-filter--menu' : 'martia-select', chip && active && 'is-active', !selected && !chip && 'is-empty', triggerClassName)}
        aria-haspopup="listbox" aria-expanded={open}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(e.key === 'ArrowUp' ? 'last' : 'selected'); } }}>
        {selected?.dot && <span className="martia-sm__dot" aria-hidden="true" />}
        {keyLabel != null && <span className="martia-filter__key">{keyLabel}</span>}
        <span className="martia-sm__value">{selected?.label ?? placeholder ?? ''}</span>
        {chip && <Icon name="chevD" size={14} aria-hidden="true" />}
      </button>
      {open && (
        <div ref={menu} className="martia-menu martia-sm__menu" role="listbox" aria-label={ariaLabel} style={pos}
          onKeyDown={(e) => {
            const l = items(); const at = l.indexOf(document.activeElement as HTMLElement);
            const go = (i: number) => { e.preventDefault(); l[(i + l.length) % l.length]?.focus(); };
            if (e.key === 'ArrowDown') go(at + 1); else if (e.key === 'ArrowUp') go(at - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(l.length - 1); else if (e.key === 'Tab') close();
          }}>
          {loading ? <div className="martia-sm__loading"><Spinner size="sm" tone="current" />{loadingLabel}</div>
            : all.length === 0 ? <div className="martia-sm__empty">{emptyLabel}</div>
            : options.map((item) => 'group' in item
              ? <div key={`g-${item.group}`}><div className="martia-menu__group">{item.group}</div>{item.options.map((o) => <Opt key={String(o.value)} o={o} on={o.value === value} pick={choose} />)}</div>
              : <Opt key={String(item.value)} o={item} on={item.value === value} pick={choose} />)}
          {footer != null && <div className="martia-sm__footer">{footer}</div>}
        </div>
      )}
    </div>
  );
}

function Opt<T extends string | number>({ o, on, pick }: { o: MenuOption<T>; on: boolean; pick: (v: T) => void }) {
  return (
    <button type="button" role="option" aria-selected={on} disabled={o.disabled} className="martia-menu__item" onClick={() => pick(o.value)}>
      {o.dot && <span className="martia-sm__dot" aria-hidden="true" />}
      <span className="martia-menu__label">{o.label}</span>
      {on && <Icon name="check" size={14} className="martia-sm__check" aria-hidden="true" />}
    </button>
  );
}

/* ---------- FilterMenu: filtro con etiqueta y valor ---------- */
export interface FilterMenuProps {
  label: string;
  /** `undefined` = sin filtrar (muestra `allLabel`). */
  value: string | undefined;
  options: { label: string; value: string }[];
  onChange: (value: string | undefined) => void;
  allLabel?: string;
  emptyLabel?: string;
  className?: string;
}
const ALL = '\u0000all';
/** Filtro compacto («Estado: Todos») con menú de opciones; la primera opción quita el filtro. */
export function FilterMenu({ label, value, options, onChange, allLabel = 'Todos', emptyLabel, className }: FilterMenuProps) {
  const opts = useMemo(() => [{ value: ALL, label: allLabel }, ...options], [options, allLabel]);
  const current = options.find((o) => o.value === value)?.label ?? value ?? allLabel;
  return (
    <SelectMenu appearance="chip" className={className} keyLabel={label} value={value ?? ALL} options={opts} emptyLabel={emptyLabel} active={value !== undefined}
      aria-label={`${label}: ${current}`} onChange={(v) => onChange(v === ALL ? undefined : v)} />
  );
}

/* ---------- Disclosure: bloque plegable suelto ---------- */
export interface DisclosureProps {
  open: boolean;
  onToggle: () => void;
  /** Contenido de la cabecera, a la izquierda del indicador. */
  head: ReactNode;
  children: ReactNode;
  className?: string;
  'data-testid'?: string;
}
export function Disclosure({ open, onToggle, head, children, className, ...rest }: DisclosureProps) {
  return (
    <section className={cx('martia-fold', open && 'is-open', className)}>
      <button type="button" className="martia-fold__head" aria-expanded={open} data-testid={rest['data-testid']} onClick={onToggle}>
        {head}<span className="martia-fold__grow" /><span className="martia-fold__chev" aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="martia-fold__body">{children}</div>}
    </section>
  );
}
