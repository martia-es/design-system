import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from './utils';
import { Icon, type IconName } from './icons';

export type ButtonVariant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger';
export type Size3 = 'sm' | 'md' | 'lg';

export interface ButtonClassOptions { variant?: ButtonVariant; size?: Size3; shape?: 'rounded' | 'pill'; className?: string }
/**
 * Clases de un botón para elementos que no son `<button>` (p. ej. `<Link>` del router o `<a>`).
 * `<Link className={buttonClass({ variant: 'outline', size: 'sm' })} to="/x">`
 */
export const buttonClass = ({ variant = 'primary', size = 'md', shape = 'rounded', className }: ButtonClassOptions = {}): string =>
  cx('martia-btn', variant !== 'primary' && `martia-btn--${variant}`, size !== 'md' && `martia-btn--${size}`, shape === 'pill' && 'martia-btn--pill', className)

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: Size3;
  shape?: 'rounded' | 'pill';
  /** Bloquea el botón y anuncia `aria-busy` mientras se procesa. */
  loading?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

/** Acción. Una sola primaria por vista. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', shape = 'rounded', loading, leadingIcon, trailingIcon, disabled, className, children, type = 'button', ...rest }, ref) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
      className={buttonClass({ variant, size, shape, className })} {...rest}>
      {loading ? <span className="martia-btn__spinner" aria-hidden="true" /> : leadingIcon}
      {children}
      {trailingIcon}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** Obligatorio: el botón no tiene texto visible. */
  'aria-label': string;
  icon: IconName | ReactNode;
  size?: 'sm' | 'md';
}
/** Botón solo con icono (cerrar, menú de fila…). Sin fondo hasta pasar el ratón. */
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ icon, size = 'md', className, type = 'button', ...rest }, ref) {
  return <button ref={ref} type={type} className={cx('martia-icon-btn', size === 'sm' && 'martia-icon-btn--sm', className)} {...rest}>{typeof icon === 'string' ? <Icon name={icon as IconName} /> : icon}</button>;
});

export interface SpinnerProps {
  /** `trazas` es el logo animado de MemTrace; `ring` y `dots` son neutros. */
  variant?: 'trazas' | 'ring' | 'dots';
  size?: Size3;
  tone?: 'accent' | 'ink' | 'muted' | 'current' | 'brand';
  /** Texto visible junto al spinner. Si no lo hay, se anuncia «Cargando». */
  label?: string;
  className?: string;
}
export function Spinner({ variant = 'trazas', size = 'md', tone = 'accent', label, className }: SpinnerProps) {
  return (
    <span role="status" aria-label={label ? undefined : 'Cargando'} className={cx('martia-spinner', size !== 'md' && `martia-spinner--${size}`, tone !== 'accent' && `martia-spinner--${tone}`, className)}>
      {variant === 'ring' && <span className="martia-spinner__ring" />}
      {variant === 'dots' && <span className="martia-spinner__dots"><i /><i /><i /></span>}
      {variant === 'trazas' && (
        <svg className="martia-spinner__trazas" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
          <rect className="zb1" x="5" y="7" width="15" height="5" rx="2.5" />
          <rect className="zb2t" x="10" y="14" width="18" height="5" rx="2.5" />
          <rect className="zb2k" x="10" y="14" width="18" height="5" rx="2.5" />
          <rect className="zb3" x="7" y="21" width="12" height="5" rx="2.5" fillOpacity="0.5" />
        </svg>
      )}
      {label && <span className="martia-spinner__label">{label}</span>}
    </span>
  );
}
