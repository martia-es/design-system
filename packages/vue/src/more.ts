import { cloneVNode, computed, defineComponent, h, inject, nextTick, onBeforeUnmount, provide, ref, Teleport, useId, watch, type Component, type InjectionKey, type PropType } from 'vue';
import { Badge, Button, Icon, IconButton, Input, Select, Skeleton, EmptyState, Pagination, ScopeKey, cx } from './base';
import { diffLines, filterSpans, formatDuration, KIND_LABEL, tokenize, type CodeLang, type DiffLine, type Span, type SpanKind } from './logic';

type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'err';
type Severity = 'info' | 'ok' | 'warn' | 'err';
const SEV_CLASS: Record<Severity, string | false> = { info: false, ok: 'ok', warn: 'warn', err: 'err' };

/* ---------- Tooltip ---------- */
export const Tooltip = defineComponent({
  name: 'MartiaTooltip',
  props: { content: { type: String, required: true }, placement: { type: String as PropType<'top' | 'bottom' | 'left' | 'right'>, default: 'top' }, open: Boolean },
  setup(p, { slots }) {
    const id = useId();
    return () => {
      const child = (slots.default?.() ?? []).find((v) => typeof v.type !== 'symbol');
      return h('span', { class: cx('martia-tip', `martia-tip--${p.placement}`) }, [child ? cloneVNode(child, { 'aria-describedby': id }) : null,
        h('span', { id, role: 'tooltip', class: cx('martia-tip__bubble', p.open && 'martia-tip__bubble--open') }, p.content)]);
    };
  },
});

/* ---------- Toast ---------- */
export interface ToastOptions { tone?: Severity; title: string; body?: string; action?: { label: string; onClick: () => void }; duration?: number }
export const Toast = defineComponent({
  name: 'MartiaToast',
  props: { tone: { type: String as PropType<Severity>, default: 'info' }, title: { type: String, required: true }, body: String, action: Object as PropType<{ label: string; onClick: () => void }>, closable: Boolean },
  emits: ['close'],
  setup: (p, { emit }) => () => h('div', { class: cx('martia-toast', SEV_CLASS[p.tone] && `martia-toast--${SEV_CLASS[p.tone]}`), role: p.tone === 'err' ? 'alert' : 'status' }, [
    h('span', { class: 'martia-toast__icon' }, [h(Icon, { name: p.tone, size: 18 })]),
    h('div', { class: 'martia-toast__main' }, [h('span', { class: 'martia-toast__title' }, p.title), p.body && h('span', { class: 'martia-toast__body' }, p.body),
      p.action && h('button', { type: 'button', class: 'martia-link-btn', style: { alignSelf: 'flex-start', marginTop: '6px' }, onClick: p.action.onClick }, p.action.label)]),
    p.closable && h(IconButton, { label: 'Cerrar notificación', icon: 'x', size: 'sm', onClick: () => emit('close') })]),
});
const ToastKey: InjectionKey<{ push: (t: ToastOptions) => number; dismiss: (id: number) => void }> = Symbol('martia-toast');
export const ToastProvider = defineComponent({
  name: 'MartiaToastProvider',
  setup(_, { slots }) {
    const scope = inject(ScopeKey, { class: '' } as { class: string; style?: Record<string, string> });
    const items = ref<(ToastOptions & { id: number })[]>([]);
    let n = 1; const timers = new Set<ReturnType<typeof setTimeout>>();
    const dismiss = (id: number) => { items.value = items.value.filter((t) => t.id !== id); };
    const push = (t: ToastOptions) => { const id = n++; items.value = [...items.value, { ...t, id }]; const d = t.duration ?? 6000; if (d > 0) timers.add(setTimeout(() => dismiss(id), d)); return id; };
    provide(ToastKey, { push, dismiss });
    onBeforeUnmount(() => timers.forEach(clearTimeout));
    return () => [slots.default?.(), h(Teleport, { to: 'body' }, [h('div', { class: scope.class, style: scope.style }, [h('div', { class: 'martia-toast-region', 'aria-live': 'polite' },
      items.value.map((t) => h(Toast, { key: t.id, tone: t.tone, title: t.title, body: t.body, action: t.action, closable: true, onClose: () => dismiss(t.id) })))])])];
  },
});
export function useToast() { const c = inject(ToastKey, null); if (!c) throw new Error('useToast debe usarse dentro de <ToastProvider>.'); return c; }

