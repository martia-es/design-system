import { createContext, cloneElement, useCallback, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx } from './utils';
import { Icon, type IconName } from './icons';
import { Button, IconButton } from './actions';
import { useThemeScope } from './theme';

/* ---------- Banner ---------- */
export type Severity = 'info' | 'ok' | 'warn' | 'err';
const SEV_ICON: Record<Severity, IconName> = { info: 'info', ok: 'ok', warn: 'warn', err: 'err' };
const SEV_CLASS: Record<Severity, string | false> = { info: false, ok: 'ok', warn: 'warn', err: 'err' };

export interface BannerProps {
  tone?: Severity;
  /** `subtle`: blanco con borde, color solo en el icono. `tinted`: fondo suave. */
  appearance?: 'subtle' | 'tinted';
  /** Opcional: sin título, el texto va directamente en el cuerpo. */
  title?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}
export function Banner({ tone = 'info', appearance = 'subtle', title, children, actions, onDismiss, className }: BannerProps) {
  return (
    <div role={tone === 'err' ? 'alert' : 'status'} className={cx('martia-banner', SEV_CLASS[tone] && `martia-banner--${SEV_CLASS[tone]}`, appearance === 'tinted' && 'martia-banner--tinted', className)}>
      <span className="martia-banner__icon"><Icon name={SEV_ICON[tone]} size={20} /></span>
      <div className="martia-banner__main">
        {title != null && <span className="martia-banner__title">{title}</span>}
        {children && <span className="martia-banner__body">{children}</span>}
        {actions && <div className="martia-banner__actions">{actions}</div>}
      </div>
      {onDismiss && <IconButton aria-label="Cerrar aviso" icon="x" size="sm" onClick={onDismiss} />}
    </div>
  );
}
export const BannerAction = ({ muted, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { muted?: boolean }) => <button type="button" className={cx('martia-link-btn', muted && 'martia-link-btn--muted')} {...p} />;

/* ---------- Skeleton · Progress ---------- */
export interface SkeletonProps { width?: string | number; height?: string | number; variant?: 'text' | 'block' | 'circle'; className?: string; style?: CSSProperties }
/** Marcador con la forma del contenido que llegará. Decorativo: anuncia la carga el contenedor con `aria-busy`. */
export function Skeleton({ width = '100%', height, variant = 'text', className, style }: SkeletonProps) {
  return <span aria-hidden="true" className={cx('martia-skeleton', variant === 'block' && 'martia-skeleton--block', variant === 'circle' && 'martia-skeleton--circle', className)} style={{ width, height, ...style }} />;
}

export interface ProgressProps { label: string; value?: number; indeterminate?: boolean; className?: string }
export function Progress({ label, value = 0, indeterminate, className }: ProgressProps) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cx('martia-progress', indeterminate && 'martia-progress--indet', className)}>
      <div className="martia-progress__head"><span>{label}</span>{!indeterminate && <span>{v} %</span>}</div>
      <div className="martia-progress__track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={indeterminate ? undefined : v}>
        <div className="martia-progress__bar" style={indeterminate ? undefined : { width: `${v}%` }} />
      </div>
    </div>
  );
}

/* ---------- EmptyState ---------- */
export interface EmptyStateProps { icon?: IconName; title: string; children?: ReactNode; actions?: ReactNode; compact?: boolean }
export function EmptyState({ icon = 'inbox', title, children, actions, compact }: EmptyStateProps) {
  return (
    <div className={cx('martia-empty', compact && 'martia-empty--compact')}>
      <span className="martia-empty__icon"><Icon name={icon} size={compact ? 22 : 26} /></span>
      <h3 className="martia-empty__title">{title}</h3>
      {children && <p className="martia-empty__body">{children}</p>}
      {actions && <div className="martia-empty__actions">{actions}</div>}
    </div>
  );
}

/* ---------- Tooltip ---------- */
export interface TooltipProps { content: ReactNode; placement?: 'top' | 'bottom' | 'left' | 'right'; children: ReactElement<Record<string, unknown>>; open?: boolean }
/** Ayuda breve al pasar el ratón o enfocar. El hijo debe ser un elemento enfocable. */
export function Tooltip({ content, placement = 'top', children, open }: TooltipProps) {
  const id = useId();
  return (
    <span className={cx('martia-tip', `martia-tip--${placement}`)}>
      {cloneElement(children, { 'aria-describedby': id })}
      <span id={id} role="tooltip" className={cx('martia-tip__bubble', open && 'martia-tip__bubble--open')}>{content}</span>
    </span>
  );
}

