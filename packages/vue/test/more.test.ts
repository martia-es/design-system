// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import { Accordion, ChangeList, CodeBlock, DataTable, DiffView, diffLines, filterSpans, Menu, SpanTree, Stepper, ThemeProvider, Toast, ToastProvider, Tooltip, useToast, Sidebar, SidebarItem, type Span } from '../src';

enableAutoUnmount(afterEach);

describe('Tooltip, Stepper, Accordion', () => {
  it('Tooltip describe al hijo', () => {
    const w = mount(Tooltip, { props: { content: 'Ayuda' }, slots: { default: () => h('button', '?') } });
    expect(w.find(`#${w.find('button').attributes('aria-describedby')}`).text()).toBe('Ayuda');
  });
  it('Stepper marca el paso actual', () => {
    const w = mount(Stepper, { props: { steps: ['Contrato', 'Revisión', 'Listo'], current: 1 } });
    const items = w.findAll('li.martia-step');
    expect(items[1].attributes('aria-current')).toBe('step');
    expect(items[0].classes()).toContain('martia-step--done');
  });
  it('Accordion: sin multiple, solo uno abierto', async () => {
    const w = mount(Accordion, { props: { items: [{ id: '1', title: 'Uno', content: 'A' }, { id: '2', title: 'Dos', content: 'B' }] } });
    const [a, b] = w.findAll('button');
    await a.trigger('click'); await b.trigger('click');
    expect(a.attributes('aria-expanded')).toBe('false');
    expect(w.find('[role=region]').text()).toBe('B');
  });
});

describe('Menu', () => {
  it('abre, navega con flechas, selecciona y devuelve el foco', async () => {
    const w = mount(Menu, { attachTo: document.body, props: { items: [{ id: 'e', label: 'Editar' }, { separator: true }, { id: 'x', label: 'Eliminar', danger: true }] } });
    const trigger = w.find('button'); (trigger.element as HTMLElement).focus();
    await trigger.trigger('click'); await nextTick(); await nextTick();
    const items = w.findAll('[role=menuitem]');
    expect(document.activeElement).toBe(items[0].element);
    await w.find('[role=menu]').trigger('keydown', { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1].element);
    await items[1].trigger('click');
    expect(w.emitted('select')![0]).toEqual(['x']);
    expect(w.find('[role=menu]').exists()).toBe(false);
    expect(document.activeElement).toBe(trigger.element);
  });
});

