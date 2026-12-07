import { computed, defineComponent, h, nextTick, onBeforeUnmount, ref, watch, type PropType, type VNodeChild } from 'vue';
import { Icon, Spinner, cx } from './base';

/* ---------- SelectMenu: listbox propio ---------- */
export interface MenuOption<T extends string | number = string> { value: T; label: string; /** Punto de estado antes de la etiqueta. */ dot?: boolean; disabled?: boolean }
export interface MenuGroup<T extends string | number = string> { group: string; options: MenuOption<T>[] }
export type MenuOptionOrGroup<T extends string | number = string> = MenuOption<T> | MenuGroup<T>;

const flat = (items: MenuOptionOrGroup<string | number>[]): MenuOption<string | number>[] => items.flatMap((i) => ('group' in i ? i.options : [i]));

/**
 * Selector de una opción con menú propio: teclas ↑ ↓ Inicio Fin Esc, grupos, punto de estado, pie (slot `footer`) y estado de carga.
 * El menú es `fixed` (se abre hacia arriba si no cabe debajo) para que ningún contenedor con scroll lo recorte.
 * `v-model` con el valor elegido; los atributos (aria-label, data-testid…) caen sobre el botón.
 */
export const SelectMenu = defineComponent({
  name: 'MartiaSelectMenu',
  inheritAttrs: false,
  props: {
    modelValue: { type: [String, Number] as PropType<string | number | null>, default: null },
    options: { type: Array as PropType<MenuOptionOrGroup<string | number>[]>, required: true },
    placeholder: { type: String, default: '' },
    loading: Boolean,
    loadingLabel: { type: String, default: 'Cargando…' },
    emptyLabel: { type: String, default: 'Sin opciones' },
    disabled: Boolean,
    size: { type: String as PropType<'sm' | 'md'>, default: 'md' },
    appearance: { type: String as PropType<'field' | 'chip'>, default: 'field' },
    keyLabel: String,
    active: Boolean,
    /** Clase extra para el botón disparador (la raíz usa `class`). */
    triggerClass: String,
  },
  emits: ['update:modelValue'],
  setup(p, { emit, slots, attrs }) {
    const open = ref(false);
    const pos = ref<Record<string, string>>({});
    const root = ref<HTMLElement | null>(null);
    const trigger = ref<HTMLButtonElement | null>(null);
    const menu = ref<HTMLElement | null>(null);
    const all = computed(() => flat(p.options));
    const selected = computed(() => all.value.find((o) => o.value === p.modelValue));

    const place = () => {
      const r = trigger.value?.getBoundingClientRect();
      if (!r) return;
      const below = window.innerHeight - r.bottom - 12;
      const up = below < 200 && r.top > below;
      pos.value = { left: `${r.left}px`, minWidth: `${r.width}px`, maxHeight: `${Math.max(120, Math.min(320, up ? r.top - 12 : below))}px`, ...(up ? { bottom: `${window.innerHeight - r.top + 4}px` } : { top: `${r.bottom + 4}px` }) };
    };
    const items = () => [...(menu.value?.querySelectorAll<HTMLElement>('[role="option"]:not(:disabled)') ?? [])];
    const close = (refocus = false) => { open.value = false; if (refocus) trigger.value?.focus(); };
    const show = async (focus: 'selected' | 'first' | 'last' | null = null) => {
      if (p.disabled || p.loading) return;
      place(); open.value = true;
      if (!focus) return;
      await nextTick();
      const l = items();
      (focus === 'last' ? l.at(-1) : focus === 'first' ? l[0] : l.find((o) => o.getAttribute('aria-selected') === 'true') ?? l[0])?.focus();
    };
    const choose = (v: string | number) => { emit('update:modelValue', v); close(true); };

    const outside = (e: MouseEvent) => { const t = e.target as Node; if (!root.value?.contains(t) && !menu.value?.contains(t)) open.value = false; };
    const scroll = (e: Event) => { if (!menu.value?.contains(e.target as Node)) open.value = false; };
    const resize = () => { open.value = false; };
    watch(open, (on) => {
      const m = on ? 'addEventListener' : 'removeEventListener';
      document[m]('click', outside as EventListener); window[m]('scroll', scroll, true); window[m]('resize', resize);
    });
    onBeforeUnmount(() => { document.removeEventListener('click', outside); window.removeEventListener('scroll', scroll, true); window.removeEventListener('resize', resize); });

    const onMenuKey = (e: KeyboardEvent) => {
      const l = items(); const at = l.indexOf(document.activeElement as HTMLElement);
      const go = (i: number) => { e.preventDefault(); l[(i + l.length) % l.length]?.focus(); };
      if (e.key === 'ArrowDown') go(at + 1); else if (e.key === 'ArrowUp') go(at - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(l.length - 1); else if (e.key === 'Tab') close();
    };
    const opt = (o: MenuOption<string | number>): VNodeChild => {
      const on = o.value === p.modelValue;
      return h('button', { key: String(o.value), type: 'button', role: 'option', 'aria-selected': on, disabled: o.disabled, class: 'martia-menu__item', onClick: () => choose(o.value) }, [
        o.dot && h('span', { class: 'martia-sm__dot', 'aria-hidden': 'true' }),
        h('span', { class: 'martia-menu__label' }, o.label),
        on && h(Icon, { name: 'check', size: 14, class: 'martia-sm__check', 'aria-hidden': 'true' }),
      ]);
    };

    return () => {
      const chip = p.appearance === 'chip';
      const { class: cls, style, ...btnAttrs } = attrs as Record<string, unknown>;
      return h('div', { ref: root, class: cx('martia-sm', p.size === 'sm' && 'martia-sm--sm', chip && 'martia-sm--inline', cls as string), style: style as never, onKeydown: (e: KeyboardEvent) => { if (e.key === 'Escape' && open.value) { e.stopPropagation(); close(true); } } }, [
        h('button', {
          ...btnAttrs, ref: trigger, type: 'button', disabled: p.disabled || p.loading,
          class: cx('martia-sm__trigger', chip ? 'martia-filter martia-filter--menu' : 'martia-select', chip && p.active && 'is-active', !selected.value && !chip && 'is-empty', p.triggerClass),
          'aria-haspopup': 'listbox', 'aria-expanded': open.value,
          onClick: () => (open.value ? close() : show()),
          onKeydown: (e: KeyboardEvent) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); void show(e.key === 'ArrowUp' ? 'last' : 'selected'); } },
        }, [
          selected.value?.dot && h('span', { class: 'martia-sm__dot', 'aria-hidden': 'true' }),
          p.keyLabel != null && h('span', { class: 'martia-filter__key' }, p.keyLabel),
          h('span', { class: 'martia-sm__value' }, selected.value?.label ?? p.placeholder),
          chip && h(Icon, { name: 'chevD', size: 14, 'aria-hidden': 'true' }),
        ]),
        open.value && h('div', { ref: menu, class: 'martia-menu martia-sm__menu', role: 'listbox', 'aria-label': btnAttrs['aria-label'] as string, style: pos.value, onKeydown: onMenuKey }, [
          p.loading ? h('div', { class: 'martia-sm__loading' }, [h(Spinner, { size: 'sm', tone: 'current' }), p.loadingLabel])
            : all.value.length === 0 ? h('div', { class: 'martia-sm__empty' }, p.emptyLabel)
            : p.options.map((item) => ('group' in item ? h('div', { key: `g-${item.group}` }, [h('div', { class: 'martia-menu__group' }, item.group), ...item.options.map(opt)]) : opt(item))),
          slots.footer && h('div', { class: 'martia-sm__footer' }, slots.footer()),
        ]),
      ]);
    };
  },
});

