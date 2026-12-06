import { useState, type ReactNode } from 'react';
import {
  Accordion, Avatar, AvatarGroup, Badge, Banner, BannerAction, Breadcrumb, Button, ChangeList, Checkbox, CodeBlock, DataTable, DiffView, diffLines, Dropzone, EmptyState, Field, filterSpans,
  Icon, IconButton, Input, Menu, MethodBadge, Modal, Pagination, Progress, Radio, Segmented, Select, Sidebar, SidebarGroup, SidebarItem, Skeleton, Span, SpanInspector, SpanLegend, SpanTree,
  Spinner, StatCard, Stepper, Switch, Tabs, Textarea, ThemeProvider, ToastProvider, Toast, Tooltip, createTheme, useToast, type Column, type HttpMethod,
} from '@martia_es/react';

const q = new URLSearchParams(location.search);
const ALL = q.get('only');

const SPANS: Span[] = [
  { id: 'root', parentId: null, name: 'agente.soporte', kind: 'agent', start: 0, duration: 4800 },
  { id: 'g', parentId: 'root', name: 'guardarrail.entrada', kind: 'guardrail', start: 0, duration: 140 },
  { id: 'g1', parentId: 'g', name: 'check.datos_personales', kind: 'guardrail', start: 10, duration: 50 },
  { id: 'g2', parentId: 'g', name: 'check.toxicidad', kind: 'guardrail', start: 60, duration: 50 },
  { id: 'l1', parentId: 'root', name: 'llm.planificar', kind: 'llm', start: 160, duration: 1100, subtitle: 'modelo-a · 0,004 $' },
  { id: 't1', parentId: 'root', name: 'tool.buscar_pedido', kind: 'tool', start: 1300, duration: 900, subtitle: 'buscar_pedido' },
  { id: 't1a', parentId: 't1', name: 'http.get /pedidos/{id}', kind: 'chain', start: 1320, duration: 850 },
  { id: 'r1', parentId: 'root', name: 'retriever.base_conocimiento', kind: 'retriever', start: 2250, duration: 600, subtitle: '4 documentos' },
  { id: 'l2', parentId: 'root', name: 'llm.responder', kind: 'llm', start: 2900, duration: 1600, subtitle: 'modelo-a · 0,011 $' },
  { id: 't2', parentId: 'root', name: 'tool.enviar_email', kind: 'tool', start: 4520, duration: 280, subtitle: 'enviar_email', error: true },
];

type Api = { id: string; name: string; desc: string; status: 'ok' | 'draft' | 'review' | 'err'; team: string; req: number };
const APIS: Api[] = [
  { id: '1', name: 'catalog-api', desc: 'Fichas de producto', status: 'ok', team: 'Equipo A', req: 30110 }, { id: '2', name: 'auth-api', desc: 'Autenticación y sesiones', status: 'ok', team: 'Equipo A', req: 45230 },
  { id: '3', name: 'billing-api', desc: 'Facturación', status: 'draft', team: 'Equipo B', req: 910 }, { id: '4', name: 'orders-api', desc: 'Pedidos y devoluciones', status: 'err', team: 'Equipo A', req: 12480 },
  { id: '5', name: 'payments-api', desc: 'Pasarela de pagos', status: 'review', team: 'Equipo B', req: 21050 }, { id: '6', name: 'search-api', desc: 'Búsqueda', status: 'ok', team: 'Equipo C', req: 640 },
];
const STATUS = { ok: ['Publicada', 'ok'], draft: ['Borrador', 'neutral'], review: ['En revisión', 'warn'], err: ['Con error', 'err'] } as const;
const COLS: Column<Api>[] = [
  { key: 'name', header: 'Nombre', sortable: true, render: (r) => <><span className="martia-table__title">{r.name}</span><span className="martia-table__sub">{r.desc}</span></> },
  { key: 'status', header: 'Estado', render: (r) => <Badge tone={STATUS[r.status][1]} dot>{STATUS[r.status][0]}</Badge> },
  { key: 'team', header: 'Responsable', sortable: true, render: (r) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap' }}><Avatar name={r.team.replace('Equipo ', 'E')} decorative />{r.team}</span> },
  { key: 'req', header: 'Peticiones', sortable: true, align: 'right', render: (r) => r.req.toLocaleString('es') },
];

const Sec = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (ALL && ALL !== id ? null : (
  <section id={id} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}><h2 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{title}</h2>{children}</section>));
const Row = ({ children, gap = 16 }: { children: ReactNode; gap?: number }) => <div style={{ display: 'flex', flexWrap: 'wrap', gap, alignItems: 'center' }}>{children}</div>;

