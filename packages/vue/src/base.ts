import { computed, defineComponent, h, ref, useId, watch, onBeforeUnmount, Teleport, provide, inject, nextTick, type PropType, type VNode, type InjectionKey, type CSSProperties } from 'vue';
import { PATHS } from './icon-paths';
import { createTheme, type Theme, type Mode, type PresetName } from '@martia_es/css';

export { createTheme };
export const cx = (...v: (string | false | null | undefined)[]) => v.filter(Boolean).join(' ');

/* ---------- Tema ---------- */
export const ScopeKey: InjectionKey<{ class: string; style?: CSSProperties }> = Symbol('martia-scope');
export const ThemeProvider = defineComponent({
  name: 'MartiaThemeProvider',
  props: { theme: { type: [String, Object] as PropType<PresetName | Theme>, required: true }, mode: { type: String as PropType<Mode>, default: 'light' }, as: { type: String, default: 'div' }, density: { type: String as PropType<'comfortable' | 'compact'>, default: 'comfortable' } },
  setup(p, { slots }) {
    const scope = computed(() => {
      const dark = p.mode === 'dark';
      return typeof p.theme === 'string' ? { class: cx('martia-root', `martia-theme-${p.theme}`, dark && 'martia-dark', p.density === 'compact' && 'martia-compact') } : { class: cx('martia-root', dark && 'martia-dark', p.density === 'compact' && 'martia-compact'), style: (dark ? p.theme.dark : p.theme.light) as CSSProperties };
    });
    provide(ScopeKey, { get class() { return scope.value.class; }, get style() { return scope.value.style; } } as never);
    return () => h(p.as, { class: scope.value.class, style: scope.value.style }, slots.default?.());
  },
});

/* ---------- Iconos (mismos trazos que @martia_es/react) ---------- */
export const Icon = defineComponent({
  name: 'MartiaIcon',
  props: { name: { type: String, required: true }, size: { type: Number, default: 18 }, strokeWidth: { type: Number, default: 1.7 } },
  setup: (p, { attrs }) => () => h('svg', { width: p.size, height: p.size, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', 'stroke-width': p.strokeWidth, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': attrs['aria-label'] ? undefined : 'true', focusable: 'false', ...attrs }, [h('path', { d: PATHS[p.name] ?? '' })]),
});