/* ---------- Menu ---------- */
export type MenuEntry = { id: string; label: string; icon?: string; hint?: string; danger?: boolean; disabled?: boolean } | { separator: true } | { group: string };
export const Menu = defineComponent({
  name: 'MartiaMenu',
  props: { label: { type: String, default: 'Acciones' }, items: { type: Array as PropType<MenuEntry[]>, required: true }, align: { type: String as PropType<'left' | 'right'>, default: 'left' } },
  emits: ['select'],
  setup(p, { emit }) {
    const open = ref(false); const wrap = ref<HTMLElement | null>(null); const trig = ref<HTMLElement | null>(null);
    const nodes: HTMLButtonElement[] = [];
    const away = (e: MouseEvent) => { if (!wrap.value?.contains(e.target as Node)) open.value = false; };
    watch(open, async (o) => { if (o) { document.addEventListener('mousedown', away); await nextTick(); nodes.find((n) => !n.disabled)?.focus(); } else document.removeEventListener('mousedown', away); });
    onBeforeUnmount(() => document.removeEventListener('mousedown', away));
    const close = (focus = true) => { open.value = false; if (focus) trig.value?.focus(); };
    const key = (e: KeyboardEvent) => {
      const list = nodes.filter((n) => n && !n.disabled); const i = list.indexOf(document.activeElement as HTMLButtonElement);
      const go = (k: number) => { e.preventDefault(); list[(k + list.length) % list.length]?.focus(); };
      if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(list.length - 1);
      else if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') close(false);
    };
    return () => { nodes.length = 0; return h('div', { class: 'martia-menu-wrap', ref: wrap }, [
      h('button', { ref: trig, type: 'button', class: 'martia-btn martia-btn--outline', 'aria-haspopup': 'menu', 'aria-expanded': open.value, onClick: () => (open.value = !open.value) }, [p.label, h(Icon, { name: 'chevD', size: 16 })]),
      open.value && h('div', { class: cx('martia-menu', p.align === 'right' && 'martia-menu--right'), role: 'menu', onKeydown: key }, p.items.map((e, i) => 'separator' in e ? h('div', { key: i, class: 'martia-menu__sep', role: 'separator' })
        : 'group' in e ? h('div', { key: i, class: 'martia-menu__group', role: 'presentation' }, e.group)
        : h('button', { key: e.id, ref: (el: unknown) => { if (el) nodes.push(el as HTMLButtonElement); }, type: 'button', role: 'menuitem', disabled: e.disabled, class: cx('martia-menu__item', e.danger && 'martia-menu__item--danger'), onClick: () => { emit('select', e.id); close(); } },
          [e.icon && h('span', { class: 'martia-menu__icon' }, [h(Icon, { name: e.icon, size: 17 })]), h('span', { class: 'martia-menu__label' }, e.label), e.hint && h('span', { class: 'martia-menu__hint' }, e.hint)])))]); };
  },
});

/* ---------- Accordion ---------- */
export const Accordion = defineComponent({
  name: 'MartiaAccordion',
  props: { items: { type: Array as PropType<{ id: string; title: string; content?: string }[]>, required: true }, variant: { type: String as PropType<'lines' | 'cards'>, default: 'lines' }, multiple: Boolean, defaultOpen: { type: Array as PropType<string[]>, default: () => [] } },
  setup(p, { slots }) {
    const uid = useId(); const open = ref<string[]>([...p.defaultOpen]);
    const toggle = (id: string) => { open.value = open.value.includes(id) ? open.value.filter((x) => x !== id) : p.multiple ? [...open.value, id] : [id]; };
    return () => h('div', { class: cx('martia-acc', p.variant === 'cards' && 'martia-acc--cards') }, p.items.map((it) => { const on = open.value.includes(it.id);
      return h('div', { key: it.id, class: 'martia-acc__item' }, [h('h3', { style: { margin: 0 } }, [h('button', { type: 'button', class: 'martia-acc__head', id: `${uid}-h-${it.id}`, 'aria-expanded': on, 'aria-controls': `${uid}-p-${it.id}`, onClick: () => toggle(it.id) }, [h('span', it.title), h(Icon, { name: 'chevD', class: 'martia-acc__chev', size: 18 })])]),
        on && h('div', { class: 'martia-acc__panel', role: 'region', id: `${uid}-p-${it.id}`, 'aria-labelledby': `${uid}-h-${it.id}` }, slots.default ? slots.default({ id: it.id }) : it.content)]); }));
  },
});

/* ---------- Stepper ---------- */
export const Stepper = defineComponent({
  name: 'MartiaStepper', props: { steps: { type: Array as PropType<string[]>, required: true }, current: { type: Number, required: true } },
  setup: (p) => () => h('ol', { class: 'martia-steps', 'aria-label': 'Progreso' }, p.steps.flatMap((label, i) => {
    const st = i < p.current ? 'done' : i === p.current ? 'current' : 'todo';
    const li = h('li', { key: label, class: cx('martia-step', st !== 'todo' && `martia-step--${st}`), 'aria-current': st === 'current' ? 'step' : undefined }, [
      h('span', { class: 'martia-step__dot' }, st === 'done' ? [h(Icon, { name: 'check', size: 16, strokeWidth: 2.2 })] : String(i + 1)),
      h('span', { class: 'martia-step__label' }, [label, h('span', { class: 'martia-sr-only' }, st === 'done' ? ' (completado)' : '')])]);
    return i < p.steps.length - 1 ? [li, h('li', { key: `${label}-l`, 'aria-hidden': 'true', class: cx('martia-step__line', i < p.current && 'martia-step__line--done') })] : [li];
  })),
});

