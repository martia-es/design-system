import { useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cx } from './utils';
import { Icon, type IconName } from './icons';
import { Badge } from './data';

export type SpanKind = 'agent' | 'llm' | 'tool' | 'chain' | 'retriever' | 'guardrail';
export interface Span {
  id: string;
  parentId: string | null;
  name: string;
  kind: SpanKind;
  /** Inicio en ms desde el comienzo de la traza. */
  start: number;
  /** Duración en ms. */
  duration: number;
  subtitle?: string;
  error?: boolean;
}

export const KIND_LABEL: Record<SpanKind, string> = { agent: 'Agente', llm: 'LLM', tool: 'Herramienta', chain: 'Cadena', retriever: 'Retrieval', guardrail: 'Guardarraíl' };
const KIND_ICON: Record<SpanKind, IconName> = { agent: 'agent', llm: 'llm', tool: 'tool', chain: 'chain', retriever: 'search', guardrail: 'shield' };

export const formatDuration = (ms: number): string => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1).replace('.', ',')} s`);

/** Se queda con las spans que cumplen el filtro y con todos sus ancestros (para no romper el árbol). */
export function filterSpans(spans: Span[], predicate: (s: Span) => boolean): Span[] {
  const byId = new Map(spans.map((s) => [s.id, s]));
  const keep = new Set<string>();
  for (const s of spans) if (predicate(s)) for (let q: Span | undefined = s; q; q = q.parentId ? byId.get(q.parentId) : undefined) keep.add(q.id);
  return spans.filter((s) => keep.has(s.id));
}

export interface SpanTreeProps {
  /** En orden de aparición: cada span después de su padre. */
  spans: Span[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  /** Spans plegadas. Si no lo controlas, parte de `defaultCollapsedIds`. */
  collapsedIds?: string[];
  onCollapsedChange?: (ids: string[]) => void;
  defaultCollapsedIds?: string[];
  density?: 'comfortable' | 'compact';
  /** Cascada temporal con barras. Si es false, lista simple. */
  showBars?: boolean;
  /** Duración total de la traza; por defecto, la de la span que más tarda en acabar. */
  total?: number;
}

/** Cascada de spans con jerarquía, eje temporal, span más lenta, errores y plegado de guardarraíles. */
export function SpanTree({ spans, selectedId, onSelect, collapsedIds, onCollapsedChange, defaultCollapsedIds = [], density = 'comfortable', showBars = true, total }: SpanTreeProps) {
  const [innerCollapsed, setInner] = useState(defaultCollapsedIds);
  const collapsed = collapsedIds ?? innerCollapsed;
  const setCollapsed = (ids: string[]) => { setInner(ids); onCollapsedChange?.(ids); };
  const t = total ?? Math.max(1, ...spans.map((s) => s.start + s.duration));
  const byId = useMemo(() => new Map(spans.map((s) => [s.id, s])), [spans]);
  const depth = (s: Span) => { let d = 0; for (let p = s.parentId; p; p = byId.get(p)?.parentId ?? null) d++; return d; };
  const hasKids = (id: string) => spans.some((s) => s.parentId === id);
  const hidden = (s: Span) => { for (let p = s.parentId; p; p = byId.get(p)?.parentId ?? null) if (collapsed.includes(p)) return true; return false; };
  const visible = spans.filter((s) => !hidden(s));
  const slowest = spans.filter((s) => s.parentId).sort((a, b) => b.duration - a.duration)[0]?.id;
  const toggle = (id: string) => setCollapsed(collapsed.includes(id) ? collapsed.filter((x) => x !== id) : [...collapsed, id]);
  const ticks = [0, 25, 50, 75, 100];

  const onKey = (e: KeyboardEvent, s: Span) => {
    const i = visible.findIndex((v) => v.id === s.id);
    const go = (n: number) => { const to = visible[n]; if (to) { e.preventDefault(); onSelect?.(to.id); (e.currentTarget.closest('[role=tree]')?.querySelector<HTMLElement>(`[data-span="${to.id}"]`))?.focus(); } };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'ArrowRight' && hasKids(s.id) && collapsed.includes(s.id)) { e.preventDefault(); toggle(s.id); }
    else if (e.key === 'ArrowLeft' && hasKids(s.id) && !collapsed.includes(s.id)) { e.preventDefault(); toggle(s.id); }
  };

  return (
    <div role="tree" aria-label="Árbol de trazas" className={cx('martia-tree', density === 'compact' && 'martia-tree--compact', !showBars && 'martia-tree--list')}>
      {showBars && (
        <div className="martia-tree__axis" role="presentation">
          <span>Span</span>
          <div className="martia-tree__axis-line">{ticks.map((p) => <span key={p} className="martia-tree__tick" style={{ left: `${p}%` }}>{p === 0 ? '0' : formatDuration((t * p) / 100)}</span>)}</div>
          <span style={{ textAlign: 'right' }}>Duración</span>
        </div>
      )}
      {visible.map((s) => {
        const d = depth(s), kids = hasKids(s.id), isCollapsed = collapsed.includes(s.id), on = s.id === selectedId;
        const guards = spans.filter((x) => x.parentId === s.id).length;
        return (
          <div key={s.id} role="treeitem" aria-level={d + 1} aria-selected={on} aria-expanded={kids ? !isCollapsed : undefined} className={cx('martia-tree__row', s.error && 'martia-tree__row--error')} style={{ ['--k' as string]: s.error ? 'var(--martia-err)' : undefined }}>
            <div className="martia-tree__name" style={{ ['--depth' as string]: d }}>
              {kids ? <button type="button" className="martia-tree__toggle" aria-label={`${isCollapsed ? 'Expandir' : 'Contraer'} ${s.name}`} onClick={() => toggle(s.id)}><Icon name={isCollapsed ? 'chevR' : 'chevD'} size={14} /></button> : <span className="martia-tree__spacer" />}
              <span className={cx('martia-tree__kind', `martia-tree__kind--${s.kind}`)} title={KIND_LABEL[s.kind]}><Icon name={KIND_ICON[s.kind]} size={14} /></span>
              <button type="button" data-span={s.id} className="martia-tree__label" onClick={() => onSelect?.(s.id)} onKeyDown={(e) => onKey(e, s)}>{s.name}</button>
              {s.subtitle && density !== 'compact' && <span className="martia-tree__sub">{s.subtitle}</span>}
              {s.id === slowest && <Badge tone="warn" size="sm">Más lenta</Badge>}
              {s.kind === 'guardrail' && kids && isCollapsed && <Badge tone="ok" size="sm">{guards} comprobaciones</Badge>}
            </div>
            {showBars && (
              <div className="martia-tree__track" aria-hidden="true">
                {ticks.map((p) => <span key={p} className="martia-tree__grid" style={{ left: `${p}%` }} />)}
                <span className={cx('martia-tree__bar', `martia-tree__bar--${s.kind}`, 'martia-tree__kind--' + s.kind)} style={{ left: `${(s.start / t) * 100}%`, width: `${(s.duration / t) * 100}%`, ...(s.error ? { background: 'var(--martia-err)' } : null) }} title={`${formatDuration(s.start)} → ${formatDuration(s.start + s.duration)}`} />
              </div>
            )}
            <span className="martia-tree__dur">{formatDuration(s.duration)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function SpanLegend() {
  return (
    <div className="martia-legend">
      {(Object.keys(KIND_LABEL) as SpanKind[]).map((k) => <span key={k} className={cx('martia-legend__item', 'martia-tree__kind--' + k)}><span className="martia-legend__swatch" />{KIND_LABEL[k]}</span>)}
      <span className="martia-legend__item" style={{ ['--k' as string]: 'var(--martia-err)' }}><span className="martia-legend__swatch" />Error</span>
    </div>
  );
}

/** Detalle de la span seleccionada. Añade tus propios campos con `rows`. */
export function SpanInspector({ span, total, rows = [] }: { span: Span; total: number; rows?: [string, ReactNode][] }) {
  const all: [string, ReactNode][] = [['Tipo', KIND_LABEL[span.kind]], ['Duración', formatDuration(span.duration)], ['Inicio', `+${formatDuration(span.start)}`], ['% del total', `${Math.round((span.duration / total) * 100)} %`], ...rows];
  return (
    <section className="martia-inspector" aria-label={`Detalle de ${span.name}`}>
      <div className="martia-inspector__head">
        <span className={cx('martia-tree__kind', `martia-tree__kind--${span.kind}`)}><Icon name={KIND_ICON[span.kind]} size={16} /></span>
        <span className="martia-inspector__name">{span.name}</span>
        <Badge tone={span.error ? 'err' : 'ok'}>{span.error ? 'Con error' : 'Correcto'}</Badge>
      </div>
      <dl style={{ margin: 0 }}>{all.map(([k, v]) => <div className="martia-kv" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  );
}
