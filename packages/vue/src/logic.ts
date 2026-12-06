// Lógica pura copiada de @martia_es/react (sin dependencias de framework).
export type CodeLang = 'json' | 'yaml' | 'http' | 'text';
type Tok = [string, 'k' | 's' | 'n' | 'b' | 'p' | 'c' | 'x'];
const VALUE = /("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?\b)|\b(true|false|null)\b|([{}\[\],:])|([^"\d{}\[\],:\s-][^{}\[\],:]*)|(\s+|-)/g;
export function tokenize(line: string, lang: CodeLang): Tok[] {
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

export const formatDuration = (ms: number): string => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1).replace('.', ',')} s`);

/** Se queda con las spans que cumplen el filtro y con todos sus ancestros (para no romper el árbol). */
export function filterSpans(spans: Span[], predicate: (s: Span) => boolean): Span[] {
  const byId = new Map(spans.map((s) => [s.id, s]));
  const keep = new Set<string>();
  for (const s of spans) if (predicate(s)) for (let q: Span | undefined = s; q; q = q.parentId ? byId.get(q.parentId) : undefined) keep.add(q.id);
  return spans.filter((s) => keep.has(s.id));
}

