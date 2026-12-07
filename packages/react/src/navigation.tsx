import { useEffect, useId, useRef, useState, type ElementType, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { cx } from './utils';
import { Icon, type IconName } from './icons';
import { Button } from './actions';

/* ---------- Tabs ---------- */
export interface TabItem { id: string; label: ReactNode; count?: number | string; panel?: ReactNode; disabled?: boolean }
export interface TabsProps { items: TabItem[]; value: string; onChange: (id: string) => void; variant?: 'underline' | 'pill'; size?: 'sm' | 'md'; 'aria-label': string }

/** Cambia entre vistas del mismo contexto. Flechas, Inicio y Fin para moverse. */
export function Tabs({ items, value, onChange, variant = 'underline', size = 'md', ...rest }: TabsProps) {
  const uid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const enabled = items.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0);
  const onKey = (e: KeyboardEvent, i: number) => {
    const at = enabled.indexOf(i);
    let to = -1;
    if (e.key === 'ArrowRight') to = enabled[(at + 1) % enabled.length];
    else if (e.key === 'ArrowLeft') to = enabled[(at - 1 + enabled.length) % enabled.length];
    else if (e.key === 'Home') to = enabled[0];
    else if (e.key === 'End') to = enabled[enabled.length - 1];
    if (to < 0) return;
    e.preventDefault(); onChange(items[to].id); refs.current[to]?.focus();
  };
  const current = items.find((t) => t.id === value);
  return (
    <>
      <div role="tablist" aria-label={rest['aria-label']} className={cx('martia-tabs', variant === 'underline' ? 'martia-tabs--underline' : 'martia-tabs--pill', size === 'sm' && 'martia-tabs--sm')}>
        {items.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`${uid}-t-${t.id}`} aria-controls={t.panel != null ? `${uid}-p-${t.id}` : undefined}
            aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1} disabled={t.disabled} className="martia-tab" onClick={() => onChange(t.id)} onKeyDown={(e) => onKey(e, i)}>
            {t.label}{t.count != null && <span className="martia-tab__count">{t.count}</span>}
          </button>
        ))}
      </div>
      {current?.panel != null && <div role="tabpanel" id={`${uid}-p-${current.id}`} aria-labelledby={`${uid}-t-${current.id}`} tabIndex={0}>{current.panel}</div>}
    </>
  );
}

/* ---------- Menu ---------- */
export type MenuEntry =
  | { id: string; label: ReactNode; icon?: IconName; hint?: string; danger?: boolean; disabled?: boolean }
  | { separator: true }
  | { group: string };
export interface MenuProps {
  /** Texto del botón por defecto. Si pasas `trigger`, se ignora. */
  label?: string;
  trigger?: (p: { ref: (el: HTMLButtonElement | null) => void; onClick: () => void; 'aria-haspopup': 'menu'; 'aria-expanded': boolean }) => ReactElement;
  items: MenuEntry[];
  onSelect: (id: string) => void;
  align?: 'left' | 'right';
}
const isAction = (e: MenuEntry): e is Extract<MenuEntry, { id: string }> => 'id' in e;