/* ---------- Modal ---------- */
export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Cuerpo del diálogo. */
  children?: ReactNode;
  /** Botones del pie. Si falta, se muestra «Cerrar». */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** `danger` usa icono de aviso y rol alertdialog; `plain` no lleva icono. */
  variant?: 'default' | 'danger' | 'plain';
  /** Si es false, no se cierra con Escape ni al hacer clic fuera. */
  dismissible?: boolean;
}
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Diálogo modal: atrapa el foco, cierra con Escape, devuelve el foco al disparador y bloquea el scroll. */
export function Modal({ open, onClose, title, children, footer, size = 'md', variant = 'default', dismissible = true }: ModalProps) {
  const scope = useThemeScope();
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const node = ref.current;
    (node?.querySelector<HTMLElement>('[data-autofocus]') ?? node?.querySelector<HTMLElement>(FOCUSABLE) ?? node)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissible) { e.stopPropagation(); onClose(); }
      if (e.key !== 'Tab' || !node) return;
      const f = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [open, dismissible, onClose]);
  if (!open) return null;
  const icon: IconName | null = variant === 'danger' ? 'warn' : variant === 'default' ? 'ok' : null;
  return createPortal(
    <div className={scope.className} style={scope.style}>
      <div className="martia-modal-backdrop" onMouseDown={(e) => { if (dismissible && e.target === e.currentTarget) onClose(); }}>
        <div ref={ref} role={variant === 'danger' ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
          className={cx('martia-modal', size !== 'md' && `martia-modal--${size}`, variant === 'danger' && 'martia-modal--danger', variant === 'plain' && 'martia-modal--plain')}>
          <div className="martia-modal__head">
            {icon && <span className="martia-modal__icon"><Icon name={icon} size={20} /></span>}
            <h2 id={titleId} className="martia-modal__title">{title}</h2>
            {dismissible && <IconButton aria-label="Cerrar diálogo" icon="x" size="sm" onClick={onClose} />}
          </div>
          <div className="martia-modal__body">{children}</div>
          <div className="martia-modal__foot">{footer ?? <Button variant="outline" onClick={onClose}>Cerrar</Button>}</div>
        </div>
      </div>
    </div>, document.body);
}

/* ---------- Toast ---------- */
export interface ToastOptions { tone?: Severity; title: string; body?: string; action?: { label: string; onClick: () => void }; /** ms; 0 = no se cierra solo. */ duration?: number }
interface ToastItem extends ToastOptions { id: number }
const ToastCtx = createContext<{ push: (t: ToastOptions) => number; dismiss: (id: number) => void } | null>(null);

export function Toast({ tone = 'info', title, body, action, onClose }: ToastOptions & { onClose?: () => void }) {
  return (
    <div className={cx('martia-toast', SEV_CLASS[tone] && `martia-toast--${SEV_CLASS[tone]}`)} role={tone === 'err' ? 'alert' : 'status'}>
      <span className="martia-toast__icon"><Icon name={SEV_ICON[tone]} size={18} /></span>
      <div className="martia-toast__main">
        <span className="martia-toast__title">{title}</span>
        {body && <span className="martia-toast__body">{body}</span>}
        {action && <button type="button" className="martia-link-btn" style={{ alignSelf: 'flex-start', marginTop: 6 }} onClick={action.onClick}>{action.label}</button>}
      </div>
      {onClose && <IconButton aria-label="Cerrar notificación" icon="x" size="sm" onClick={onClose} />}
    </div>
  );
}

/** Coloca notificaciones temporales abajo a la derecha. Usa `useToast().push({...})`. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const scope = useThemeScope();
  const [items, setItems] = useState<ToastItem[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback((t: ToastOptions) => {
    const id = next.current++;
    setItems((l) => [...l, { ...t, id }]);
    const d = t.duration ?? 6000;
    if (d > 0) setTimeout(() => dismiss(id), d);
    return id;
  }, [dismiss]);
  return (
    <ToastCtx.Provider value={{ push, dismiss }}>
      {children}
      {typeof document !== 'undefined' && createPortal(
        <div className={scope.className} style={scope.style}><div className="martia-toast-region" aria-live="polite">{items.map((t) => <Toast key={t.id} {...t} onClose={() => dismiss(t.id)} />)}</div></div>, document.body)}
    </ToastCtx.Provider>
  );
}
export function useToast() {
  const c = useContext(ToastCtx);
  if (!c) throw new Error('useToast debe usarse dentro de <ToastProvider>.');
  return c;
}