/* ---------- FilterMenu: filtro con etiqueta y valor ---------- */
const ALL = '\u0000all';
/** Filtro compacto («Estado: Todos») con menú de opciones; la primera opción quita el filtro (emite `undefined`). */
export const FilterMenu = defineComponent({
  name: 'MartiaFilterMenu',
  props: {
    label: { type: String, required: true },
    modelValue: { type: String as PropType<string | undefined>, default: undefined },
    options: { type: Array as PropType<{ label: string; value: string }[]>, required: true },
    allLabel: { type: String, default: 'Todos' },
    emptyLabel: String,
  },
  emits: ['update:modelValue'],
  setup(p, { emit }) {
    const opts = computed(() => [{ value: ALL, label: p.allLabel }, ...p.options]);
    const current = computed(() => p.options.find((o) => o.value === p.modelValue)?.label ?? p.modelValue ?? p.allLabel);
    return () => h(SelectMenu, {
      appearance: 'chip', keyLabel: p.label, modelValue: p.modelValue ?? ALL, options: opts.value, emptyLabel: p.emptyLabel, active: p.modelValue !== undefined,
      'aria-label': `${p.label}: ${current.value}`, 'onUpdate:modelValue': (v: string | number) => emit('update:modelValue', v === ALL ? undefined : String(v)),
    });
  },
});

/* ---------- Disclosure: bloque plegable suelto ---------- */
export const Disclosure = defineComponent({
  name: 'MartiaDisclosure',
  props: { open: { type: Boolean, required: true }, toggleTestid: String },
  emits: ['toggle'],
  setup: (p, { slots, emit }) => () => h('section', { class: cx('martia-fold', p.open && 'is-open') }, [
    h('button', { type: 'button', class: 'martia-fold__head', 'aria-expanded': p.open, 'data-testid': p.toggleTestid, onClick: () => emit('toggle') }, [
      slots.head?.(), h('span', { class: 'martia-fold__grow' }), h('span', { class: 'martia-fold__chev', 'aria-hidden': 'true' }, p.open ? '−' : '+'),
    ]),
    p.open && h('div', { class: 'martia-fold__body' }, slots.default?.()),
  ]),
});