describe('Toast', () => {
  it('push muestra y se cierra; fuera del proveedor da error claro', async () => {
    const Demo = defineComponent({ setup() { const t = useToast(); return () => h('button', { onClick: () => t.push({ tone: 'ok', title: 'Publicado', duration: 0 }) }, 'push'); } });
    const w = mount({ render: () => h(ThemeProvider, { theme: 'memtrace' }, () => h(ToastProvider, null, () => h(Demo))) }, { attachTo: document.body });
    await w.find('button').trigger('click'); await nextTick();
    expect(document.body.textContent).toContain('Publicado');
    (document.querySelector('[aria-label="Cerrar notificación"]') as HTMLElement).click(); await nextTick();
    expect(document.body.textContent).not.toContain('Publicado');
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => mount(Demo)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
  it('Toast presentacional con rol según la gravedad', () => {
    expect(mount(Toast, { props: { tone: 'err', title: 'x' } }).attributes('role')).toBe('alert');
  });
});

describe('Sidebar', () => {
  it('colapsa y marca la página actual', async () => {
    const w = mount(Sidebar, { props: { brand: 'MemTrace', collapsible: true, collapsed: false }, slots: { default: () => h(SidebarItem, { label: 'Trazas', icon: 'list', current: true }) } });
    expect(w.find('[aria-current=page]').exists()).toBe(true);
    await w.find('[aria-label="Contraer barra lateral"]').trigger('click');
    expect(w.emitted('update:collapsed')![0]).toEqual([true]);
  });
});

type Api = { id: string; name: string; status: string; team: string; req: number };
const ROWS: Api[] = [
  { id: '1', name: 'catalog-api', status: 'ok', team: 'A', req: 30110 }, { id: '2', name: 'auth-api', status: 'ok', team: 'A', req: 45230 },
  { id: '3', name: 'billing-api', status: 'draft', team: 'B', req: 910 }, { id: '4', name: 'orders-api', status: 'err', team: 'A', req: 12480 },
  { id: '5', name: 'payments-api', status: 'ok', team: 'B', req: 21050 }, { id: '6', name: 'search-api', status: 'draft', team: 'C', req: 640 },
];
const COLS = [{ key: 'name', header: 'Nombre', sortable: true }, { key: 'status', header: 'Estado' }, { key: 'req', header: 'Peticiones', sortable: true, align: 'right' as const }];
const mk = (extra = {}) => mount(DataTable, { props: { caption: 'APIs', columns: COLS, rows: ROWS, rowLabel: (r: Api) => r.name, searchable: true, selectable: true, pageSize: 4,
  filters: [{ id: 's', type: 'chips', field: 'status', options: [{ value: 'ok', label: 'Publicada', tone: 'ok' }, { value: 'draft', label: 'Borrador' }] }, { id: 't', type: 'select', field: 'team', label: 'Todos los equipos', options: [{ value: 'A', label: 'Equipo A' }, { value: 'B', label: 'Equipo B' }] }], ...extra },
  slots: { bulk: ({ ids }: { ids: string[] }) => h('button', `Exportar ${ids.length}`) } });
const names = (w: ReturnType<typeof mk>) => w.findAll('tbody tr').map((r) => r.findAll('td').map((c) => c.text()).find((t) => /-api/.test(t)));

describe('DataTable', () => {
  it('pagina y muestra el rango', async () => {
    const w = mk();
    expect(w.findAll('tbody tr').length).toBe(4);
    expect(w.text()).toContain('Mostrando 1–4 de 6');
    await w.find('[aria-label="Página 2"]').trigger('click');
    expect(w.findAll('tbody tr').length).toBe(2);
  });
  it('ordena en ciclo asc → desc → sin orden con aria-sort', async () => {
    const w = mk(); const th = w.findAll('th')[3];
    await th.find('button').trigger('click');
    expect(th.attributes('aria-sort')).toBe('ascending'); expect(names(w)[0]).toBe('search-api');
    await th.find('button').trigger('click');
    expect(th.attributes('aria-sort')).toBe('descending'); expect(names(w)[0]).toBe('auth-api');
    await th.find('button').trigger('click');
    expect(th.attributes('aria-sort')).toBe('none');
  });
  it('busca y filtra por chips y por select', async () => {
    const w = mk();
    await w.find('input[type=search]').setValue('pay');
    expect(names(w)).toEqual(['payments-api']);
    await w.find('input[type=search]').setValue('');
    await w.findAll('.martia-filter')[1].trigger('click');
    expect(names(w).sort()).toEqual(['billing-api', 'search-api']);
    await w.findAll('.martia-filter')[1].trigger('click');
    await w.find('select').setValue('B');
    expect(names(w).sort()).toEqual(['billing-api', 'payments-api']);
  });
  it('sin resultados muestra el estado vacío', async () => {
    const w = mk(); await w.find('input[type=search]').setValue('zzz');
    expect(w.text()).toContain('Sin resultados');
  });
  it('selección: contador, acciones en bloque y v-model', async () => {
    const w = mk();
    await w.find('[aria-label="Seleccionar catalog-api"]').setValue(true);
    expect(w.text()).toContain('1 seleccionada');
    await w.find('[aria-label="Seleccionar las filas de esta página"]').setValue(true);
    expect(w.text()).toContain('Exportar 4');
    expect(w.emitted('update:selection')!.at(-1)).toEqual([['1', '2', '3', '4']]);
    await w.findAll('button').find((b) => b.text() === 'Limpiar')!.trigger('click');
    expect(w.text()).not.toContain('seleccionada');
  });
  it('cargando: aria-busy y sin filas reales', () => {
    const w = mk({ loading: true });
    expect(w.find('table').attributes('aria-busy')).toBe('true');
    expect(w.text()).not.toContain('catalog-api');
  });
  it('slots de celda personalizan el contenido', () => {
    const w = mount(DataTable, { props: { caption: 'x', columns: COLS, rows: ROWS }, slots: { 'cell-status': ({ row }: { row: Api }) => h('em', row.status.toUpperCase()) } });
    expect(w.find('em').text()).toBe('OK');
  });
});

describe('CodeBlock, Diff, ChangeList', () => {
  it('resalta JSON y copia', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined); Object.assign(navigator, { clipboard: { writeText } });
    const w = mount(CodeBlock, { props: { lang: 'json', title: 'r.json', code: '{\n  "id": "ord_1",\n  "n": 12\n}' } });
    expect(w.findAll('span').find((s) => s.text() === '"id"')!.classes()).toContain('martia-tok-k');
    expect(w.findAll('span').find((s) => s.text() === '12')!.classes()).toContain('martia-tok-n');
    await w.find('.martia-copy').trigger('click'); await nextTick();
    expect(writeText).toHaveBeenCalled();
  });
  it('diffLines y DiffView', () => {
    expect(diffLines('a\nb\nc', 'a\nB\nc\nd').map((l) => l.type + ':' + l.text)).toEqual(['ctx:a', 'del:b', 'add:B', 'ctx:c', 'add:d']);
    const w = mount(DiffView, { props: { file: 'c.yaml', lines: diffLines('a\nb', 'a\nc'), showUnchanged: false } });
    expect(w.text()).toContain('+1'); expect(w.text()).toContain('−1'); expect(w.text()).not.toMatch(/\ba\b/);
  });
  it('ChangeList nombra la gravedad con texto', () => {
    expect(mount(ChangeList, { props: { changes: [{ kind: 'breaking', path: 'GET /x', description: 'd' }] } }).text()).toContain('Rompe compatibilidad');
  });
});