/* ---------- Sidebar ---------- */
export const Sidebar = defineComponent({
  name: 'MartiaSidebar',
  props: { brand: { type: String, required: true }, collapsed: Boolean, compact: Boolean, soft: Boolean, rail: Boolean, collapsible: Boolean, label: { type: String, default: 'Navegación principal' } },
  emits: ['update:collapsed'],
  setup: (p, { slots, emit }) => () => h('nav', { 'aria-label': p.label, class: cx('martia-sidebar', p.collapsed && 'martia-sidebar--collapsed', p.compact && 'martia-sidebar--compact', p.soft && 'martia-sidebar--soft', p.rail && 'martia-sidebar--rail') }, [
    h('div', { class: 'martia-sidebar__head' }, [h('span', { class: 'martia-sidebar__brand' }, [h('span', { class: 'martia-sidebar__logo', 'aria-hidden': 'true' }, slots.logo ? slots.logo() : p.brand.slice(0, 1)), h('span', { class: 'martia-sidebar__brand-name' }, p.brand)]),
      p.collapsible && h('button', { type: 'button', class: 'martia-icon-btn', 'aria-label': p.collapsed ? 'Expandir barra lateral' : 'Contraer barra lateral', 'aria-expanded': !p.collapsed, onClick: () => emit('update:collapsed', !p.collapsed) }, [h(Icon, { name: 'sidebar' })])]),
    slots.default?.(), h('div', { class: 'martia-sidebar__spacer' }), slots.footer && h('div', { class: 'martia-sidebar__foot' }, slots.footer())]),
});
export const SidebarItem = defineComponent({
  name: 'MartiaSidebarItem',
  props: { label: { type: String, required: true }, icon: String, count: [Number, String], current: Boolean, href: String, expanded: { type: Boolean, default: undefined }, sub: Boolean, as: [String, Object] as PropType<string | Component>, linkProps: Object as PropType<Record<string, unknown>> },
  emits: ['click'],
  setup: (p, { emit }) => () => {
    const body = [p.icon && !p.sub && h('span', { class: 'martia-nav__icon' }, [h(Icon, { name: p.icon, size: 19 })]), h('span', { class: 'martia-nav__label' }, p.label), p.count != null && h('span', { class: 'martia-nav__count' }, String(p.count)), p.expanded != null && h(Icon, { name: 'chevD', size: 16, class: 'martia-nav__chev' })];
    const common = { class: cx('martia-nav__item', p.sub && 'martia-nav__sub'), 'aria-current': p.current ? 'page' : undefined, 'aria-label': p.label, title: p.label, onClick: () => emit('click') };
    if (p.as) return h(p.as as never, { ...p.linkProps, ...common }, () => body);
    return p.href ? h('a', { ...common, href: p.href }, body) : h('button', { ...common, type: 'button', 'aria-expanded': p.expanded }, body);
  },
});
export const SidebarGroup = defineComponent({ name: 'MartiaSidebarGroup', props: { label: { type: String, required: true } }, setup: (p) => () => h('div', { class: 'martia-nav__group', role: 'presentation' }, p.label) });

/* ---------- Dropzone ---------- */
export const Dropzone = defineComponent({
  name: 'MartiaDropzone',
  props: { state: { type: String as PropType<'idle' | 'over' | 'uploading' | 'error'>, default: 'idle' }, title: String, hint: String, accept: String, fileName: String, progress: { type: Number, default: 0 } },
  emits: ['files', 'update:state'],
  setup(p, { emit }) {
    const input = ref<HTMLInputElement | null>(null);
    return () => { const t = { idle: 'Arrastra tu archivo aquí', over: 'Suelta para subirlo', uploading: 'Subiendo…', error: 'No se pudo leer el archivo' }[p.state];
      return h('div', { class: cx('martia-drop', p.state === 'over' && 'martia-drop--over', p.state === 'error' && 'martia-drop--error'),
        onDragover: (e: DragEvent) => { e.preventDefault(); emit('update:state', 'over'); }, onDragleave: () => emit('update:state', 'idle'),
        onDrop: (e: DragEvent) => { e.preventDefault(); emit('update:state', 'idle'); emit('files', Array.from(e.dataTransfer?.files ?? [])); } }, [
        h('span', { class: 'martia-drop__icon' }, [h(Icon, { name: p.state === 'error' ? 'err' : 'plus', size: 22 })]), h('span', { class: 'martia-drop__title' }, p.title ?? t),
        p.hint && h('span', { class: 'martia-drop__hint', role: p.state === 'error' ? 'alert' : undefined }, p.hint),
        p.state !== 'uploading' && h('span', { class: 'martia-drop__action' }, [h('input', { ref: input, type: 'file', accept: p.accept, hidden: true, onChange: (e: Event) => emit('files', Array.from((e.target as HTMLInputElement).files ?? [])) }), h(Button, { variant: 'outline', onClick: () => input.value?.click() }, () => 'Elegir archivo')]),
        p.state === 'uploading' && h('div', { class: 'martia-drop__file' }, [h('b', p.fileName), h('div', { style: { flex: 1 } }, [h('div', { class: 'martia-progress__track' }, [h('div', { class: 'martia-progress__bar', style: { width: `${p.progress}%` } })])]), h('span', { class: 'martia-num' }, `${p.progress} %`)])]); };
  },
});