function Content() {
  const [tab, setTab] = useState('res');
  const [seg, setSeg] = useState('all');
  const [modal, setModal] = useState<null | 'ok' | 'danger'>(q.get('modal') as never);
  const [coll, setColl] = useState(false);
  const [side, setSide] = useState('catalogo');
  const [open, setOpen] = useState(true);
  const [sel, setSel] = useState('l2');
  const [page, setPage] = useState(3);
  const [step, setStep] = useState(1);
  const [filter, setFilter] = useState<'all' | 'error'>('all');
  const toast = useToast();
  const spans = filter === 'error' ? filterSpans(SPANS, (s) => !!s.error) : SPANS;
  const cur = SPANS.find((s) => s.id === sel)!;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 48, padding: 40, maxWidth: 1000, margin: '0 auto' }}>
      <Sec id="button" title="Button">
        <Row><Button>Primario</Button><Button variant="soft">Suave</Button><Button variant="outline">Contorno</Button><Button variant="ghost">Texto</Button><Button variant="danger">Eliminar</Button><Button loading>Guardando</Button><Button disabled>Desactivado</Button></Row>
        <Row><Button size="sm">Pequeño</Button><Button size="lg">Grande</Button><Button leadingIcon={<Icon name="plus" />}>Nueva API</Button><Button variant="outline" trailingIcon={<Icon name="arrowR" />}>Continuar</Button><Button shape="pill">Píldora</Button><IconButton aria-label="Más" icon="dots" /></Row>
      </Sec>
      <Sec id="badge" title="Badge">
        <Row>{(['neutral', 'accent', 'ok', 'warn', 'err'] as const).map((t) => <Badge key={t} tone={t} dot>{t}</Badge>)}</Row>
        <Row>{(['neutral', 'accent', 'ok', 'warn', 'err'] as const).map((t) => <Badge key={t} tone={t} dot appearance="outline">{t}</Badge>)}</Row>
        <Row>{(['neutral', 'accent', 'ok', 'warn', 'err'] as const).map((t) => <Badge key={t} tone={t} appearance="solid">{t}</Badge>)}</Row>
        <Row>{(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as HttpMethod[]).map((m) => <MethodBadge key={m} method={m} />)}</Row>
      </Sec>
      <Sec id="forms" title="Formularios">
        <Row gap={24}>
          <div style={{ width: 280 }}><Field label="Nombre de la API" help="Solo minúsculas y guiones."><Input placeholder="orders-api" /></Field></div>
          <div style={{ width: 280 }}><Field label="Con error" error="Este nombre ya existe."><Input defaultValue="orders" /></Field></div>
          <div style={{ width: 240 }}><Field label="Equipo"><Select placeholder="Elige un equipo" options={[{ value: 'a', label: 'Equipo A' }, { value: 'b', label: 'Equipo B' }]} /></Field></div>
          <div style={{ width: 280 }}><Field label="Descripción"><Textarea placeholder="Para qué sirve" /></Field></div>
        </Row>
        <Row gap={40}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}><Checkbox label="Notificarme por correo" description="Recibirás un aviso al cambiar." defaultChecked /><Checkbox label="Incluir borradores" /></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}><Radio name="e" label="Producción" defaultChecked /><Radio name="e" label="Preproducción" /></div>
          <div style={{ width: 320 }}><Switch label="Modo en vivo" description="Actualiza cada pocos segundos." defaultChecked /></div>
        </Row>
        <Row><Segmented aria-label="Vista" value={seg} onChange={setSeg} options={[{ value: 'all', label: 'Todas' }, { value: 'pub', label: 'Publicadas' }, { value: 'dr', label: 'Borradores' }]} /></Row>
        <div style={{ maxWidth: 560 }}><Dropzone hint="OpenAPI en YAML o JSON, hasta 5 MB." /></div>
      </Sec>
      <Sec id="cards" title="Card, KPI y avatar">
        <Row gap={16}><StatCard label="Peticiones" value="12,4 k" delta="8,2 %" trend="up" /><StatCard label="Latencia p95" value="380 ms" delta="3,1 %" trend="down" /><StatCard label="Errores" value="0,8 %" delta="0,0 %" /></Row>
        <Row><Avatar name="Equipo A" size="sm" /><Avatar name="Equipo B" /><Avatar name="Equipo C" size="lg" shape="round" /><AvatarGroup names={['Ana Pérez', 'Beto Ruiz', 'Carla Gil', 'Dani Sol', 'Eva Mar', 'Fer Paz']} /></Row>
      </Sec>
      <Sec id="table" title="DataTable">
        <DataTable<Api> caption="Catálogo de APIs" columns={COLS} rows={APIS} getRowId={(r) => r.id} getRowLabel={(r) => r.name} searchable searchPlaceholder="Buscar por nombre o equipo" selectable pageSize={4}
          filters={[{ id: 'st', type: 'chips', field: 'status', options: [{ value: 'ok', label: 'Publicada', tone: 'ok' }, { value: 'draft', label: 'Borrador' }, { value: 'review', label: 'En revisión', tone: 'warn' }, { value: 'err', label: 'Con error', tone: 'err' }] }, { id: 'tm', type: 'select', field: 'team', label: 'Todos los equipos', options: [{ value: 'Equipo A', label: 'Equipo A' }, { value: 'Equipo B', label: 'Equipo B' }] }]}
          rowActions={(r) => <IconButton aria-label={`Acciones de ${r.name}`} icon="dots" size="sm" />} bulkActions={() => <Button size="sm" variant="outline">Exportar</Button>} />
      </Sec>
      <Sec id="feedback" title="Banner, spinner, progreso, toast, tooltip, empty">
        <Banner tone="warn" title="Versión obsoleta" actions={<><BannerAction>Ver detalles</BannerAction><BannerAction muted>Descartar</BannerAction></>} onDismiss={() => {}}>La versión 1 de search-api dejará de funcionar el mes que viene.</Banner>
        <Row><Banner tone="info" appearance="tinted" title="Despliegue programado">Se aplicará en el siguiente despliegue.</Banner><Banner tone="err" title="No se pudo guardar">Falta el campo «owner».</Banner></Row>
        <Row gap={40}><Spinner label="Cargando trazas" /><Spinner variant="ring" /><Spinner variant="dots" /><Spinner size="sm" /><Spinner size="lg" /></Row>
        <Row gap={32}><div style={{ width: 360 }}><Progress label="Importando contrato" value={64} /></div><div style={{ width: 360 }}><Progress label="Analizando" indeterminate /></div></Row>
        <Row gap={24}><Skeleton width={200} /><Skeleton width={120} height={44} variant="block" /><Skeleton width={44} height={44} variant="circle" /></Row>
        <Row><Toast tone="ok" title="Contrato publicado" body="La versión 2.1 ya está disponible." action={{ label: 'Ver versión', onClick: () => {} }} onClose={() => {}} /><Button variant="outline" onClick={() => toast.push({ tone: 'ok', title: 'Guardado', body: 'Se aplicó el cambio.' })}>Lanzar toast</Button>
          <div style={{ padding: '56px 24px 0' }}><Tooltip content="Solo las versiones publicadas son visibles." open><Button variant="outline" leadingIcon={<Icon name="info" />}>Ayuda</Button></Tooltip></div></Row>
        <Row><div style={{ flex: '1 1 420px' }}><EmptyState title="Aún no hay APIs" actions={<><Button variant="outline">Importar</Button><Button leadingIcon={<Icon name="plus" />}>Nueva API</Button></>}>Importa un contrato OpenAPI o crea una API desde cero.</EmptyState></div></Row>
        <Row><Button onClick={() => setModal('ok')}>Abrir modal</Button><Button variant="danger" onClick={() => setModal('danger')}>Abrir peligro</Button></Row>
        <Modal open={modal === 'ok'} onClose={() => setModal(null)} title="Publicar versión" footer={<><Button variant="outline" onClick={() => setModal(null)}>Cancelar</Button><Button onClick={() => setModal(null)}>Publicar</Button></>}>La versión 2.1 será visible para todo el catálogo y su contrato no podrá editarse.</Modal>
        <Modal open={modal === 'danger'} onClose={() => setModal(null)} size="sm" variant="danger" title="Eliminar la API" footer={<><Button variant="outline" onClick={() => setModal(null)}>Cancelar</Button><Button variant="danger" onClick={() => setModal(null)}>Eliminar</Button></>}>Se eliminará orders-api y todas sus versiones. Esta acción no se puede deshacer.</Modal>
      </Sec>
      <Sec id="nav" title="Navegación">
        <Tabs aria-label="Secciones" value={tab} onChange={setTab} items={[{ id: 'res', label: 'Resumen' }, { id: 'act', label: 'Actividad', count: 12 }, { id: 'aj', label: 'Ajustes' }]} />
        <Tabs aria-label="Pastilla" variant="pill" value={tab} onChange={setTab} items={[{ id: 'res', label: 'Resumen' }, { id: 'act', label: 'Actividad', count: 12 }, { id: 'aj', label: 'Ajustes' }]} />
        <Row gap={32}><Breadcrumb items={[{ label: 'Catálogo', href: '#' }, { label: 'Pagos', href: '#' }, { label: 'payments-api' }]} /><Pagination page={page} pageCount={10} onChange={setPage} /></Row>
        <div style={{ maxWidth: 680 }}><Stepper steps={['Contrato', 'Revisión', 'Publicación', 'Listo']} current={step} /><div style={{ marginTop: 16 }}><Button size="sm" variant="outline" onClick={() => setStep((s) => (s + 1) % 4)}>Siguiente paso</Button></div></div>
        <div style={{ minHeight: 330 }}><Menu label="Acciones" onSelect={() => {}} items={[{ id: 'e', label: 'Editar', icon: 'edit', hint: 'Ctrl E' }, { id: 'd', label: 'Duplicar', icon: 'copy', hint: 'Ctrl D' }, { id: 'm', label: 'Mover a…', icon: 'folder' }, { separator: true }, { id: 'a', label: 'Archivar', icon: 'archive' }, { id: 'x', label: 'Eliminar', icon: 'trash', danger: true }]} /></div>
        <div style={{ maxWidth: 720 }}><Accordion defaultOpen={['1']} items={[{ id: '1', title: '¿Cómo se versionan los contratos?', content: 'Cada publicación crea una versión inmutable.' }, { id: '2', title: '¿Quién puede publicar?', content: 'Los miembros del equipo responsable.' }]} /></div>
      </Sec>
      <Sec id="sidebar" title="Sidebar">
        <div style={{ display: 'flex', gap: 16, height: 560 }}>
          <Sidebar brand="Mason" collapsed={coll} onCollapsedChange={setColl} footer={<><Avatar name="Marta F" decorative /><span className="martia-sidebar__foot-name" style={{ flex: 1 }}>Marta F.</span></>}>
            <SidebarItem icon="home" label="Inicio" current={side === 'inicio'} onClick={() => setSide('inicio')} />
            <SidebarItem icon="grid" label="Catálogo" count={14} current={side === 'catalogo'} onClick={() => setSide('catalogo')} />
            <SidebarItem icon="list" label="Trazas" expanded={open} onClick={() => setOpen(!open)} />
            {open && <><SidebarItem sub label="Todas las trazas" count={128} current={side === 'todas'} onClick={() => setSide('todas')} /><SidebarItem sub label="Con errores" count={3} current={side === 'err'} onClick={() => setSide('err')} /></>}
            <SidebarItem icon="agent" label="Agentes" count={6} current={side === 'ag'} onClick={() => setSide('ag')} />
            <SidebarGroup label="Administración" />
            <SidebarItem icon="users" label="Equipos" /><SidebarItem icon="gear" label="Ajustes" />
          </Sidebar>
        </div>
      </Sec>
      <Sec id="trazas" title="Árbol de trazas">
        <Row gap={8}><Button size="sm" variant={filter === 'all' ? 'soft' : 'outline'} onClick={() => setFilter('all')}>Todos</Button><Button size="sm" variant={filter === 'error' ? 'soft' : 'outline'} onClick={() => setFilter('error')}>Errores</Button></Row>
        <SpanTree spans={spans} selectedId={sel} onSelect={setSel} defaultCollapsedIds={['g']} />
        <SpanLegend />
        <SpanInspector span={cur} total={4800} rows={[['Modelo', cur.kind === 'llm' ? 'modelo-a' : '—']]} />
      </Sec>
      <Sec id="code" title="Código y diff">
        <CodeBlock lang="json" title="respuesta.json" code={'{\n  "id": "ord_8421",\n  "estado": "publicada",\n  "peticiones": 12480,\n  "activa": true\n}'} />
        <CodeBlock lang="yaml" title="contrato.yaml" code={'# contrato de orders-api\nname: orders-api\nversion: 2.1\npaths:\n  /pedidos:\n    get:\n      summary: Lista pedidos'} />
        <DiffView file="contrato.yaml" lines={diffLines('paths:\n  /pedidos:\n    get: listar\n    parameters:\n      responses:\n        200: ok', 'paths:\n  /pedidos:\n    get: listarPedidos\n    parameters:\n      - name: estado\n      responses:\n        200: lista paginada')} />
        <ChangeList changes={[{ kind: 'breaking', path: 'GET /pedidos', description: 'El parámetro «estado» pasa a ser obligatorio.' }, { kind: 'added', path: 'GET /pedidos/{id}/eventos', description: 'Nuevo endpoint de eventos.' }, { kind: 'removed', path: 'DELETE /pedidos/{id}', description: 'Sustituido por el estado «cancelado».' }]} />
      </Sec>
    </div>
  );
}

export function App() {
  const themeName = q.get('theme') ?? 'mason';
  const dark = q.get('mode') === 'dark';
  const theme = themeName === 'custom' ? createTheme({ accent: q.get('accent') ?? '#2563eb', tint: '#5b6475', highlight: '#f59e0b', radius: 8 }) : (themeName as 'mason' | 'memtrace');
  return (
    <ThemeProvider theme={theme} mode={dark ? 'dark' : 'light'} style={{ minHeight: '100vh', background: 'var(--martia-bg)' }}>
      <ToastProvider><Content /></ToastProvider>
    </ThemeProvider>
  );
}
