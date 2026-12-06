import { forwardRef, useId, cloneElement, isValidElement, type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, type KeyboardEvent, useRef } from 'react';
import { cx } from './utils';
import { Icon } from './icons';
import { Button, type Size3 } from './actions';

/* ---------- Field ---------- */
export interface FieldProps {
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
  success?: ReactNode;
  /** Un único control (Input, Select, Textarea). Recibe id y aria-* automáticamente. */
  children: ReactElement<Record<string, unknown>>;
  className?: string;
}
/** Etiqueta visible + ayuda + error. Conecta todo con id/aria sin que tengas que hacerlo. */
export function Field({ label, help, error, success, children, className }: FieldProps) {
  const uid = useId();
  const id = (children.props.id as string | undefined) ?? `${uid}-control`;
  const msgId = `${uid}-msg`;
  const message = error ?? success ?? help;
  const control = isValidElement(children)
    ? cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': message ? msgId : undefined })
    : children;
  return (
    <div className={cx('martia-field', className)}>
      <label className="martia-field__label" htmlFor={id}>{label}</label>
      {control}
      {message != null && message !== false && <span id={msgId} className={cx(error ? 'martia-field__error' : success ? 'martia-field__ok' : 'martia-field__help')} role={error ? 'alert' : undefined}>{message}</span>}
    </div>
  );
}

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> { size?: Size3; icon?: 'search' }
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ size = 'md', icon, className, ...rest }, ref) {
  const input = <input ref={ref} className={cx('martia-input', size !== 'md' && `martia-input--${size}`, className)} {...rest} />;
  return icon ? <span className="martia-input-wrap"><Icon name={icon} />{input}</span> : input;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cx('martia-textarea', className)} {...rest} />;
});

export interface SelectOption { value: string; label: string; disabled?: boolean }
export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> { size?: Size3; options?: SelectOption[]; placeholder?: string }
/** Select nativo con el aspecto de la librería (teclado y móvil funcionan solos). */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ size = 'md', options, placeholder, className, children, ...rest }, ref) {
  return (
    <select ref={ref} className={cx('martia-select', size !== 'md' && `martia-select--${size}`, className)} {...rest}>
      {placeholder != null && <option value="">{placeholder}</option>}
      {options ? options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>) : children}
    </select>
  );
});

/* ---------- Checkbox · Radio · Switch ---------- */
interface OptionProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'children'> { label: ReactNode; description?: ReactNode; indeterminate?: boolean }
function OptionBase({ kind, label, description, indeterminate, className, disabled, ...rest }: OptionProps & { kind: 'checkbox' | 'radio' }) {
  return (
    <label className={cx('martia-option', disabled && 'martia-option--disabled', className)}>
      <input type={kind} className={cx('martia-check', kind === 'radio' && 'martia-check--radio')} disabled={disabled}
        ref={(el) => { if (el) el.indeterminate = !!indeterminate; }} {...rest} />
      <span className="martia-option__text"><span className="martia-option__title">{label}</span>{description && <span className="martia-option__desc">{description}</span>}</span>
    </label>
  );
}
export const Checkbox = (p: OptionProps) => <OptionBase kind="checkbox" {...p} />;
export const Radio = (p: OptionProps) => <OptionBase kind="radio" {...p} />;

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'children'> { label: ReactNode; description?: ReactNode }
/** Interruptor para activar algo al instante. Usa `role="switch"` sobre un input nativo. */
export function Switch({ label, description, className, ...rest }: SwitchProps) {
  return (
    <label className={cx('martia-switch-row', className)}>
      <span className="martia-option__text"><span className="martia-option__title">{label}</span>{description && <span className="martia-option__desc">{description}</span>}</span>
      <input type="checkbox" role="switch" className="martia-switch" {...rest} />
    </label>
  );
}

/* ---------- Segmented ---------- */
export interface SegmentedProps<T extends string> {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  'aria-label': string;
}
/** Elige una opción entre pocas y excluyentes. Flechas para moverse. */
export function Segmented<T extends string>({ options, value, onChange, size = 'md', fullWidth, ...rest }: SegmentedProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    onChange(options[n].value); refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={rest['aria-label']} className={cx('martia-seg', size === 'sm' && 'martia-seg--sm', fullWidth && 'martia-seg--full')}>
      {options.map((o, i) => (
        <button key={o.value} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1}
          className="martia-seg__item" onClick={() => onChange(o.value)} onKeyDown={(e) => move(e, i)}>{o.label}</button>
      ))}
    </div>
  );
}

/* ---------- Dropzone ---------- */
export interface DropzoneProps {
  state?: 'idle' | 'over' | 'uploading' | 'error';
  title?: string;
  hint?: string;
  accept?: string;
  fileName?: string;
  progress?: number;
  onFiles?: (files: File[]) => void;
  onStateChange?: (s: 'idle' | 'over') => void;
}
/** Zona para soltar archivos. Siempre incluye un botón: arrastrar nunca es la única vía. */
export function Dropzone({ state = 'idle', title, hint, accept, fileName, progress = 0, onFiles, onStateChange }: DropzoneProps) {
  const input = useRef<HTMLInputElement>(null);
  const t = { idle: 'Arrastra tu archivo aquí', over: 'Suelta para subirlo', uploading: 'Subiendo…', error: 'No se pudo leer el archivo' }[state];
  return (
    <div className={cx('martia-drop', state === 'over' && 'martia-drop--over', state === 'error' && 'martia-drop--error')}
      onDragOver={(e) => { e.preventDefault(); onStateChange?.('over'); }} onDragLeave={() => onStateChange?.('idle')}
      onDrop={(e) => { e.preventDefault(); onStateChange?.('idle'); onFiles?.(Array.from(e.dataTransfer.files)); }}>
      <span className="martia-drop__icon"><Icon name={state === 'error' ? 'err' : 'plus'} size={22} /></span>
      <span className="martia-drop__title">{title ?? t}</span>
      {hint && <span className="martia-drop__hint" role={state === 'error' ? 'alert' : undefined}>{hint}</span>}
      {state !== 'uploading' && (
        <span className="martia-drop__action">
          <input ref={input} type="file" accept={accept} hidden onChange={(e) => onFiles?.(Array.from(e.target.files ?? []))} />
          <Button variant="outline" onClick={() => input.current?.click()}>Elegir archivo</Button>
        </span>
      )}
      {state === 'uploading' && (
        <div className="martia-drop__file"><b>{fileName}</b><div style={{ flex: 1 }}><div className="martia-progress__track"><div className="martia-progress__bar" style={{ width: `${progress}%` }} /></div></div><span className="martia-num">{progress} %</span></div>
      )}
    </div>
  );
}