/* ---------- CodeBlock · Diff · ChangeList ---------- */
export const CodeBlock = defineComponent({
  name: 'MartiaCodeBlock',
  props: { code: { type: String, required: true }, lang: { type: String as PropType<CodeLang>, default: 'text' }, title: String, lineNumbers: { type: Boolean, default: true }, wrap: Boolean },
  setup(p) {
    const copied = ref(false); let t: ReturnType<typeof setTimeout> | undefined; onBeforeUnmount(() => clearTimeout(t));
    const copy = async () => { try { await navigator.clipboard.writeText(p.code); } catch { const a = document.createElement('textarea'); a.value = p.code; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } copied.value = true; t = setTimeout(() => (copied.value = false), 2000); };
    return () => h('div', { class: cx('martia-code', p.wrap && 'martia-code--wrap') }, [
      h('div', { class: 'martia-code__head' }, [h('span', { class: 'martia-code__title' }, p.title), p.lang !== 'text' && h('span', { class: 'martia-code__lang' }, p.lang.toUpperCase()),
        h('button', { type: 'button', class: cx('martia-copy', copied.value && 'martia-copy--done'), onClick: copy }, [h(Icon, { name: copied.value ? 'check' : 'copy', size: 15 }), h('span', { 'aria-live': 'polite' }, copied.value ? 'Copiado' : 'Copiar')])]),
      h('pre', { class: 'martia-code__body', tabindex: 0, 'aria-label': p.title ?? 'Código' }, p.code.replace(/\n$/, '').split('\n').map((l, i) => h('div', { key: i, class: 'martia-code__line' }, [
        p.lineNumbers && h('span', { class: 'martia-code__no', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'martia-code__text' }, tokenize(l, p.lang).map(([s, k], j) => h('span', { key: j, class: k === 'x' ? undefined : `martia-tok-${k}` }, s)))])))]);
  },
});

export const DiffView = defineComponent({
  name: 'MartiaDiffView',
  props: { lines: { type: Array as PropType<DiffLine[]>, required: true }, file: String, showUnchanged: { type: Boolean, default: true } },
  setup: (p) => () => { const add = p.lines.filter((l) => l.type === 'add').length, del = p.lines.filter((l) => l.type === 'del').length;
    return h('div', { class: 'martia-diff' }, [h('div', { class: 'martia-diff__head' }, [h('span', { class: 'martia-diff__file' }, p.file), h(Badge, { tone: 'ok', size: 'sm' }, () => `+${add}`), h(Badge, { tone: 'err', size: 'sm' }, () => `−${del}`)]),
      ...p.lines.map((l, i) => ({ ...l, n: i + 1 })).filter((l) => p.showUnchanged || l.type !== 'ctx').map((l) => h('div', { key: l.n, class: cx('martia-diff__line', l.type === 'add' && 'martia-diff__line--add', l.type === 'del' && 'martia-diff__line--del') }, [
        h('span', { class: 'martia-diff__no', 'aria-hidden': 'true' }, String(l.n)), h('span', { class: 'martia-diff__sign', 'aria-label': l.type === 'add' ? 'Añadida' : l.type === 'del' ? 'Eliminada' : undefined }, l.type === 'add' ? '+' : l.type === 'del' ? '−' : ' '), h('span', { class: 'martia-diff__text' }, l.text)]))]); },
});
const CHANGE: Record<string, [string, Tone]> = { breaking: ['Rompe compatibilidad', 'err'], added: ['Añadido', 'ok'], changed: ['Modificado', 'warn'], removed: ['Eliminado', 'neutral'] };
export const ChangeList = defineComponent({
  name: 'MartiaChangeList', props: { changes: { type: Array as PropType<{ kind: 'breaking' | 'added' | 'changed' | 'removed'; path: string; description: string }[]>, required: true } },
  setup: (p) => () => h('div', { class: 'martia-changes' }, p.changes.map((c, i) => h('div', { key: i, class: 'martia-change' }, [h('span', [h(Badge, { tone: CHANGE[c.kind][1] }, () => CHANGE[c.kind][0])]), h('div', [h('div', { class: 'martia-change__path' }, c.path), h('div', { class: 'martia-change__desc' }, c.description)])]))),
});

