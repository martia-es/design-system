import { useMemo, useState, type ReactNode } from 'react';
import { cx } from './utils';
import { Icon } from './icons';
import { Button, IconButton, type Size3 } from './actions';
import { Input, Select } from './forms';
import { EmptyState, Skeleton } from './feedback';
import { Pagination } from './navigation';

/* ---------- Badge ---------- */
export type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'err' | 'highlight';
export interface BadgeProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children' | 'className'> {
  tone?: Tone;
  /** `soft`: fondo tenue. `outline`: texto neutro, color solo en el punto. `solid`: relleno. */
  appearance?: 'soft' | 'outline' | 'solid';
  size?: Size3;
  dot?: boolean;
  className?: string;
  children: ReactNode;
}
export function Badge({ tone = 'neutral', appearance = 'soft', size = 'md', dot = false, className, children, ...rest }: BadgeProps) {
  return (
    <span {...rest} className={cx('martia-badge', `martia-badge--${tone}`, appearance !== 'soft' && `martia-badge--${appearance}`, size !== 'md' && `martia-badge--${size}`, className)}>
      {dot && <span className="martia-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
const METHOD_TONE: Record<string, Tone> = { GET: 'ok', POST: 'accent', PUT: 'warn', PATCH: 'neutral', DELETE: 'err' };
/** Método HTTP: es un Badge con el tono que le corresponde. */
/** Los métodos fuera de los cinco habituales (HEAD, OPTIONS…) salen en tono neutro. */
export function MethodBadge({ method, ...rest }: { method: HttpMethod | (string & {}) } & Omit<BadgeProps, 'tone' | 'children'>) {
  return <Badge tone={METHOD_TONE[method.toUpperCase()] ?? 'neutral'} dot {...rest}>{method}</Badge>;
}

/* ---------- Card · StatCard ---------- */
export function Card({ flush, className, children, ...rest }: { flush?: boolean; className?: string; children?: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('martia-card', flush && 'martia-card--flush', className)} {...rest}>{children}</div>;
}

export interface StatCardProps { label: string; value: ReactNode; delta?: string; trend?: 'up' | 'down' | 'flat'; className?: string }
/** Métrica con su tendencia. La flecha acompaña al color: no depende solo de él. */
export function StatCard({ label, value, delta, trend = 'flat', className }: StatCardProps) {
  return (
    <Card className={cx('martia-stat', className)}>
      <span className="martia-stat__label">{label}</span>
      <span className="martia-stat__value">{value}</span>
      {delta && (
        <span className={cx('martia-stat__delta', trend !== 'flat' && `martia-stat__delta--${trend}`)}>
          <Icon name={trend === 'up' ? 'arrowUp' : trend === 'down' ? 'arrowDown' : 'arrowR'} size={12} strokeWidth={2.2} />
          {delta}
        </span>
      )}
    </Card>
  );
}

/* ---------- Avatar ---------- */
export interface AvatarProps { name: string; size?: Size3; shape?: 'square' | 'round'; decorative?: boolean }
const initials = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
export function Avatar({ name, size = 'md', shape = 'square', decorative }: AvatarProps) {
  return <span className={cx('martia-avatar', size !== 'md' && `martia-avatar--${size}`, shape === 'round' && 'martia-avatar--round')} role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : name} aria-hidden={decorative || undefined}>{initials(name)}</span>;
}
export function AvatarGroup({ names, max = 4, size = 'md', shape = 'round' }: { names: string[]; max?: number; size?: Size3; shape?: 'square' | 'round' }) {
  const shown = names.slice(0, max), extra = names.length - shown.length;
  return (
    <span className="martia-avatars" role="group" aria-label={names.join(', ')}>
      {shown.map((n) => <Avatar key={n} name={n} size={size} shape={shape} />)}
      {extra > 0 && <span className={cx('martia-avatar', size !== 'md' && `martia-avatar--${size}`, shape === 'round' && 'martia-avatar--round')} aria-hidden="true">+{extra}</span>}
    </span>
  );
}

/* ---------- DataTable ---------- */
export interface Column<T> {
  key: string;
  header: ReactNode;
  sortable?: boolean;
  align?: 'left' | 'right';
  /** Celda personalizada. Por defecto muestra `row[key]`. */
  render?: (row: T) => ReactNode;
  /** Valor para ordenar y buscar. Por defecto `row[key]`. */
  value?: (row: T) => string | number;
}
export interface TableFilter {
  id: string;
  type: 'chips' | 'select';
  /** Campo de la fila que se compara con el valor de la opción. */
  field: string;
  label?: string;
  options: { value: string; label: string; tone?: Tone }[];
}
export interface DataTableProps<T> {
  /** Nombre accesible de la tabla. */
  caption: string;
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  getRowLabel?: (row: T) => string;
  density?: 'comfortable' | 'compact';
  selectable?: boolean;
  selection?: string[];
  onSelectionChange?: (ids: string[]) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  filters?: TableFilter[];
  pageSize?: number;
  loading?: boolean;
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
  emptyTitle?: string;
  emptyBody?: ReactNode;
  bulkActions?: (ids: string[]) => ReactNode;
  rowActions?: (row: T) => ReactNode;
}

type Row = Record<string, unknown>;
const raw = (row: unknown, key: string) => (row as Row)[key];

/** Tabla completa: búsqueda, filtros, orden, selección con acciones en bloque, paginación y estados vacío/cargando. */
export function DataTable<T>({
  caption, columns, rows, getRowId, getRowLabel, density = 'comfortable', selectable, selection, onSelectionChange, searchable, searchPlaceholder = 'Buscar',
  filters = [], pageSize = 10, loading, defaultSort, emptyTitle = 'Sin resultados', emptyBody = 'Prueba con otro término o quita los filtros.', bulkActions, rowActions,
}: DataTableProps<T>) {
  const [sort, setSort] = useState(defaultSort ?? null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [chips, setChips] = useState<Record<string, string[]>>({});
  const [selects, setSelects] = useState<Record<string, string>>({});
  const [innerSel, setInnerSel] = useState<string[]>([]);
  const selected = selection ?? innerSel;
  const setSelected = (ids: string[]) => { setInnerSel(ids); onSelectionChange?.(ids); };

  const processed = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (q && !columns.some((c) => String(c.value ? c.value(r) : raw(r, c.key) ?? '').toLowerCase().includes(q))) return false;
      return filters.every((f) => {
        const v = String(raw(r, f.field));
        if (f.type === 'chips') { const on = chips[f.id] ?? []; return !on.length || on.includes(v); }
        const s = selects[f.id]; return !s || s === v;
      });
    });
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      const val = (r: T) => (col?.value ? col.value(r) : (raw(r, sort.key) as string | number));
      out = [...out].sort((a, b) => {
        const x = val(a), y = val(b);
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es');
        return sort.dir === 'asc' ? c : -c;
      });
    }
    return out;
  }, [rows, columns, filters, query, chips, selects, sort]);

  const pages = Math.max(1, Math.ceil(processed.length / pageSize));
  const cur = Math.min(page, pages);
  const visible = processed.slice((cur - 1) * pageSize, cur * pageSize);
  const ids = visible.map(getRowId);
  const allOn = ids.length > 0 && ids.every((i) => selected.includes(i));
  const someOn = ids.some((i) => selected.includes(i));
  const reset = () => setPage(1);
  const cycle = (key: string) => { setSort((s) => (s?.key !== key ? { key, dir: 'asc' } : s.dir === 'asc' ? { key, dir: 'desc' } : null)); };
  const label = (r: T) => (getRowLabel ? getRowLabel(r) : getRowId(r));
  const colCount = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0);
  const hasToolbar = searchable || filters.length > 0;

  return (
    <div className="martia-card martia-card--flush">
      {hasToolbar && (
        <div className="martia-table__toolbar">
          {searchable && <div style={{ flex: '1 1 260px', maxWidth: 340 }}><Input icon="search" type="search" aria-label={searchPlaceholder} placeholder={searchPlaceholder} value={query} onChange={(e) => { setQuery(e.target.value); reset(); }} /></div>}
          {filters.map((f) => f.type === 'chips' ? (
            <div key={f.id} role="group" aria-label={f.label ?? f.id} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {f.options.map((o) => {
                const on = (chips[f.id] ?? []).includes(o.value);
                return (
                  <button key={o.value} type="button" className="martia-filter" aria-pressed={on} onClick={() => { setChips((c) => ({ ...c, [f.id]: on ? (c[f.id] ?? []).filter((x) => x !== o.value) : [...(c[f.id] ?? []), o.value] })); reset(); }}>
                    <span className="martia-badge__dot" aria-hidden="true" style={{ background: `var(--martia-${!o.tone || o.tone === 'neutral' ? 'muted' : o.tone})` }} />
                    {o.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div key={f.id} style={{ minWidth: 160 }}><Select size="sm" aria-label={f.label ?? f.id} value={selects[f.id] ?? ''} placeholder={f.label ?? 'Todos'} options={f.options.map((o) => ({ value: o.value, label: o.label }))} onChange={(e) => { setSelects((s) => ({ ...s, [f.id]: e.target.value })); reset(); }} /></div>
          ))}
        </div>
      )}
      {selectable && selected.length > 0 && (
        <div className="martia-table__bulk" role="status">
          <b>{selected.length} {selected.length === 1 ? 'seleccionada' : 'seleccionadas'}</b>
          <span style={{ flex: 1 }} />
          {bulkActions?.(selected)}
          <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Limpiar</Button>
        </div>
      )}
      <div className="martia-table-wrap">
        <table className={cx('martia-table', density === 'compact' && 'martia-table--compact')} aria-label={caption} aria-busy={loading || undefined} aria-rowcount={processed.length}>
          <thead>
            <tr>
              {selectable && <th scope="col" className="martia-table__check"><input type="checkbox" className="martia-check" aria-label="Seleccionar las filas de esta página" checked={allOn} ref={(el) => { if (el) el.indeterminate = !allOn && someOn; }} onChange={() => setSelected(allOn ? selected.filter((i) => !ids.includes(i)) : Array.from(new Set([...selected, ...ids])))} /></th>}
              {columns.map((c) => {
                const on = sort?.key === c.key;
                return (
                  <th key={c.key} scope="col" className={cx(c.align === 'right' && 'martia-table__num')} aria-sort={on ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : c.sortable ? 'none' : undefined}>
                    {c.sortable ? (
                      <button type="button" className="martia-th__btn" onClick={() => cycle(c.key)}>{c.header}<span className={cx('martia-th__arrow', on && 'martia-th__arrow--on')}><Icon name={on ? (sort!.dir === 'asc' ? 'chevU' : 'chevD') : 'sort'} size={14} /></span></button>
                    ) : c.header}
                  </th>
                );
              })}
              {rowActions && <th scope="col"><span className="martia-sr-only">Acciones</span></th>}
            </tr>
          </thead>
          <tbody>
            {loading && Array.from({ length: Math.min(pageSize, 4) }).map((_, i) => (
              <tr key={`sk${i}`} aria-hidden="true">{Array.from({ length: colCount }).map((__, j) => <td key={j}><Skeleton width={j === 0 ? 16 : `${40 + ((i + j) % 4) * 12}%`} /></td>)}</tr>
            ))}
            {!loading && visible.map((r) => {
              const id = getRowId(r), on = selected.includes(id);
              return (
                <tr key={id} aria-selected={selectable ? on : undefined}>
                  {selectable && <td className="martia-table__check"><input type="checkbox" className="martia-check" aria-label={`Seleccionar ${label(r)}`} checked={on} onChange={() => setSelected(on ? selected.filter((i) => i !== id) : [...selected, id])} /></td>}
                  {columns.map((c) => <td key={c.key} className={cx(c.align === 'right' && 'martia-table__num')}>{c.render ? c.render(r) : String(raw(r, c.key) ?? '')}</td>)}
                  {rowActions && <td style={{ textAlign: 'right', width: 56 }}>{rowActions(r)}</td>}
                </tr>
              );
            })}
            {!loading && visible.length === 0 && <tr><td colSpan={colCount} style={{ padding: 24, height: 'auto' }}><EmptyState compact icon="search" title={emptyTitle}>{emptyBody}</EmptyState></td></tr>}
          </tbody>
        </table>
      </div>
      {!loading && processed.length > 0 && (
        <div className="martia-table__foot">
          <span className="martia-num">Mostrando {(cur - 1) * pageSize + 1}–{Math.min(cur * pageSize, processed.length)} de {processed.length}</span>
          {pages > 1 && <Pagination page={cur} pageCount={pages} onChange={setPage} />}
        </div>
      )}
    </div>
  );
}

/** Botón de kebab típico para `rowActions`. */
export const RowMenuButton = ({ label }: { label: string }) => <IconButton aria-label={label} icon="dots" size="sm" />;

/* ---------- CodeBlock ---------- */
export type CodeLang = 'json' | 'yaml' | 'http' | 'text';
type Tok = [string, 'k' | 's' | 'n' | 'b' | 'p' | 'c' | 'x'];
const VALUE = /("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?\b)|\b(true|false|null)\b|([{}\[\],:])|([^"\d{}\[\],:\s-][^{}\[\],:]*)|(\s+|-)/g;
function tokenize(line: string, lang: CodeLang): Tok[] {
  if (lang === 'text') return [[line, 'x']];
  if (lang === 'yaml') {
    const c = line.match(/^(\s*)(#.*)$/); if (c) return [[c[1], 'x'], [c[2], 'c']];
    const m = line.match(/^(\s*(?:- )?)([^:#]+?)(:)(\s*)(.*)$/);
    if (!m) return [[line, 'x']];
    const v = m[5];
    return [[m[1], 'x'], [m[2], 'k'], [m[3], 'p'], [m[4], 'x'], [v, /^-?\d+(\.\d+)?$/.test(v) ? 'n' : /^(true|false|null)$/.test(v) ? 'b' : 's']];
  }
  if (lang === 'http') {
    const r = line.match(/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)(\s+)(\S+)(\s+)(HTTP\/[\d.]+)$/);
    if (r) return [[r[1], 'b'], [r[2], 'x'], [r[3], 's'], [r[4], 'x'], [r[5], 'p']];
    const h = line.match(/^([\w-]+)(:)(\s*)(.*)$/);
    return h ? [[h[1], 'k'], [h[2], 'p'], [h[3], 'x'], [h[4], /^\d+$/.test(h[4]) ? 'n' : 's']] : [[line, 'x']];
  }
  const out: Tok[] = []; let m: RegExpExecArray | null; VALUE.lastIndex = 0;
  const keyEnd = (idx: number) => /^\s*:/.test(line.slice(idx));
  while ((m = VALUE.exec(line))) {
    if (m[1]) out.push([m[1], keyEnd(VALUE.lastIndex) ? 'k' : 's']);
    else if (m[2]) out.push([m[2], 'n']); else if (m[3]) out.push([m[3], 'b']); else if (m[4]) out.push([m[4], 'p']); else out.push([m[0], 'x']);
  }
  return out;
}

export interface CodeBlockProps { code: string; lang?: CodeLang; title?: string; lineNumbers?: boolean; wrap?: boolean }
/** Código con resaltado por tokens y botón de copiar. Los colores salen del tema. */
export function CodeBlock({ code, lang = 'text', title, lineNumbers = true, wrap }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.replace(/\n$/, '').split('\n');
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); } catch { const t = document.createElement('textarea'); t.value = code; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className={cx('martia-code', wrap && 'martia-code--wrap')}>
      <div className="martia-code__head">
        <span className="martia-code__title">{title}</span>
        {lang !== 'text' && <span className="martia-code__lang">{lang.toUpperCase()}</span>}
        <button type="button" className={cx('martia-copy', copied && 'martia-copy--done')} onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={15} /><span aria-live="polite">{copied ? 'Copiado' : 'Copiar'}</span></button>
      </div>
      <pre className="martia-code__body" tabIndex={0} aria-label={title ?? 'Código'}>
        {lines.map((l, i) => (
          <div className="martia-code__line" key={i}>
            {lineNumbers && <span className="martia-code__no" aria-hidden="true">{i + 1}</span>}
            <span className="martia-code__text">{tokenize(l, lang).map(([t, k], j) => <span key={j} className={k === 'x' ? undefined : `martia-tok-${k}`}>{t}</span>)}</span>
          </div>
        ))}
      </pre>
    </div>
  );
}

/* ---------- Diff ---------- */
export interface DiffLine { type: 'add' | 'del' | 'ctx'; text: string }
/** Diferencia línea a línea entre dos textos (LCS). Suficiente para contratos y configuraciones. */
export function diffLines(a: string, b: string): DiffLine[] {
  const x = a.split('\n'), y = b.split('\n');
  const dp = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: DiffLine[] = []; let i = 0, j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) { out.push({ type: 'ctx', text: x[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ type: 'del', text: x[i++] });
    else out.push({ type: 'add', text: y[j++] });
  }
  while (i < x.length) out.push({ type: 'del', text: x[i++] });
  while (j < y.length) out.push({ type: 'add', text: y[j++] });
  return out;
}

export function DiffView({ lines, file, showUnchanged = true }: { lines: DiffLine[]; file?: string; showUnchanged?: boolean }) {
  const add = lines.filter((l) => l.type === 'add').length, del = lines.filter((l) => l.type === 'del').length;
  let n = 0;
  const numbered = lines.map((l) => ({ ...l, n: ++n }));
  return (
    <div className="martia-diff">
      <div className="martia-diff__head"><span className="martia-diff__file">{file}</span><Badge tone="ok" size="sm">+{add}</Badge><Badge tone="err" size="sm">−{del}</Badge></div>
      {numbered.filter((l) => showUnchanged || l.type !== 'ctx').map((l) => (
        <div key={l.n} className={cx('martia-diff__line', l.type === 'add' && 'martia-diff__line--add', l.type === 'del' && 'martia-diff__line--del')}>
          <span className="martia-diff__no" aria-hidden="true">{l.n}</span>
          <span className="martia-diff__sign" aria-label={l.type === 'add' ? 'Añadida' : l.type === 'del' ? 'Eliminada' : undefined}>{l.type === 'add' ? '+' : l.type === 'del' ? '−' : ' '}</span>
          <span className="martia-diff__text">{l.text}</span>
        </div>
      ))}
    </div>
  );
}

export interface Change { kind: 'breaking' | 'added' | 'changed' | 'removed'; path: string; description: string }
const CHANGE: Record<Change['kind'], [string, Tone]> = { breaking: ['Rompe compatibilidad', 'err'], added: ['Añadido', 'ok'], changed: ['Modificado', 'warn'], removed: ['Eliminado', 'neutral'] };
export function ChangeList({ changes }: { changes: Change[] }) {
  return (
    <div className="martia-changes">
      {changes.map((c, i) => (
        <div className="martia-change" key={i}>
          <span><Badge tone={CHANGE[c.kind][1]}>{CHANGE[c.kind][0]}</Badge></span>
          <div><div className="martia-change__path">{c.path}</div><div className="martia-change__desc">{c.description}</div></div>
        </div>
      ))}
    </div>
  );
}