const SPANS: Span[] = [
  { id: 'root', parentId: null, name: 'agente.soporte', kind: 'agent', start: 0, duration: 4800 },
  { id: 'g', parentId: 'root', name: 'guardarrail.entrada', kind: 'guardrail', start: 0, duration: 140 },
  { id: 'g1', parentId: 'g', name: 'check.datos', kind: 'guardrail', start: 10, duration: 50 },
  { id: 'g2', parentId: 'g', name: 'check.toxicidad', kind: 'guardrail', start: 60, duration: 50 },
  { id: 'l1', parentId: 'root', name: 'llm.responder', kind: 'llm', start: 2900, duration: 1600 },
  { id: 't2', parentId: 'root', name: 'tool.enviar_email', kind: 'tool', start: 4520, duration: 280, error: true },
];
describe('SpanTree', () => {
  it('pliega/despliega, resume guardarraíles y marca la más lenta', async () => {
    const w = mount(SpanTree, { props: { spans: SPANS, defaultCollapsedIds: ['g'] } });
    expect(w.findAll('[role=treeitem]').length).toBe(4);
    expect(w.text()).toContain('2 comprobaciones');
    expect(w.findAll('[role=treeitem]').find((r) => r.text().includes('Más lenta'))!.text()).toContain('llm.responder');
    await w.find('[aria-label="Expandir guardarrail.entrada"]').trigger('click');
    expect(w.findAll('[role=treeitem]').length).toBe(6);
  });
  it('emite select al pulsar y con flechas; marca errores', async () => {
    const w = mount(SpanTree, { props: { spans: SPANS, selectedId: 'root', defaultCollapsedIds: ['g'] } });
    await w.findAll('.martia-tree__label')[2].trigger('click');
    expect(w.emitted('select')!.at(-1)).toEqual(['l1']);
    await w.findAll('.martia-tree__label')[0].trigger('keydown', { key: 'ArrowDown' });
    expect(w.emitted('select')!.at(-1)).toEqual(['g']);
    expect(w.findAll('[role=treeitem]').find((r) => r.text().includes('enviar_email'))!.classes()).toContain('martia-tree__row--error');
  });
  it('filterSpans conserva ancestros; sin barras no hay eje', () => {
    expect(filterSpans(SPANS, (s) => !!s.error).map((s) => s.id)).toEqual(['root', 't2']);
    expect(mount(SpanTree, { props: { spans: SPANS, showBars: false } }).text()).not.toContain('Duración');
  });
});

import { AvatarGroup, Radio } from '../src';
describe('Radio y AvatarGroup', () => {
  it('Radio emite su valor', async () => {
    const w = mount(Radio, { props: { value: 'prod', label: 'Producción', modelValue: 'dev' } });
    await w.find('input').setValue(true);
    expect(w.emitted('update:modelValue')![0]).toEqual(['prod']);
  });
  it('AvatarGroup resume el exceso', () => {
    const w = mount(AvatarGroup, { props: { names: ['Ana P', 'Beto R', 'Carla G', 'Dani S', 'Eva M', 'Fer P'] } });
    expect(w.text()).toContain('+2');
    expect(w.attributes('aria-label')).toContain('Eva M');
  });
});
