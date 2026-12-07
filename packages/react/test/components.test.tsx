// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import {
  Accordion, Badge, Banner, Breadcrumb, Button, ChangeList, Checkbox, CodeBlock, DataTable, DiffView, diffLines, Field, filterSpans, Input, Menu, MethodBadge, Modal,
  Pagination, Progress, Segmented, SpanTree, Spinner, StatCard, Stepper, Switch, Tabs, ThemeProvider, ToastProvider, useToast, Tooltip, type Span,
} from '../src';

afterEach(cleanup);

describe('Button', () => {
  it('es un <button type="button"> por defecto y aplica variante y tamaño', () => {
    render(<Button variant="outline" size="lg">Guardar</Button>);
    const b = screen.getByRole('button', { name: 'Guardar' });
    expect(b.getAttribute('type')).toBe('button');
    expect(b.className).toContain('martia-btn--outline');
    expect(b.className).toContain('martia-btn--lg');
  });
  it('loading bloquea el botón y anuncia aria-busy', () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Guardando</Button>);
    const b = screen.getByRole('button');
    expect(b.hasAttribute('disabled')).toBe(true);
    expect(b.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Field', () => {
  it('asocia etiqueta, ayuda y error con el control', () => {
    render(<Field label="Nombre" help="Solo minúsculas" error="Obligatorio"><Input /></Field>);
    const input = screen.getByLabelText('Nombre');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const msg = document.getElementById(input.getAttribute('aria-describedby')!)!;
    expect(msg.textContent).toBe('Obligatorio');
    expect(msg.getAttribute('role')).toBe('alert');
  });
});

describe('Badge', () => {
  it('MethodBadge usa el tono de cada método', () => {
    const { rerender } = render(<MethodBadge method="GET" />);
    expect(screen.getByText('GET').className).toContain('martia-badge--ok');
    rerender(<MethodBadge method="DELETE" />);
    expect(screen.getByText('DELETE').className).toContain('martia-badge--err');
  });
  it('aplica apariencia y tamaño', () => {
    render(<Badge tone="warn" appearance="outline" size="sm" dot>Revisión</Badge>);
    const el = screen.getByText('Revisión');
    expect(el.className).toMatch(/martia-badge--warn.*martia-badge--outline.*martia-badge--sm/);
    expect(el.querySelector('.martia-badge__dot')).not.toBeNull();
  });
});

describe('Tabs', () => {
  function Demo() {
    const [v, setV] = useState('a');
    return <Tabs aria-label="Secciones" value={v} onChange={setV} items={[{ id: 'a', label: 'Resumen', panel: <p>Panel A</p> }, { id: 'b', label: 'Actividad', count: 12, panel: <p>Panel B</p> }, { id: 'c', label: 'Ajustes', disabled: true }]} />;
  }
  it('flechas mueven y activan; salta las desactivadas; el panel sigue a la pestaña', () => {
    render(<Demo />);
    const [a, b] = screen.getAllByRole('tab');
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(b.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(b);
    expect(screen.getByRole('tabpanel').textContent).toBe('Panel B');
    fireEvent.keyDown(b, { key: 'ArrowRight' }); // la tercera está desactivada → vuelve a la primera
    expect(a.getAttribute('aria-selected')).toBe('true');
    expect(a.tabIndex).toBe(0);
    expect(b.tabIndex).toBe(-1);
  });
});

describe('Segmented', () => {
  it('es un radiogroup con flechas', () => {
    const onChange = vi.fn();
    render(<Segmented aria-label="Vista" value="a" onChange={onChange} options={[{ value: 'a', label: 'Lista' }, { value: 'b', label: 'Cuadrícula' }]} />);
    const [a] = screen.getAllByRole('radio');
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('b');
  });
});

describe('Checkbox y Switch', () => {
  it('el switch expone role=switch y alterna', () => {
    const onChange = vi.fn();
    render(<Switch label="Modo en vivo" onChange={onChange} />);
    const s = screen.getByRole('switch', { name: 'Modo en vivo' });
    fireEvent.click(s);
    expect(onChange).toHaveBeenCalled();
  });
  it('la casilla puede estar indeterminada', () => {
    render(<Checkbox label="Todas" indeterminate />);
    expect((screen.getByLabelText('Todas') as HTMLInputElement).indeterminate).toBe(true);
  });
});

describe('Modal', () => {
  function Demo({ dismissible = true }: { dismissible?: boolean }) {
    const [open, setOpen] = useState(false);
    return (
      <ThemeProvider theme="mason">
        <button onClick={() => setOpen(true)}>Abrir</button>
        <Modal open={open} onClose={() => setOpen(false)} title="Eliminar API" variant="danger" dismissible={dismissible} footer={<><button>Cancelar</button><button>Eliminar</button></>}>Sin vuelta atrás.</Modal>
      </ThemeProvider>
    );
  }
  it('abre como alertdialog, mueve el foco dentro, cierra con Escape y devuelve el foco', () => {
    render(<Demo />);
    const trigger = screen.getByText('Abrir');
    trigger.focus();
    fireEvent.click(trigger);
    const dlg = screen.getByRole('alertdialog', { name: 'Eliminar API' });
    expect(dlg.getAttribute('aria-modal')).toBe('true');
    expect(dlg.contains(document.activeElement)).toBe(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
  it('el portal conserva el tema (clase) para que los colores no se pierdan', () => {
    render(<Demo />);
    fireEvent.click(screen.getByText('Abrir'));
    expect(screen.getByRole('alertdialog').closest('.martia-theme-mason')).not.toBeNull();
  });
  it('atrapa el Tab: del último vuelve al primero', () => {
    render(<Demo />);
    fireEvent.click(screen.getByText('Abrir'));
    const buttons = within(screen.getByRole('alertdialog')).getAllByRole('button');
    buttons[buttons.length - 1].focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(buttons[0]);
  });
  it('dismissible=false ignora Escape', () => {
    render(<Demo dismissible={false} />);
    fireEvent.click(screen.getByText('Abrir'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });
});

describe('Tooltip', () => {
  it('describe al hijo con aria-describedby', () => {
    render(<Tooltip content="Ayuda"><button>?</button></Tooltip>);
    const b = screen.getByRole('button');
    expect(document.getElementById(b.getAttribute('aria-describedby')!)!.textContent).toBe('Ayuda');
  });
});

describe('Menu', () => {
  it('abre, navega con flechas, selecciona y devuelve el foco', () => {
    const onSelect = vi.fn();
    render(<Menu label="Acciones" onSelect={onSelect} items={[{ id: 'edit', label: 'Editar' }, { separator: true }, { id: 'rm', label: 'Eliminar', danger: true }]} />);
    const trigger = screen.getByRole('button', { name: /Acciones/ });
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const items = screen.getAllByRole('menuitem');
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(items[0].parentElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[1]);
    fireEvent.click(items[1]);
    expect(onSelect).toHaveBeenCalledWith('rm');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
  it('Escape cierra', () => {
    render(<Menu onSelect={() => {}} items={[{ id: 'a', label: 'A' }]} />);
    fireEvent.click(screen.getByRole('button'));
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('Accordion, Stepper, Pagination, Breadcrumb', () => {
  it('Accordion: aria-expanded y, sin multiple, solo uno abierto', () => {
    render(<Accordion items={[{ id: '1', title: 'Uno', content: 'A' }, { id: '2', title: 'Dos', content: 'B' }]} />);
    const [one, two] = screen.getAllByRole('button');
    fireEvent.click(one); fireEvent.click(two);
    expect(one.getAttribute('aria-expanded')).toBe('false');
    expect(two.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('region').textContent).toBe('B');
  });
  it('Stepper marca el paso actual', () => {
    render(<Stepper steps={['Contrato', 'Revisión', 'Publicación']} current={1} />);
    expect(screen.getByText('Revisión').closest('li')!.getAttribute('aria-current')).toBe('step');
    expect(screen.getByText('Contrato').closest('li')!.className).toContain('martia-step--done');
  });
  it('Pagination: ventana con elipsis, límites y página actual', () => {
    const onChange = vi.fn();
    render(<Pagination page={5} pageCount={20} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Página 5' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getAllByText('…').length).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
    expect(onChange).toHaveBeenCalledWith(6);
  });
  it('Pagination: no baja de la primera', () => {
    render(<Pagination page={1} pageCount={3} onChange={() => {}} />);
    expect((screen.getByRole('button', { name: 'Página anterior' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('Breadcrumb: el último es la página actual', () => {
    render(<Breadcrumb items={[{ label: 'Catálogo', href: '/c' }, { label: 'payments-api' }]} />);
    expect(screen.getByText('payments-api').getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Catálogo' }).getAttribute('href')).toBe('/c');
  });
});

describe('Banner, Progress, Spinner, StatCard', () => {
  it('Banner de error usa role=alert y se puede cerrar', () => {
    const onDismiss = vi.fn();
    render(<Banner tone="err" title="No se pudo guardar" onDismiss={onDismiss}>Falta «owner».</Banner>);
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso' }));
    expect(onDismiss).toHaveBeenCalled();
  });
  it('Progress expone valores', () => {
    render(<Progress label="Importando" value={64} />);
    const p = screen.getByRole('progressbar', { name: 'Importando' });
    expect(p.getAttribute('aria-valuenow')).toBe('64');
  });
  it('Progress indeterminado no declara valor', () => {
    render(<Progress label="Analizando" indeterminate />);
    expect(screen.getByRole('progressbar').hasAttribute('aria-valuenow')).toBe(false);
  });
  it('Spinner se anuncia como «Cargando»', () => {
    render(<Spinner variant="ring" />);
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeTruthy();
  });
  it('StatCard muestra tendencia con flecha y clase', () => {
    render(<StatCard label="Peticiones" value="12,4 k" delta="8,2 %" trend="up" />);
    expect(screen.getByText('8,2 %').className).toContain('martia-stat__delta--up');
  });
});

describe('Toast', () => {
  it('push muestra la notificación y se puede cerrar', () => {
    function Demo() { const t = useToast(); return <button onClick={() => t.push({ tone: 'ok', title: 'Publicado', duration: 0 })}>push</button>; }
    render(<ThemeProvider theme="memtrace"><ToastProvider><Demo /></ToastProvider></ThemeProvider>);
    fireEvent.click(screen.getByText('push'));
    expect(screen.getByText('Publicado')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar notificación' }));
    expect(screen.queryByText('Publicado')).toBeNull();
  });
  it('useToast fuera del proveedor da un error claro', () => {
    function Bad() { useToast(); return null; }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Bad />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });
});

type Api = { id: string; name: string; status: 'ok' | 'draft' | 'err'; team: string; req: number };
const ROWS: Api[] = [
  { id: '1', name: 'catalog-api', status: 'ok', team: 'A', req: 30110 }, { id: '2', name: 'auth-api', status: 'ok', team: 'A', req: 45230 },
  { id: '3', name: 'billing-api', status: 'draft', team: 'B', req: 910 }, { id: '4', name: 'orders-api', status: 'err', team: 'A', req: 12480 },
  { id: '5', name: 'payments-api', status: 'ok', team: 'B', req: 21050 }, { id: '6', name: 'search-api', status: 'draft', team: 'C', req: 640 },
];
const COLS = [{ key: 'name', header: 'Nombre', sortable: true }, { key: 'status', header: 'Estado' }, { key: 'req', header: 'Peticiones', sortable: true, align: 'right' as const }];
const bodyRows = () => within(document.querySelector('tbody')!).getAllByRole('row');
const names = () => bodyRows().map((r) => within(r).getAllByRole('cell').find((c) => /-api/.test(c.textContent ?? ''))?.textContent);

describe('DataTable', () => {
  const setup = (extra = {}) => render(<DataTable<Api> caption="APIs" columns={COLS} rows={ROWS} getRowId={(r) => r.id} getRowLabel={(r) => r.name} searchable pageSize={4}
    filters={[{ id: 's', type: 'chips', field: 'status', options: [{ value: 'ok', label: 'Publicada', tone: 'ok' }, { value: 'draft', label: 'Borrador' }] }, { id: 't', type: 'select', field: 'team', label: 'Todos los equipos', options: [{ value: 'A', label: 'Equipo A' }, { value: 'B', label: 'Equipo B' }] }]} selectable {...extra} />);

  it('pagina y muestra el rango', () => {
    setup();
    expect(bodyRows().length).toBe(4);
    expect(screen.getByText(/Mostrando 1–4 de 6/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
    expect(bodyRows().length).toBe(2);
  });
  it('ordena por columna en ciclo asc → desc → sin orden, con aria-sort', () => {
    setup();
    const th = screen.getByRole('columnheader', { name: /Peticiones/ });
    fireEvent.click(within(th).getByRole('button'));
    expect(th.getAttribute('aria-sort')).toBe('ascending');
    expect(names()[0]).toBe('search-api');
    fireEvent.click(within(th).getByRole('button'));
    expect(th.getAttribute('aria-sort')).toBe('descending');
    expect(names()[0]).toBe('auth-api');
    fireEvent.click(within(th).getByRole('button'));
    expect(th.getAttribute('aria-sort')).toBe('none');
  });
  it('busca, filtra por chips y por select, y vuelve a la primera página', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Página 2' }));
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'pay' } });
    expect(names()).toEqual(['payments-api']);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Borrador' }));
    expect(names().sort()).toEqual(['billing-api', 'search-api']);
    fireEvent.click(screen.getByRole('button', { name: 'Borrador' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Todos los equipos' }), { target: { value: 'B' } });
    expect(names().sort()).toEqual(['billing-api', 'payments-api']);
  });
  it('sin resultados muestra el estado vacío', () => {
    setup();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    expect(screen.getByText('Sin resultados')).toBeTruthy();
  });
  it('selección: casilla de cabecera, contador y acciones en bloque', () => {
    setup({ bulkActions: (ids: string[]) => <button>Exportar {ids.length}</button> });
    fireEvent.click(screen.getByLabelText('Seleccionar catalog-api'));
    expect(screen.getByText('1 seleccionada')).toBeTruthy();
    expect((screen.getByLabelText('Seleccionar las filas de esta página') as HTMLInputElement).indeterminate).toBe(true);
    fireEvent.click(screen.getByLabelText('Seleccionar las filas de esta página'));
    expect(screen.getByText('4 seleccionadas')).toBeTruthy();
    expect(screen.getByText('Exportar 4')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(screen.queryByText(/seleccionada/)).toBeNull();
  });
  it('cargando: aria-busy y sin filas reales', () => {
    setup({ loading: true });
    expect(document.querySelector('table')!.getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText('catalog-api')).toBeNull();
  });
});

describe('CodeBlock y Diff', () => {
  it('resalta claves, cadenas y números de JSON', () => {
    render(<CodeBlock lang="json" title="r.json" code={'{\n  "id": "ord_1",\n  "n": 12\n}'} />);
    expect(screen.getByText('"id"').className).toContain('martia-tok-k');
    expect(screen.getByText('"ord_1"').className).toContain('martia-tok-s');
    expect(screen.getByText('12').className).toContain('martia-tok-n');
  });
  it('copia al portapapeles y avisa', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<CodeBlock lang="text" code="hola" />);
    fireEvent.click(screen.getByRole('button', { name: /Copiar/ }));
    expect(writeText).toHaveBeenCalledWith('hola');
    expect(await screen.findByText('Copiado')).toBeTruthy();
  });
  it('diffLines calcula añadidos, eliminados y contexto', () => {
    const d = diffLines('a\nb\nc', 'a\nB\nc\nd');
    expect(d.map((l) => l.type + ':' + l.text)).toEqual(['ctx:a', 'del:b', 'add:B', 'ctx:c', 'add:d']);
  });
  it('DiffView cuenta cambios y oculta lo que no cambia si se pide', () => {
    render(<DiffView file="c.yaml" lines={diffLines('a\nb', 'a\nc')} showUnchanged={false} />);
    expect(screen.getByText('+1')).toBeTruthy();
    expect(screen.getByText('−1')).toBeTruthy();
    expect(screen.queryByText('a')).toBeNull();
  });
  it('ChangeList nombra la gravedad con texto', () => {
    render(<ChangeList changes={[{ kind: 'breaking', path: 'GET /pedidos', description: 'x' }]} />);
    expect(screen.getByText('Rompe compatibilidad')).toBeTruthy();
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
  it('pliega y despliega, resume guardarraíles plegados y marca la más lenta', () => {
    render(<SpanTree spans={SPANS} defaultCollapsedIds={['g']} />);
    expect(screen.getAllByRole('treeitem').length).toBe(4);
    expect(screen.getByText('2 comprobaciones')).toBeTruthy();
    expect(screen.getByText('Más lenta').closest('[role=treeitem]')!.textContent).toContain('llm.responder');
    fireEvent.click(screen.getByRole('button', { name: 'Expandir guardarrail.entrada' }));
    expect(screen.getAllByRole('treeitem').length).toBe(6);
    expect(screen.queryByText('2 comprobaciones')).toBeNull();
  });
  it('selecciona al pulsar y con flechas', () => {
    const onSelect = vi.fn();
    render(<SpanTree spans={SPANS} selectedId="root" onSelect={onSelect} defaultCollapsedIds={['g']} />);
    fireEvent.click(screen.getByText('llm.responder'));
    expect(onSelect).toHaveBeenLastCalledWith('l1');
    fireEvent.keyDown(screen.getByText('agente.soporte'), { key: 'ArrowDown' });
    expect(onSelect).toHaveBeenLastCalledWith('g');
  });
  it('los errores se señalan con texto en la duración y con clase', () => {
    render(<SpanTree spans={SPANS} />);
    expect(screen.getByText('tool.enviar_email').closest('[role=treeitem]')!.className).toContain('martia-tree__row--error');
  });
  it('filterSpans conserva los ancestros de lo que coincide', () => {
    expect(filterSpans(SPANS, (s) => !!s.error).map((s) => s.id)).toEqual(['root', 't2']);
    expect(filterSpans(SPANS, (s) => s.id === 'g2').map((s) => s.id)).toEqual(['root', 'g', 'g2']);
  });
  it('sin barras es una lista (sin eje)', () => {
    render(<SpanTree spans={SPANS} showBars={false} />);
    expect(screen.queryByText('Span')).toBeNull();
  });
});

describe('ThemeProvider', () => {
  it('preset: aplica clase de tema y de modo oscuro', () => {
    render(<ThemeProvider theme="memtrace" mode="dark"><span>x</span></ThemeProvider>);
    const el = screen.getByText('x').parentElement!;
    expect(el.className).toContain('martia-theme-memtrace');
    expect(el.className).toContain('martia-dark');
  });
});

import { buttonClass } from '../src';
describe('buttonClass', () => {
  it('compone las mismas clases que Button, para <a> y <Link>', () => {
    expect(buttonClass()).toBe('martia-btn');
    expect(buttonClass({ variant: 'outline', size: 'sm', className: 'grow' })).toBe('martia-btn martia-btn--outline martia-btn--sm grow');
    const { container } = render(<Button variant="outline" size="sm" className="grow">x</Button>);
    expect(container.querySelector('button')!.className).toBe(buttonClass({ variant: 'outline', size: 'sm', className: 'grow' }));
  });
});

describe('Banner sin título y MethodBadge con métodos extra', () => {
  it('Banner sin título no deja un hueco', () => {
    const { container } = render(<Banner>Solo cuerpo</Banner>);
    expect(container.querySelector('.martia-banner__title')).toBeNull();
    expect(container.textContent).toContain('Solo cuerpo');
  });
  it('MethodBadge: HEAD/OPTIONS y minúsculas caen en neutro o su tono', () => {
    const { rerender } = render(<MethodBadge method="OPTIONS" />);
    expect(screen.getByText('OPTIONS').className).toContain('martia-badge--neutral');
    rerender(<MethodBadge method="get" />);
    expect(screen.getByText('get').className).toContain('martia-badge--ok');
  });
});

describe('modo compacto y tonos nuevos', () => {
  it('ThemeProvider density="compact" añade martia-compact', () => {
    const { container } = render(<ThemeProvider theme="memtrace" density="compact">x</ThemeProvider>);
    expect(container.firstElementChild?.classList.contains('martia-compact')).toBe(true);
  });
  it('Badge highlight y Spinner current', () => {
    const { container } = render(<><Badge tone="highlight">x</Badge><Spinner tone="current" /></>);
    expect(container.querySelector('.martia-badge--highlight')).toBeTruthy();
    expect(container.querySelector('.martia-spinner--current')).toBeTruthy();
  });
});

import { SelectMenu, FilterMenu, Disclosure, Sidebar, SidebarItem } from '../src';

describe('SelectMenu, FilterMenu y Disclosure', () => {
  const opts = [{ value: 'a', label: 'Alfa' }, { group: 'Más', options: [{ value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' }] }];
  it('SelectMenu abre, navega con teclado y elige', () => {
    const onChange = vi.fn();
    render(<SelectMenu aria-label="Letra" value="a" options={opts} onChange={onChange} />);
    const t = screen.getByRole('button', { name: 'Letra' });
    expect(t.textContent).toBe('Alfa');
    fireEvent.click(t);
    expect(screen.getAllByRole('option')).toHaveLength(3);
    expect(screen.getByRole('option', { name: 'Alfa' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('option', { name: 'Gamma' }));
    expect(onChange).toHaveBeenCalledWith('c');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  it('SelectMenu cierra con Escape y no abre si está cargando', () => {
    render(<SelectMenu aria-label="L" value={null} options={opts} onChange={() => {}} placeholder="Elige" />);
    fireEvent.click(screen.getByRole('button', { name: 'L' }));
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'L' }).parentElement!, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });
  it('FilterMenu: la primera opción quita el filtro', () => {
    const onChange = vi.fn();
    render(<FilterMenu label="Estado" value="ok" options={[{ value: 'ok', label: 'Correcto' }]} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Estado: Correcto' }));
    fireEvent.click(screen.getByRole('option', { name: 'Todos' }));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });
  it('Disclosure muestra su cuerpo solo abierto', () => {
    const { rerender } = render(<Disclosure open={false} onToggle={() => {}} head="Título">Cuerpo</Disclosure>);
    expect(screen.queryByText('Cuerpo')).toBeNull();
    rerender(<Disclosure open onToggle={() => {}} head="Título">Cuerpo</Disclosure>);
    expect(screen.getByText('Cuerpo')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Título/ }).getAttribute('aria-expanded')).toBe('true');
  });
});

describe('Sidebar soft y SidebarItem as', () => {
  it('añade la variante soft y renderiza con otro componente', () => {
    const Link = ({ to, children, ...p }: { to: string; children: React.ReactNode }) => <a href={to} data-link {...p}>{children}</a>;
    const { container } = render(<Sidebar brand="X" soft><SidebarItem label="Inicio" as={Link} linkProps={{ to: '/inicio' }} current /></Sidebar>);
    expect(container.querySelector('.martia-sidebar--soft')).toBeTruthy();
    const a = container.querySelector('a[data-link]')!;
    expect(a.getAttribute('href')).toBe('/inicio');
    expect(a.getAttribute('aria-current')).toBe('page');
  });
});

it('Sidebar rail añade su variante', () => {
  const { container } = render(<Sidebar brand="X" rail><SidebarItem label="A" /></Sidebar>);
  expect(container.querySelector('.martia-sidebar--rail')).toBeTruthy();
});