/* ---------- DataTable ---------- */
export interface Column { key: string; header: string; sortable?: boolean; align?: 'left' | 'right'; value?: (row: any) => string | number }
export interface TableFilter { id: string; type: 'chips' | 'select'; field: string; label?: string; options: { value: string; label: string; tone?: Tone }[] }
export const DataTable = defineComponent({
  name: 'MartiaDataTable',
  props: {
    caption: { type: String, required: true }, columns: { type: Array as PropType<Column[]>, required: true }, rows: { type: Array as PropType<any[]>, required: true },
    rowKey: { type: [String, Function] as PropType<string | ((r: any) => string)>, default: 'id' }, rowLabel: Function as PropType<(r: any) => string>,
    density: { type: String as PropType<'comfortable' | 'compact'>, default: 'comfortable' }, selectable: Boolean, selection: { type: Array as PropType<string[]>, default: undefined },
    searchable: Boolean, searchPlaceholder: { type: String, default: 'Buscar' }, filters: { type: Array as PropType<TableFilter[]>, default: () => [] }, pageSize: { type: Number, default: 10 }, loading: Boolean,
    defaultSort: Object as PropType<{ key: string; dir: 'asc' | 'desc' }>, emptyTitle: { type: String, default: 'Sin resultados' }, emptyBody: { type: String, default: 'Prueba con otro término o quita los filtros.' },
  },
  emits: ['update:selection'],
  setup(p, { slots, emit }) {
    const sort = ref(p.defaultSort ?? null as null | { key: string; dir: 'asc' | 'desc' }); const query = ref(''); const page = ref(1);
    const chips = ref<Record<string, string[]>>({}); const selects = ref<Record<string, string>>({}); const inner = ref<string[]>(p.selection ?? []);
    watch(() => p.selection, (s) => { if (s) inner.value = s; });
    const selected = computed(() => p.selection ?? inner.value);
    const setSel = (ids: string[]) => { inner.value = ids; emit('update:selection', ids); };
    const id = (r: any) => (typeof p.rowKey === 'function' ? p.rowKey(r) : String(r[p.rowKey]));
    const val = (r: any, c: Column) => (c.value ? c.value(r) : r[c.key]);
    const processed = computed(() => {
      const q = query.value.trim().toLowerCase();
      let out = p.rows.filter((r) => {
        if (q && !p.columns.some((c) => String(val(r, c) ?? '').toLowerCase().includes(q))) return false;
        return p.filters.every((f) => { const v = String(r[f.field]); if (f.type === 'chips') { const on = chips.value[f.id] ?? []; return !on.length || on.includes(v); } const s = selects.value[f.id]; return !s || s === v; });
      });
      const s = sort.value;
      if (s) { const col = p.columns.find((c) => c.key === s.key)!; out = [...out].sort((a, b) => { const x = val(a, col), y = val(b, col); const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es'); return s.dir === 'asc' ? c : -c; }); }
      return out;
    });
    const pages = computed(() => Math.max(1, Math.ceil(processed.value.length / p.pageSize)));
    const cur = computed(() => Math.min(page.value, pages.value));
    const visible = computed(() => processed.value.slice((cur.value - 1) * p.pageSize, cur.value * p.pageSize));
    const cycle = (key: string) => { const s = sort.value; sort.value = s?.key !== key ? { key, dir: 'asc' } : s.dir === 'asc' ? { key, dir: 'desc' } : null; };
    return () => {
      const ids = visible.value.map(id); const allOn = ids.length > 0 && ids.every((i) => selected.value.includes(i)); const someOn = ids.some((i) => selected.value.includes(i));
      const colCount = p.columns.length + (p.selectable ? 1 : 0) + (slots.actions ? 1 : 0);
      const label = (r: any) => (p.rowLabel ? p.rowLabel(r) : id(r));
      return h('div', { class: 'martia-card martia-card--flush' }, [
        (p.searchable || p.filters.length > 0) && h('div', { class: 'martia-table__toolbar' }, [
          p.searchable && h('div', { style: { flex: '1 1 260px', maxWidth: '340px' } }, [h(Input, { icon: 'search', type: 'search', 'aria-label': p.searchPlaceholder, placeholder: p.searchPlaceholder, modelValue: query.value, 'onUpdate:modelValue': (v: string) => { query.value = v; page.value = 1; } })]),
          ...p.filters.map((f) => f.type === 'chips'
            ? h('div', { key: f.id, role: 'group', 'aria-label': f.label ?? f.id, style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, f.options.map((o) => { const on = (chips.value[f.id] ?? []).includes(o.value);
              return h('button', { key: o.value, type: 'button', class: 'martia-filter', 'aria-pressed': on, onClick: () => { const cl = chips.value[f.id] ?? []; chips.value = { ...chips.value, [f.id]: on ? cl.filter((x) => x !== o.value) : [...cl, o.value] }; page.value = 1; } },
                [h('span', { class: 'martia-badge__dot', 'aria-hidden': 'true', style: { background: `var(--martia-${!o.tone || o.tone === 'neutral' ? 'muted' : o.tone})` } }), o.label]); }))
            : h('div', { key: f.id, style: { minWidth: '160px' } }, [h(Select, { size: 'sm', 'aria-label': f.label ?? f.id, modelValue: selects.value[f.id] ?? '', placeholder: f.label ?? 'Todos', options: f.options, 'onUpdate:modelValue': (v: string) => { selects.value = { ...selects.value, [f.id]: v }; page.value = 1; } })]))]),
        p.selectable && selected.value.length > 0 && h('div', { class: 'martia-table__bulk', role: 'status' }, [h('b', `${selected.value.length} ${selected.value.length === 1 ? 'seleccionada' : 'seleccionadas'}`), h('span', { style: { flex: 1 } }), slots.bulk?.({ ids: selected.value }), h(Button, { variant: 'ghost', size: 'sm', onClick: () => setSel([]) }, () => 'Limpiar')]),
        h('div', { class: 'martia-table-wrap' }, [h('table', { class: cx('martia-table', p.density === 'compact' && 'martia-table--compact'), 'aria-label': p.caption, 'aria-busy': p.loading || undefined, 'aria-rowcount': processed.value.length }, [
          h('thead', [h('tr', [
            p.selectable && h('th', { scope: 'col', class: 'martia-table__check' }, [h('input', { type: 'checkbox', class: 'martia-check', 'aria-label': 'Seleccionar las filas de esta página', checked: allOn, ref: (el: unknown) => { if (el) (el as HTMLInputElement).indeterminate = !allOn && someOn; }, onChange: () => setSel(allOn ? selected.value.filter((i) => !ids.includes(i)) : Array.from(new Set([...selected.value, ...ids]))) })]),
            ...p.columns.map((c) => { const on = sort.value?.key === c.key;
              return h('th', { key: c.key, scope: 'col', class: cx(c.align === 'right' && 'martia-table__num'), 'aria-sort': on ? (sort.value!.dir === 'asc' ? 'ascending' : 'descending') : c.sortable ? 'none' : undefined },
                c.sortable ? [h('button', { type: 'button', class: 'martia-th__btn', onClick: () => cycle(c.key) }, [slots[`header-${c.key}`]?.() ?? c.header, h('span', { class: cx('martia-th__arrow', on && 'martia-th__arrow--on') }, [h(Icon, { name: on ? (sort.value!.dir === 'asc' ? 'chevU' : 'chevD') : 'sort', size: 14 })])])] : [slots[`header-${c.key}`]?.() ?? c.header]); }),
            slots.actions && h('th', { scope: 'col' }, [h('span', { class: 'martia-sr-only' }, 'Acciones')])])]),
          h('tbody', [
            ...(p.loading ? Array.from({ length: Math.min(p.pageSize, 4) }).map((_, i) => h('tr', { key: `sk${i}`, 'aria-hidden': 'true' }, Array.from({ length: colCount }).map((__, j) => h('td', { key: j }, [h(Skeleton, { width: j === 0 ? 16 : `${40 + ((i + j) % 4) * 12}%` })])))) : []),
            ...(!p.loading ? visible.value.map((r) => { const rid = id(r), on = selected.value.includes(rid);
              return h('tr', { key: rid, 'aria-selected': p.selectable ? on : undefined }, [
                p.selectable && h('td', { class: 'martia-table__check' }, [h('input', { type: 'checkbox', class: 'martia-check', 'aria-label': `Seleccionar ${label(r)}`, checked: on, onChange: () => setSel(on ? selected.value.filter((i) => i !== rid) : [...selected.value, rid]) })]),
                ...p.columns.map((c) => h('td', { key: c.key, class: cx(c.align === 'right' && 'martia-table__num') }, slots[`cell-${c.key}`] ? slots[`cell-${c.key}`]!({ row: r }) : String(r[c.key] ?? ''))),
                slots.actions && h('td', { style: { textAlign: 'right', width: '56px' } }, slots.actions({ row: r }))]); }) : []),
            !p.loading && visible.value.length === 0 && h('tr', [h('td', { colspan: colCount, style: { padding: '24px', height: 'auto' } }, [h(EmptyState, { compact: true, icon: 'search', title: p.emptyTitle }, { default: () => p.emptyBody })])])])])]),
        !p.loading && processed.value.length > 0 && h('div', { class: 'martia-table__foot' }, [h('span', { class: 'martia-num' }, `Mostrando ${(cur.value - 1) * p.pageSize + 1}–${Math.min(cur.value * p.pageSize, processed.value.length)} de ${processed.value.length}`),
          pages.value > 1 && h(Pagination, { page: cur.value, pageCount: pages.value, 'onUpdate:page': (n: number) => (page.value = n) })])]);
    };
  },
});

/* ---------- SpanTree ---------- */
const KIND_ICON: Record<SpanKind, string> = { agent: 'agent', llm: 'llm', tool: 'tool', chain: 'chain', retriever: 'search', guardrail: 'shield' };
export const SpanTree = defineComponent({
  name: 'MartiaSpanTree',
  props: { spans: { type: Array as PropType<Span[]>, required: true }, selectedId: String, collapsedIds: Array as PropType<string[]>, defaultCollapsedIds: { type: Array as PropType<string[]>, default: () => [] },
    density: { type: String as PropType<'comfortable' | 'compact'>, default: 'comfortable' }, showBars: { type: Boolean, default: true }, total: Number },
  emits: ['select', 'update:collapsedIds'],
  setup(p, { emit }) {
    const inner = ref<string[]>([...p.defaultCollapsedIds]); const root = ref<HTMLElement | null>(null);
    const collapsed = computed(() => p.collapsedIds ?? inner.value);
    const setC = (ids: string[]) => { inner.value = ids; emit('update:collapsedIds', ids); };
    const toggle = (id: string) => setC(collapsed.value.includes(id) ? collapsed.value.filter((x) => x !== id) : [...collapsed.value, id]);
    return () => {
      const byId = new Map(p.spans.map((s) => [s.id, s])); const t = p.total ?? Math.max(1, ...p.spans.map((s) => s.start + s.duration));
      const depth = (s: Span) => { let d = 0; for (let q = s.parentId; q; q = byId.get(q)?.parentId ?? null) d++; return d; };
      const kids = (id: string) => p.spans.filter((s) => s.parentId === id).length;
      const hidden = (s: Span) => { for (let q = s.parentId; q; q = byId.get(q)?.parentId ?? null) if (collapsed.value.includes(q)) return true; return false; };
      const visible = p.spans.filter((s) => !hidden(s));
      const slowest = p.spans.filter((s) => s.parentId).sort((a, b) => b.duration - a.duration)[0]?.id;
      const ticks = [0, 25, 50, 75, 100];
      const key = (e: KeyboardEvent, s: Span) => {
        const i = visible.findIndex((v) => v.id === s.id);
        const go = (n: number) => { const to = visible[n]; if (to) { e.preventDefault(); emit('select', to.id); nextTick(() => root.value?.querySelector<HTMLElement>(`[data-span="${to.id}"]`)?.focus()); } };
        if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1);
        else if (e.key === 'ArrowRight' && kids(s.id) && collapsed.value.includes(s.id)) { e.preventDefault(); toggle(s.id); } else if (e.key === 'ArrowLeft' && kids(s.id) && !collapsed.value.includes(s.id)) { e.preventDefault(); toggle(s.id); }
      };
      return h('div', { ref: root, role: 'tree', 'aria-label': 'Árbol de trazas', class: cx('martia-tree', p.density === 'compact' && 'martia-tree--compact', !p.showBars && 'martia-tree--list') }, [
        p.showBars && h('div', { class: 'martia-tree__axis', role: 'presentation' }, [h('span', 'Span'), h('div', { class: 'martia-tree__axis-line' }, ticks.map((k) => h('span', { key: k, class: 'martia-tree__tick', style: { left: `${k}%` } }, k === 0 ? '0' : formatDuration((t * k) / 100)))), h('span', { style: { textAlign: 'right' } }, 'Duración')]),
        ...visible.map((s) => { const d = depth(s), nk = kids(s.id), col = collapsed.value.includes(s.id), on = s.id === p.selectedId;
          return h('div', { key: s.id, role: 'treeitem', 'aria-level': d + 1, 'aria-selected': on, 'aria-expanded': nk ? !col : undefined, class: cx('martia-tree__row', s.error && 'martia-tree__row--error') }, [
            h('div', { class: 'martia-tree__name', style: { '--depth': d } }, [
              nk ? h('button', { type: 'button', class: 'martia-tree__toggle', 'aria-label': `${col ? 'Expandir' : 'Contraer'} ${s.name}`, onClick: () => toggle(s.id) }, [h(Icon, { name: col ? 'chevR' : 'chevD', size: 14 })]) : h('span', { class: 'martia-tree__spacer' }),
              h('span', { class: cx('martia-tree__kind', `martia-tree__kind--${s.kind}`), title: KIND_LABEL[s.kind] }, [h(Icon, { name: KIND_ICON[s.kind], size: 14 })]),
              h('button', { type: 'button', 'data-span': s.id, class: 'martia-tree__label', onClick: () => emit('select', s.id), onKeydown: (e: KeyboardEvent) => key(e, s) }, s.name),
              s.subtitle && p.density !== 'compact' && h('span', { class: 'martia-tree__sub' }, s.subtitle),
              s.id === slowest && h(Badge, { tone: 'warn', size: 'sm' }, () => 'Más lenta'),
              s.kind === 'guardrail' && nk > 0 && col && h(Badge, { tone: 'ok', size: 'sm' }, () => `${nk} comprobaciones`)]),
            p.showBars && h('div', { class: 'martia-tree__track', 'aria-hidden': 'true' }, [...ticks.map((k) => h('span', { key: k, class: 'martia-tree__grid', style: { left: `${k}%` } })),
              h('span', { class: cx('martia-tree__bar', `martia-tree__bar--${s.kind}`, `martia-tree__kind--${s.kind}`), style: { left: `${(s.start / t) * 100}%`, width: `${(s.duration / t) * 100}%`, ...(s.error ? { background: 'var(--martia-err)' } : null) }, title: `${formatDuration(s.start)} → ${formatDuration(s.start + s.duration)}` })]),
            h('span', { class: 'martia-tree__dur' }, formatDuration(s.duration))]); })]);
    };
  },
});
export const SpanLegend = defineComponent({ name: 'MartiaSpanLegend', setup: () => () => h('div', { class: 'martia-legend' }, [...(Object.keys(KIND_LABEL) as SpanKind[]).map((k) => h('span', { key: k, class: cx('martia-legend__item', `martia-tree__kind--${k}`) }, [h('span', { class: 'martia-legend__swatch' }), KIND_LABEL[k]])), h('span', { class: 'martia-legend__item', style: { '--k': 'var(--martia-err)' } }, [h('span', { class: 'martia-legend__swatch' }), 'Error'])]) });
export const SpanInspector = defineComponent({
  name: 'MartiaSpanInspector', props: { span: { type: Object as PropType<Span>, required: true }, total: { type: Number, required: true }, rows: { type: Array as PropType<[string, string][]>, default: () => [] } },
  setup: (p) => () => { const s = p.span; const all: [string, string][] = [['Tipo', KIND_LABEL[s.kind]], ['Duración', formatDuration(s.duration)], ['Inicio', `+${formatDuration(s.start)}`], ['% del total', `${Math.round((s.duration / p.total) * 100)} %`], ...p.rows];
    return h('section', { class: 'martia-inspector', 'aria-label': `Detalle de ${s.name}` }, [h('div', { class: 'martia-inspector__head' }, [h('span', { class: cx('martia-tree__kind', `martia-tree__kind--${s.kind}`) }, [h(Icon, { name: KIND_ICON[s.kind], size: 16 })]), h('span', { class: 'martia-inspector__name' }, s.name), h(Badge, { tone: s.error ? 'err' : 'ok' }, () => (s.error ? 'Con error' : 'Correcto'))]),
      h('dl', { style: { margin: 0 } }, all.map(([k, v]) => h('div', { key: k, class: 'martia-kv' }, [h('dt', k), h('dd', v)])))]); },
});
export { diffLines, filterSpans, formatDuration, KIND_LABEL };
export type { CodeLang, DiffLine, Span, SpanKind };


/* ---------- Radio · AvatarGroup · BannerAction ---------- */
import { Avatar } from './base';
export const Radio = defineComponent({
  name: 'MartiaRadio', props: { modelValue: String, value: { type: String, required: true }, name: String, label: { type: String, required: true }, description: String, disabled: Boolean }, emits: ['update:modelValue'],
  setup: (p, { emit }) => () => h('label', { class: cx('martia-option', p.disabled && 'martia-option--disabled') }, [h('input', { type: 'radio', class: 'martia-check martia-check--radio', name: p.name, value: p.value, checked: p.modelValue === p.value, disabled: p.disabled, onChange: () => emit('update:modelValue', p.value) }),
    h('span', { class: 'martia-option__text' }, [h('span', { class: 'martia-option__title' }, p.label), p.description && h('span', { class: 'martia-option__desc' }, p.description)])]),
});
export const AvatarGroup = defineComponent({
  name: 'MartiaAvatarGroup', props: { names: { type: Array as PropType<string[]>, required: true }, max: { type: Number, default: 4 }, size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' }, shape: { type: String as PropType<'square' | 'round'>, default: 'round' } },
  setup: (p) => () => { const shown = p.names.slice(0, p.max), extra = p.names.length - shown.length;
    return h('span', { class: 'martia-avatars', role: 'group', 'aria-label': p.names.join(', ') }, [...shown.map((n) => h(Avatar, { key: n, name: n, size: p.size, shape: p.shape })), extra > 0 && h('span', { class: cx('martia-avatar', p.size !== 'md' && `martia-avatar--${p.size}`, p.shape === 'round' && 'martia-avatar--round'), 'aria-hidden': 'true' }, `+${extra}`)]); },
});
export const BannerAction = defineComponent({ name: 'MartiaBannerAction', props: { muted: Boolean }, setup: (p, { slots }) => () => h('button', { type: 'button', class: cx('martia-link-btn', p.muted && 'martia-link-btn--muted') }, slots.default?.()) });
