// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import { defineComponent, h, ref, nextTick } from 'vue';
import { Badge, Banner, Button, Field, Input, MethodBadge, Modal, Pagination, Progress, Segmented, Spinner, Switch, Tabs, ThemeProvider } from '../src';

enableAutoUnmount(afterEach);

describe('@martia_es/vue', () => {
  it('Button: variante, tamaño y loading', () => {
    const w = mount(Button, { props: { variant: 'outline', size: 'lg', loading: true }, slots: { default: 'Guardar' } });
    expect(w.classes()).toEqual(expect.arrayContaining(['martia-btn', 'martia-btn--outline', 'martia-btn--lg']));
    expect(w.attributes('disabled')).toBeDefined();
    expect(w.attributes('aria-busy')).toBe('true');
  });
  it('Badge y MethodBadge comparten diseño y tonos', () => {
    expect(mount(MethodBadge, { props: { method: 'GET' } }).classes()).toContain('martia-badge--ok');
    expect(mount(MethodBadge, { props: { method: 'DELETE' } }).classes()).toContain('martia-badge--err');
    expect(mount(Badge, { props: { tone: 'warn', appearance: 'outline', size: 'sm' } }).classes()).toEqual(expect.arrayContaining(['martia-badge--warn', 'martia-badge--outline', 'martia-badge--sm']));
  });
  it('Field conecta etiqueta, ayuda y error con el control', () => {
    const w = mount(Field, { props: { label: 'Nombre', error: 'Obligatorio' }, slots: { default: (p: Record<string, string>) => h(Input, p) } });
    const input = w.find('input');
    expect(input.attributes('id')).toBe(w.find('label').attributes('for'));
    expect(input.attributes('aria-invalid')).toBe('true');
    expect(w.find(`#${input.attributes('aria-describedby')}`).text()).toBe('Obligatorio');
  });
  it('Input soporta v-model', async () => {
    const w = mount(Input, { props: { modelValue: 'a', 'onUpdate:modelValue': (v: string) => w.setProps({ modelValue: v }) } });
    await w.find('input').setValue('hola');
    expect(w.props('modelValue')).toBe('hola');
  });
  it('Switch emite el valor', async () => {
    const w = mount(Switch, { props: { label: 'En vivo' } });
    expect(w.find('input').attributes('role')).toBe('switch');
    await w.find('input').setValue(true);
    expect(w.emitted('update:modelValue')![0]).toEqual([true]);
  });
  it('Segmented: flechas mueven la selección', async () => {
    const w = mount(Segmented, { props: { modelValue: 'a', label: 'Vista', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] } });
    await w.findAll('[role=radio]')[0].trigger('keydown', { key: 'ArrowRight' });
    expect(w.emitted('update:modelValue')![0]).toEqual(['b']);
  });
  it('Tabs: flechas saltan las desactivadas y el panel sigue a la pestaña', async () => {
    const w = mount(Tabs, { attachTo: document.body, props: { modelValue: 'a', label: 'Secciones', items: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }, { id: 'c', label: 'C', disabled: true }], 'onUpdate:modelValue': (v: string) => w.setProps({ modelValue: v }) }, slots: { default: '<p>panel</p>' } });
    const tabs = w.findAll('[role=tab]');
    await tabs[0].trigger('keydown', { key: 'ArrowRight' });
    expect(w.props('modelValue')).toBe('b');
    await tabs[1].trigger('keydown', { key: 'ArrowRight' });
    expect(w.props('modelValue')).toBe('a');
    expect(w.find('[role=tabpanel]').attributes('aria-labelledby')).toContain('-t-a');
  });
  it('Pagination: ventana con elipsis y límites', async () => {
    const w = mount(Pagination, { props: { page: 5, pageCount: 20 } });
    expect(w.findAll('.martia-pages__gap').length).toBe(2);
    await w.find('[aria-label="Página siguiente"]').trigger('click');
    expect(w.emitted('update:page')![0]).toEqual([6]);
    expect(mount(Pagination, { props: { page: 1, pageCount: 3 } }).find('[aria-label="Página anterior"]').attributes('disabled')).toBeDefined();
  });
  it('Banner de error usa role=alert y emite dismiss', async () => {
    const w = mount(Banner, { props: { tone: 'err', title: 'Falló', dismissible: true } });
    expect(w.attributes('role')).toBe('alert');
    await w.find('[aria-label="Cerrar aviso"]').trigger('click');
    expect(w.emitted('dismiss')).toBeTruthy();
  });
  it('Progress y Spinner exponen ARIA', () => {
    expect(mount(Progress, { props: { label: 'Importando', value: 64 } }).find('[role=progressbar]').attributes('aria-valuenow')).toBe('64');
    expect(mount(Progress, { props: { label: 'x', indeterminate: true } }).find('[role=progressbar]').attributes('aria-valuenow')).toBeUndefined();
    expect(mount(Spinner, { props: { variant: 'ring' } }).attributes('aria-label')).toBe('Cargando');
  });
  it('Modal: abre en portal con tema, foco dentro, Escape cierra y devuelve el foco', async () => {
    const App = defineComponent({ setup() { const open = ref(false); return () => h(ThemeProvider, { theme: 'memtrace' }, () => [h('button', { id: 'op', onClick: () => (open.value = true) }, 'Abrir'),
      h(Modal, { modelValue: open.value, 'onUpdate:modelValue': (v: boolean) => (open.value = v), title: 'Eliminar', variant: 'danger' }, { default: () => 'Seguro?' })]); } });
    const w = mount(App, { attachTo: document.body });
    const trigger = w.find('#op').element as HTMLElement; trigger.focus();
    await w.find('#op').trigger('click'); await nextTick(); await nextTick();
    const dlg = document.querySelector('[role=alertdialog]') as HTMLElement;
    expect(dlg).toBeTruthy();
    expect(dlg.closest('.martia-theme-memtrace')).not.toBeNull();
    expect(dlg.contains(document.activeElement)).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick(); await nextTick();
    expect(document.querySelector('[role=alertdialog]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
  it('ThemeProvider con tema propio escribe las variables en línea', () => {
    const w = mount(ThemeProvider, { props: { theme: { light: { '--martia-accent': '#123456' }, dark: {} } as never } });
    expect(w.attributes('style')).toContain('--martia-accent');
  });
});

import { buttonClass } from '../src';
describe('buttonClass', () => {
  it('coincide con las clases de Button', () => {
    const w = mount(Button, { props: { variant: 'ghost', size: 'sm', shape: 'pill' } });
    expect(w.attributes('class')).toBe(buttonClass({ variant: 'ghost', size: 'sm', shape: 'pill' }));
    expect(buttonClass()).toBe('martia-btn');
  });
});

describe('Banner sin título y MethodBadge con métodos extra (vue)', () => {
  it('sin título no hay hueco; OPTIONS es neutro', () => {
    expect(mount(Banner, { slots: { default: 'Solo cuerpo' } }).find('.martia-banner__title').exists()).toBe(false);
    expect(mount(MethodBadge, { props: { method: 'OPTIONS' } }).classes()).toContain('martia-badge--neutral');
  });
});

describe('modo compacto y tonos nuevos', () => {
  it('ThemeProvider density="compact" añade martia-compact', () => {
    const w = mount(ThemeProvider, { props: { theme: 'memtrace', density: 'compact' } });
    expect(w.classes()).toContain('martia-compact');
    expect(mount(ThemeProvider, { props: { theme: 'memtrace' } }).classes()).not.toContain('martia-compact');
  });
  it('Badge acepta el tono highlight y Spinner el tono current', () => {
    expect(mount(Badge, { props: { tone: 'highlight' }, slots: { default: () => 'x' } }).classes()).toContain('martia-badge--highlight');
    expect(mount(Spinner, { props: { tone: 'current' } }).classes()).toContain('martia-spinner--current');
  });
});

import { SelectMenu, FilterMenu, Disclosure } from '../src';

describe('SelectMenu, FilterMenu y Disclosure', () => {
  const opts = [{ value: 'a', label: 'Alfa' }, { group: 'Más', options: [{ value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' }] }];
  it('SelectMenu abre, muestra grupos y emite al elegir', async () => {
    const w = mount(SelectMenu, { props: { modelValue: 'a', options: opts }, attrs: { 'aria-label': 'Letra' }, attachTo: document.body });
    const t = w.get('button.martia-sm__trigger');
    expect(t.text()).toBe('Alfa');
    await t.trigger('click');
    expect(document.querySelectorAll('[role="option"]').length).toBe(3);
    expect(document.querySelector('[role="option"][aria-selected="true"]')?.textContent).toContain('Alfa');
    (document.querySelectorAll('[role="option"]')[2] as HTMLElement).click();
    await nextTick();
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['c']);
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    w.unmount();
  });
  it('FilterMenu: la primera opción quita el filtro', async () => {
    const w = mount(FilterMenu, { props: { label: 'Estado', modelValue: 'ok', options: [{ value: 'ok', label: 'Correcto' }] }, attachTo: document.body });
    expect(w.get('button').attributes('aria-label')).toBe('Estado: Correcto');
    await w.get('button').trigger('click');
    (document.querySelectorAll('[role="option"]')[0] as HTMLElement).click();
    await nextTick();
    expect(w.emitted('update:modelValue')?.[0]).toEqual([undefined]);
    w.unmount();
  });
  it('Disclosure muestra su cuerpo solo abierto', async () => {
    const w = mount(Disclosure, { props: { open: false }, slots: { head: () => 'Título', default: () => 'Cuerpo' } });
    expect(w.text()).not.toContain('Cuerpo');
    await w.setProps({ open: true });
    expect(w.text()).toContain('Cuerpo');
    expect(w.get('button').attributes('aria-expanded')).toBe('true');
    await w.get('button').trigger('click');
    expect(w.emitted('toggle')).toBeTruthy();
  });
});