/* ---------- Acciones ---------- */
export type ButtonVariant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger';
/** Clases de un botón para `<RouterLink>` o `<a>`: `<RouterLink :class="buttonClass({ variant: 'outline' })" to="/x">`. */
export const buttonClass = ({ variant = 'primary', size = 'md', shape = 'rounded', className }: { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg'; shape?: 'rounded' | 'pill'; className?: string } = {}): string =>
  cx('martia-btn', variant !== 'primary' && `martia-btn--${variant}`, size !== 'md' && `martia-btn--${size}`, shape === 'pill' && 'martia-btn--pill', className);

export const Button = defineComponent({
  name: 'MartiaButton',
  props: { variant: { type: String as PropType<'primary' | 'soft' | 'outline' | 'ghost' | 'danger'>, default: 'primary' }, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
    shape: { type: String as PropType<'rounded' | 'pill'>, default: 'rounded' }, loading: Boolean, disabled: Boolean, type: { type: String, default: 'button' } },
  setup(p, { slots }) {
    return () => h('button', { type: p.type, disabled: p.disabled || p.loading, 'aria-busy': p.loading || undefined,
      class: buttonClass({ variant: p.variant, size: p.size, shape: p.shape }) },
      [p.loading ? h('span', { class: 'martia-btn__spinner', 'aria-hidden': 'true' }) : slots.leading?.(), slots.default?.(), slots.trailing?.()]);
  },
});

export const IconButton = defineComponent({
  name: 'MartiaIconButton',
  props: { label: { type: String, required: true }, icon: { type: String, required: true }, size: { type: String as PropType<'sm' | 'md'>, default: 'md' } },
  setup: (p) => () => h('button', { type: 'button', 'aria-label': p.label, class: cx('martia-icon-btn', p.size === 'sm' && 'martia-icon-btn--sm') }, [h(Icon, { name: p.icon })]),
});

export const Spinner = defineComponent({
  name: 'MartiaSpinner',
  props: { variant: { type: String as PropType<'trazas' | 'ring' | 'dots'>, default: 'trazas' }, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' }, tone: { type: String as PropType<'accent' | 'ink' | 'muted' | 'current' | 'brand'>, default: 'accent' }, label: String },
  setup: (p) => () => h('span', { role: 'status', 'aria-label': p.label ? undefined : 'Cargando', class: cx('martia-spinner', p.size !== 'md' && `martia-spinner--${p.size}`, p.tone !== 'accent' && `martia-spinner--${p.tone}`) }, [
    p.variant === 'ring' && h('span', { class: 'martia-spinner__ring' }),
    p.variant === 'dots' && h('span', { class: 'martia-spinner__dots' }, [h('i'), h('i'), h('i')]),
    p.variant === 'trazas' && h('svg', { class: 'martia-spinner__trazas', viewBox: '0 0 32 32', 'aria-hidden': 'true', focusable: 'false' }, [
      h('rect', { class: 'zb1', x: 5, y: 7, width: 15, height: 5, rx: 2.5 }), h('rect', { class: 'zb2t', x: 10, y: 14, width: 18, height: 5, rx: 2.5 }),
      h('rect', { class: 'zb2k', x: 10, y: 14, width: 18, height: 5, rx: 2.5 }), h('rect', { class: 'zb3', x: 7, y: 21, width: 12, height: 5, rx: 2.5, 'fill-opacity': 0.5 })]),
    p.label && h('span', { class: 'martia-spinner__label' }, p.label)]),
});

/* ---------- Datos ---------- */
export type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'err' | 'highlight';
export const Badge = defineComponent({
  name: 'MartiaBadge',
  props: { tone: { type: String as PropType<Tone>, default: 'neutral' }, appearance: { type: String as PropType<'soft' | 'outline' | 'solid'>, default: 'soft' }, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' }, dot: Boolean },
  setup: (p, { slots }) => () => h('span', { class: cx('martia-badge', `martia-badge--${p.tone}`, p.appearance !== 'soft' && `martia-badge--${p.appearance}`, p.size !== 'md' && `martia-badge--${p.size}`) },
    [p.dot && h('span', { class: 'martia-badge__dot', 'aria-hidden': 'true' }), slots.default?.()]),
});
const METHOD_TONE: Record<string, Tone> = { GET: 'ok', POST: 'accent', PUT: 'warn', PATCH: 'neutral', DELETE: 'err' };
export const MethodBadge = defineComponent({
  name: 'MartiaMethodBadge',
  props: { method: { type: String, required: true } },
  setup: (p) => () => h(Badge, { tone: METHOD_TONE[p.method.toUpperCase()] ?? 'neutral', dot: true }, () => p.method),
});

export const Card = defineComponent({ name: 'MartiaCard', props: { flush: Boolean }, setup: (p, { slots }) => () => h('div', { class: cx('martia-card', p.flush && 'martia-card--flush') }, slots.default?.()) });
export const StatCard = defineComponent({
  name: 'MartiaStatCard',
  props: { label: { type: String, required: true }, value: { type: [String, Number], required: true }, delta: String, trend: { type: String as PropType<'up' | 'down' | 'flat'>, default: 'flat' } },
  setup: (p) => () => h('div', { class: 'martia-card martia-stat' }, [h('span', { class: 'martia-stat__label' }, p.label), h('span', { class: 'martia-stat__value' }, String(p.value)),
    p.delta && h('span', { class: cx('martia-stat__delta', p.trend !== 'flat' && `martia-stat__delta--${p.trend}`) }, [h(Icon, { name: p.trend === 'up' ? 'arrowUp' : p.trend === 'down' ? 'arrowDown' : 'arrowR', size: 12, strokeWidth: 2.2 }), p.delta])]),
});
export const Avatar = defineComponent({
  name: 'MartiaAvatar',
  props: { name: { type: String, required: true }, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' }, shape: { type: String as PropType<'square' | 'round'>, default: 'square' }, decorative: Boolean },
  setup: (p) => () => h('span', { class: cx('martia-avatar', p.size !== 'md' && `martia-avatar--${p.size}`, p.shape === 'round' && 'martia-avatar--round'), role: p.decorative ? undefined : 'img', 'aria-label': p.decorative ? undefined : p.name, 'aria-hidden': p.decorative || undefined },
    p.name.trim().split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('')),
});

/* ---------- Formularios ---------- */
export const Field = defineComponent({
  name: 'MartiaField',
  props: { label: { type: String, required: true }, help: String, error: String, success: String },
  setup(p, { slots }) {
    const uid = useId();
    return () => {
      const msg = p.error ?? p.success ?? p.help;
      return h('div', { class: 'martia-field' }, [h('label', { class: 'martia-field__label', for: `${uid}-c` }, p.label),
        slots.default?.({ id: `${uid}-c`, 'aria-invalid': p.error ? 'true' : undefined, 'aria-describedby': msg ? `${uid}-m` : undefined }),
        msg && h('span', { id: `${uid}-m`, class: p.error ? 'martia-field__error' : p.success ? 'martia-field__ok' : 'martia-field__help', role: p.error ? 'alert' : undefined }, msg)]);
    };
  },
});
const model = (name: string, tag: string, cls: string) => defineComponent({
  name, inheritAttrs: false,
  props: { modelValue: { type: String, default: '' }, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' }, icon: String, placeholder: String, options: Array as PropType<{ value: string; label: string }[]> },
  emits: ['update:modelValue'],
  setup(p, { attrs, emit, slots }) {
    return () => {
      const el = h(tag, { ...attrs, class: cx(cls, p.size !== 'md' && `${cls}--${p.size}`), value: p.modelValue, placeholder: tag === 'select' ? undefined : p.placeholder, onInput: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).value), onChange: tag === 'select' ? (e: Event) => emit('update:modelValue', (e.target as HTMLSelectElement).value) : undefined },
        tag === 'select' ? [p.placeholder != null && h('option', { value: '' }, p.placeholder), ...(p.options ?? []).map((o) => h('option', { value: o.value }, o.label)), slots.default?.()] : undefined);
      return p.icon ? h('span', { class: 'martia-input-wrap' }, [h(Icon, { name: p.icon }), el]) : el;
    };
  },
});
export const Input = model('DsInput', 'input', 'martia-input');
export const Textarea = model('DsTextarea', 'textarea', 'martia-textarea');
export const Select = model('DsSelect', 'select', 'martia-select');

export const Checkbox = defineComponent({
  name: 'MartiaCheckbox', props: { modelValue: Boolean, label: { type: String, required: true }, description: String, disabled: Boolean }, emits: ['update:modelValue'],
  setup: (p, { emit }) => () => h('label', { class: cx('martia-option', p.disabled && 'martia-option--disabled') }, [h('input', { type: 'checkbox', class: 'martia-check', checked: p.modelValue, disabled: p.disabled, onChange: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).checked) }),
    h('span', { class: 'martia-option__text' }, [h('span', { class: 'martia-option__title' }, p.label), p.description && h('span', { class: 'martia-option__desc' }, p.description)])]),
});
export const Switch = defineComponent({
  name: 'MartiaSwitch', props: { modelValue: Boolean, label: { type: String, required: true }, description: String }, emits: ['update:modelValue'],
  setup: (p, { emit }) => () => h('label', { class: 'martia-switch-row' }, [h('span', { class: 'martia-option__text' }, [h('span', { class: 'martia-option__title' }, p.label), p.description && h('span', { class: 'martia-option__desc' }, p.description)]),
    h('input', { type: 'checkbox', role: 'switch', class: 'martia-switch', checked: p.modelValue, onChange: (e: Event) => emit('update:modelValue', (e.target as HTMLInputElement).checked) })]),
});
export const Segmented = defineComponent({
  name: 'MartiaSegmented',
  props: { modelValue: { type: String, required: true }, options: { type: Array as PropType<{ value: string; label: string }[]>, required: true }, label: { type: String, required: true }, size: { type: String as PropType<'sm' | 'md'>, default: 'md' } },
  emits: ['update:modelValue'],
  setup(p, { emit }) {
    const btns = ref<HTMLElement[]>([]);
    const key = (e: KeyboardEvent, i: number) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault();
      const n = (i + d + p.options.length) % p.options.length; emit('update:modelValue', p.options[n].value); nextTick(() => btns.value[n]?.focus());
    };
    return () => h('div', { role: 'radiogroup', 'aria-label': p.label, class: cx('martia-seg', p.size === 'sm' && 'martia-seg--sm') }, p.options.map((o, i) =>
      h('button', { key: o.value, ref: (el: unknown) => { btns.value[i] = el as HTMLElement; }, type: 'button', role: 'radio', 'aria-checked': o.value === p.modelValue, tabindex: o.value === p.modelValue ? 0 : -1, class: 'martia-seg__item', onClick: () => emit('update:modelValue', o.value), onKeydown: (e: KeyboardEvent) => key(e, i) }, o.label)));
  },
});

/* ---------- Feedback ---------- */
export type Severity = 'info' | 'ok' | 'warn' | 'err';
export const Banner = defineComponent({
  name: 'MartiaBanner',
  props: { tone: { type: String as PropType<Severity>, default: 'info' }, appearance: { type: String as PropType<'subtle' | 'tinted'>, default: 'subtle' }, title: String, dismissible: Boolean },
  emits: ['dismiss'],
  setup: (p, { slots, emit }) => () => h('div', { role: p.tone === 'err' ? 'alert' : 'status', class: cx('martia-banner', p.tone !== 'info' && `martia-banner--${p.tone}`, p.appearance === 'tinted' && 'martia-banner--tinted') }, [
    h('span', { class: 'martia-banner__icon' }, [h(Icon, { name: p.tone, size: 20 })]),
    h('div', { class: 'martia-banner__main' }, [p.title != null && h('span', { class: 'martia-banner__title' }, p.title), slots.default && h('span', { class: 'martia-banner__body' }, slots.default()), slots.actions && h('div', { class: 'martia-banner__actions' }, slots.actions())]),
    p.dismissible && h(IconButton, { label: 'Cerrar aviso', icon: 'x', size: 'sm', onClick: () => emit('dismiss') })]),
});
export const Skeleton = defineComponent({
  name: 'MartiaSkeleton', props: { width: { type: [String, Number], default: '100%' }, height: [String, Number], variant: { type: String as PropType<'text' | 'block' | 'circle'>, default: 'text' } },
  setup: (p) => () => h('span', { 'aria-hidden': 'true', class: cx('martia-skeleton', p.variant === 'block' && 'martia-skeleton--block', p.variant === 'circle' && 'martia-skeleton--circle'), style: { width: typeof p.width === 'number' ? `${p.width}px` : p.width, height: typeof p.height === 'number' ? `${p.height}px` : p.height } }),
});
export const Progress = defineComponent({
  name: 'MartiaProgress', props: { label: { type: String, required: true }, value: { type: Number, default: 0 }, indeterminate: Boolean },
  setup: (p) => () => { const v = Math.max(0, Math.min(100, p.value)); return h('div', { class: cx('martia-progress', p.indeterminate && 'martia-progress--indet') }, [
    h('div', { class: 'martia-progress__head' }, [h('span', p.label), !p.indeterminate && h('span', `${v} %`)]),
    h('div', { class: 'martia-progress__track', role: 'progressbar', 'aria-label': p.label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': p.indeterminate ? undefined : v }, [h('div', { class: 'martia-progress__bar', style: p.indeterminate ? undefined : { width: `${v}%` } })])]); },
});
export const EmptyState = defineComponent({
  name: 'MartiaEmptyState', props: { icon: { type: String, default: 'inbox' }, title: { type: String, required: true }, compact: Boolean },
  setup: (p, { slots }) => () => h('div', { class: cx('martia-empty', p.compact && 'martia-empty--compact') }, [h('span', { class: 'martia-empty__icon' }, [h(Icon, { name: p.icon, size: 26 })]), h('h3', { class: 'martia-empty__title' }, p.title),
    slots.default && h('p', { class: 'martia-empty__body' }, slots.default()), slots.actions && h('div', { class: 'martia-empty__actions' }, slots.actions())]),
});

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
export const Modal = defineComponent({
  name: 'MartiaModal',
  props: { modelValue: Boolean, title: { type: String, required: true }, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' }, variant: { type: String as PropType<'default' | 'danger' | 'plain'>, default: 'default' }, dismissible: { type: Boolean, default: true } },
  emits: ['update:modelValue'],
  setup(p, { slots, emit }) {
    const scope = inject(ScopeKey, { class: '' } as { class: string; style?: CSSProperties });
    const dlg = ref<HTMLElement | null>(null);
    const tid = useId();
    let prev: HTMLElement | null = null, overflow = '';
    const close = () => emit('update:modelValue', false);
    const onKey = (e: KeyboardEvent) => {
      const n = dlg.value; if (!n) return;
      if (e.key === 'Escape' && p.dismissible) { e.stopPropagation(); close(); }
      if (e.key !== 'Tab') return;
      const f = Array.from(n.querySelectorAll<HTMLElement>(FOCUSABLE)); if (!f.length) { e.preventDefault(); return; }
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    const release = () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
    watch(() => p.modelValue, async (open, was) => {
      if (open) { prev = document.activeElement as HTMLElement; overflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; document.addEventListener('keydown', onKey); await nextTick(); (dlg.value?.querySelector<HTMLElement>(FOCUSABLE) ?? dlg.value)?.focus(); }
      else if (was) release();
    }, { immediate: true, flush: 'post' });
    onBeforeUnmount(() => { if (p.modelValue) release(); });
    return () => !p.modelValue ? null : h(Teleport, { to: 'body' }, [h('div', { class: scope.class, style: scope.style }, [
      h('div', { class: 'martia-modal-backdrop', onMousedown: (e: MouseEvent) => { if (p.dismissible && e.target === e.currentTarget) close(); } }, [
        h('div', { ref: dlg, role: p.variant === 'danger' ? 'alertdialog' : 'dialog', 'aria-modal': 'true', 'aria-labelledby': tid, tabindex: -1, class: cx('martia-modal', p.size !== 'md' && `martia-modal--${p.size}`, p.variant === 'danger' && 'martia-modal--danger', p.variant === 'plain' && 'martia-modal--plain') }, [
          h('div', { class: 'martia-modal__head' }, [p.variant !== 'plain' && h('span', { class: 'martia-modal__icon' }, [h(Icon, { name: p.variant === 'danger' ? 'warn' : 'ok', size: 20 })]), h('h2', { id: tid, class: 'martia-modal__title' }, p.title),
            p.dismissible && h(IconButton, { label: 'Cerrar diálogo', icon: 'x', size: 'sm', onClick: close })]),
          h('div', { class: 'martia-modal__body' }, slots.default?.()),
          h('div', { class: 'martia-modal__foot' }, slots.footer ? slots.footer() : [h(Button, { variant: 'outline', onClick: close }, () => 'Cerrar')])])])])]);
  },
});

/* ---------- Navegación ---------- */
export const Tabs = defineComponent({
  name: 'MartiaTabs',
  props: { modelValue: { type: String, required: true }, items: { type: Array as PropType<{ id: string; label: string; count?: number | string; disabled?: boolean }[]>, required: true }, label: { type: String, required: true }, variant: { type: String as PropType<'underline' | 'pill'>, default: 'underline' } },
  emits: ['update:modelValue'],
  setup(p, { emit, slots }) {
    const uid = useId(); const refs = ref<HTMLElement[]>([]);
    const key = (e: KeyboardEvent, i: number) => {
      const en = p.items.map((t, k) => (t.disabled ? -1 : k)).filter((k) => k >= 0); const at = en.indexOf(i); let to = -1;
      if (e.key === 'ArrowRight') to = en[(at + 1) % en.length]; else if (e.key === 'ArrowLeft') to = en[(at - 1 + en.length) % en.length]; else if (e.key === 'Home') to = en[0]; else if (e.key === 'End') to = en[en.length - 1];
      if (to < 0) return; e.preventDefault(); emit('update:modelValue', p.items[to].id); nextTick(() => refs.value[to]?.focus());
    };
    return () => [h('div', { role: 'tablist', 'aria-label': p.label, class: cx('martia-tabs', p.variant === 'underline' ? 'martia-tabs--underline' : 'martia-tabs--pill') }, p.items.map((t, i) =>
      h('button', { key: t.id, ref: (el: unknown) => { refs.value[i] = el as HTMLElement; }, type: 'button', role: 'tab', id: `${uid}-t-${t.id}`, 'aria-controls': `${uid}-p-${t.id}`, 'aria-selected': t.id === p.modelValue, tabindex: t.id === p.modelValue ? 0 : -1, disabled: t.disabled, class: 'martia-tab', onClick: () => emit('update:modelValue', t.id), onKeydown: (e: KeyboardEvent) => key(e, i) },
        [t.label, t.count != null && h('span', { class: 'martia-tab__count' }, String(t.count))]))),
      slots.default && h('div', { role: 'tabpanel', id: `${uid}-p-${p.modelValue}`, 'aria-labelledby': `${uid}-t-${p.modelValue}`, tabindex: 0 }, slots.default({ active: p.modelValue }))];
  },
});
export const Pagination = defineComponent({
  name: 'MartiaPagination', props: { page: { type: Number, required: true }, pageCount: { type: Number, required: true } }, emits: ['update:page'],
  setup: (p, { emit }) => () => {
    const go = (n: number) => emit('update:page', Math.max(1, Math.min(p.pageCount, n)));
    const nums: (number | '…')[] = []; for (let i = 1; i <= p.pageCount; i++) { if (i === 1 || i === p.pageCount || Math.abs(i - p.page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…'); }
    return h('nav', { class: 'martia-pages', 'aria-label': 'Paginación' }, [h('button', { type: 'button', class: 'martia-page', disabled: p.page <= 1, 'aria-label': 'Página anterior', onClick: () => go(p.page - 1) }, [h(Icon, { name: 'arrowL' })]),
      ...nums.map((n, i) => (n === '…' ? h('span', { key: `g${i}`, class: 'martia-pages__gap', 'aria-hidden': 'true' }, '…') : h('button', { key: n, type: 'button', class: 'martia-page', 'aria-current': n === p.page ? 'page' : undefined, 'aria-label': `Página ${n}`, onClick: () => go(n) }, String(n)))),
      h('button', { type: 'button', class: 'martia-page', disabled: p.page >= p.pageCount, 'aria-label': 'Página siguiente', onClick: () => go(p.page + 1) }, [h(Icon, { name: 'chevR' })])]);
  },
});
export const Breadcrumb = defineComponent({
  name: 'MartiaBreadcrumb', props: { items: { type: Array as PropType<{ label: string; href?: string }[]>, required: true } },
  setup: (p) => () => h('nav', { 'aria-label': 'Ruta de navegación' }, [h('ol', { class: 'martia-crumbs' }, p.items.map((c, i) => { const last = i === p.items.length - 1;
    return h('li', { key: i }, [last ? h('span', { class: 'martia-crumb__current', 'aria-current': 'page' }, c.label) : h('a', { class: 'martia-crumb__link', href: c.href ?? '#' }, c.label), !last && h(Icon, { name: 'chevR', size: 14 })]); }))]),
});

export type { VNode };