/** Menú de acciones. Flechas, Inicio/Fin, Escape y cierre al hacer clic fuera. */
export function Menu({ label = 'Acciones', trigger, items, onSelect, align = 'left' }: MenuProps) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trig = useRef<HTMLButtonElement | null>(null);
  const nodes = useRef<HTMLButtonElement[]>([]);
  nodes.current = [];
  useEffect(() => {
    if (!open) return;
    nodes.current.find((n) => !n.disabled)?.focus();
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  const close = (focus = true) => { setOpen(false); if (focus) trig.current?.focus(); };
  const key = (e: KeyboardEvent) => {
    const list = nodes.current.filter((n) => !n.disabled);
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    const go = (n: number) => { e.preventDefault(); list[(n + list.length) % list.length]?.focus(); };
    if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(list.length - 1);
    else if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') close(false);
  };
  const tp = { ref: (el: HTMLButtonElement | null) => { trig.current = el; }, onClick: () => setOpen((o) => !o), 'aria-haspopup': 'menu' as const, 'aria-expanded': open };
  return (
    <div className="martia-menu-wrap" ref={wrap}>
      {trigger ? trigger(tp) : <Button variant="outline" trailingIcon={<Icon name="chevD" size={16} />} {...tp}>{label}</Button>}
      {open && (
        <div className={cx('martia-menu', align === 'right' && 'martia-menu--right')} role="menu" onKeyDown={key}>
          {items.map((e, i) => 'separator' in e ? <div key={i} className="martia-menu__sep" role="separator" />
            : 'group' in e ? <div key={i} className="martia-menu__group" role="presentation">{e.group}</div>
            : isAction(e) && (
              <button key={e.id} ref={(el) => { if (el) nodes.current.push(el); }} type="button" role="menuitem" disabled={e.disabled} className={cx('martia-menu__item', e.danger && 'martia-menu__item--danger')}
                onClick={() => { onSelect(e.id); close(); }}>
                {e.icon && <span className="martia-menu__icon"><Icon name={e.icon} size={17} /></span>}
                <span className="martia-menu__label">{e.label}</span>
                {e.hint && <span className="martia-menu__hint">{e.hint}</span>}
              </button>))}
        </div>
      )}
    </div>
  );
}

/* ---------- Accordion ---------- */
export interface AccordionItem { id: string; title: ReactNode; content: ReactNode }
export function Accordion({ items, variant = 'lines', multiple, defaultOpen = [] }: { items: AccordionItem[]; variant?: 'lines' | 'cards'; multiple?: boolean; defaultOpen?: string[] }) {
  const uid = useId();
  const [open, setOpen] = useState<string[]>(defaultOpen);
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : multiple ? [...o, id] : [id]));
  return (
    <div className={cx('martia-acc', variant === 'cards' && 'martia-acc--cards')}>
      {items.map((it) => {
        const on = open.includes(it.id);
        return (
          <div className="martia-acc__item" key={it.id}>
            <h3 style={{ margin: 0 }}>
              <button type="button" className="martia-acc__head" id={`${uid}-h-${it.id}`} aria-expanded={on} aria-controls={`${uid}-p-${it.id}`} onClick={() => toggle(it.id)}>
                <span>{it.title}</span><Icon name="chevD" className="martia-acc__chev" size={18} />
              </button>
            </h3>
            {on && <div className="martia-acc__panel" role="region" id={`${uid}-p-${it.id}`} aria-labelledby={`${uid}-h-${it.id}`}>{it.content}</div>}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Stepper ---------- */
/** Progreso por pasos. `current` es el índice (0…) del paso en curso; los anteriores están hechos. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="martia-steps" aria-label="Progreso">
      {steps.flatMap((label, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        const step = (
          <li key={label} className={cx('martia-step', state !== 'todo' && `martia-step--${state}`)} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="martia-step__dot">{state === 'done' ? <Icon name="check" size={16} strokeWidth={2.2} /> : i + 1}</span>
            <span className="martia-step__label">{label}<span className="martia-sr-only">{state === 'done' ? ' (completado)' : ''}</span></span>
          </li>
        );
        return i < steps.length - 1 ? [step, <li key={`${label}-l`} aria-hidden="true" className={cx('martia-step__line', i < current && 'martia-step__line--done')} />] : [step];
      })}
    </ol>
  );
}

/* ---------- Pagination · Breadcrumb ---------- */
export interface PaginationProps { page: number; pageCount: number; onChange: (page: number) => void; compact?: boolean }
export function Pagination({ page, pageCount, onChange, compact }: PaginationProps) {
  const go = (n: number) => onChange(Math.max(1, Math.min(pageCount, n)));
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pageCount; i++) { if (i === 1 || i === pageCount || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…'); }
  return (
    <nav className="martia-pages" aria-label="Paginación">
      <button type="button" className="martia-page" disabled={page <= 1} aria-label="Página anterior" onClick={() => go(page - 1)}><Icon name="arrowL" /></button>
      {compact ? <span className="martia-pages__status">Página {page} de {pageCount}</span>
        : nums.map((n, i) => n === '…' ? <span key={`g${i}`} className="martia-pages__gap" aria-hidden="true">…</span>
          : <button key={n} type="button" className="martia-page" aria-current={n === page ? 'page' : undefined} aria-label={`Página ${n}`} onClick={() => go(n)}>{n}</button>)}
      <button type="button" className="martia-page" disabled={page >= pageCount} aria-label="Página siguiente" onClick={() => go(page + 1)}><Icon name="chevR" /></button>
    </nav>
  );
}

export interface Crumb { label: string; href?: string; onClick?: () => void }
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Ruta de navegación">
      <ol className="martia-crumbs">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i}>
              {last ? <span className="martia-crumb__current" aria-current="page">{c.label}</span>
                : c.href ? <a className="martia-crumb__link" href={c.href} onClick={c.onClick}>{c.label}</a>
                : <button type="button" className="martia-crumb__link" onClick={c.onClick}>{c.label}</button>}
              {!last && <Icon name="chevR" size={14} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ---------- Sidebar ---------- */
export interface SidebarProps {
  /** Nombre de la herramienta; la inicial se usa de logo si no pasas `logo`. */
  brand: string;
  logo?: ReactNode;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  compact?: boolean;
  /** Variante suave: texto atenuado y acento tenue en el elemento activo. */
  soft?: boolean;
  /** Variante «rail»: columna a ras del borde, sin tarjeta flotante (marco de aplicación). */
  rail?: boolean;
  /** Pie (usuario, entorno…). */
  footer?: ReactNode;
  children: ReactNode;
  'aria-label'?: string;
}
export function Sidebar({ brand, logo, collapsed, onCollapsedChange, compact, soft, rail, footer, children, ...rest }: SidebarProps) {
  return (
    <nav aria-label={rest['aria-label'] ?? 'Navegación principal'} className={cx('martia-sidebar', collapsed && 'martia-sidebar--collapsed', compact && 'martia-sidebar--compact', soft && 'martia-sidebar--soft', rail && 'martia-sidebar--rail')}>
      <div className="martia-sidebar__head">
        <span className="martia-sidebar__brand"><span className="martia-sidebar__logo" aria-hidden="true">{logo ?? brand.slice(0, 1)}</span><span className="martia-sidebar__brand-name">{brand}</span></span>
        {onCollapsedChange && <button type="button" className="martia-icon-btn" aria-label={collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral'} aria-expanded={!collapsed} onClick={() => onCollapsedChange(!collapsed)}><Icon name="sidebar" /></button>}
      </div>
      {children}
      <div className="martia-sidebar__spacer" />
      {footer && <div className="martia-sidebar__foot">{footer}</div>}
    </nav>
  );
}
export interface SidebarItemProps { label: string; icon?: IconName | ReactNode; count?: number | string; current?: boolean; href?: string; onClick?: () => void; /** Si es booleano, el elemento abre/cierra un submenú. */ expanded?: boolean; sub?: boolean; /** Renderiza el elemento con otro componente (p. ej. `NavLink` de un router); `linkProps` se le pasa tal cual. */ as?: ElementType; linkProps?: Record<string, unknown> }
export function SidebarItem({ label, icon, count, current, href, onClick, expanded, sub, as: As, linkProps }: SidebarItemProps) {
  const cls = cx('martia-nav__item', sub && 'martia-nav__sub');
  const body = (
    <>
      {icon != null && !sub && <span className="martia-nav__icon">{typeof icon === 'string' ? <Icon name={icon as IconName} size={19} /> : icon}</span>}
      <span className="martia-nav__label">{label}</span>
      {count != null && <span className="martia-nav__count">{count}</span>}
      {expanded != null && <Icon name="chevD" size={16} className="martia-nav__chev" />}
    </>
  );
  if (As) return <As {...linkProps} className={cls} aria-current={current ? 'page' : undefined} aria-label={label} title={label} onClick={onClick}>{body}</As>;
  return href ? <a className={cls} href={href} aria-current={current ? 'page' : undefined} aria-label={label} title={label} onClick={onClick}>{body}</a>
    : <button type="button" className={cls} aria-current={current ? 'page' : undefined} aria-expanded={expanded} aria-label={label} title={label} onClick={onClick}>{body}</button>;
}
export const SidebarGroup = ({ label }: { label: string }) => <div className="martia-nav__group" role="presentation">{label}</div>;
