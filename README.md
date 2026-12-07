# Librería de diseño (`@martia_es/*`)

Componentes comunes para Mason (React) y MemTrace (Vue 3). El color se parametriza por herramienta con 4 valores; todo lo demás se deriva.

| Paquete | Qué es |
|---|---|
| `@martia_es/css` | Tokens, temas (`mason`, `memtrace`), `createTheme()` y todo el CSS (`martia-*`). Sin framework. |
| `@martia_es/react` | Componentes React 18/19 (completo). |
| `@martia_es/vue` | Componentes Vue 3.4+ (misma cobertura que React). |

## Uso

```tsx
import '@martia_es/css/styles.css';
import { ThemeProvider, Button } from '@martia_es/react';

<ThemeProvider theme="mason"><Button>Guardar</Button></ThemeProvider>
```

Vue: `import { ThemeProvider, Button } from '@martia_es/vue'` y `<ThemeProvider theme="memtrace">`.

Las apps deben cargar **Inter** y **JetBrains Mono** (ver `apps/preview/index.html`).

## Tema propio

```ts
import { createTheme } from '@martia_es/css';
const t = createTheme({ accent: '#2563eb', tint: '#5b6475', highlight: '#f59e0b', radius: 8 });
// <ThemeProvider theme={t} mode="dark">
```
`createTheme` garantiza contraste AA (ajusta relleno y texto de acento si hace falta) en claro y oscuro.

## Instalar en una app (sin publicar)

```bash
npm run build && npm pack -w @martia_es/css -w @martia_es/react   # genera .tgz en la raíz
# en la app:
npm i ../design-system/martia-css-0.1.0.tgz ../design-system/martia-react-0.1.0.tgz
```
MemTrace: `-w @martia_es/vue` y `martia-vue-0.1.0.tgz`. Para cambiar el nombre otra vez, busca y reemplaza `@martia_es/` y `martia-`.

## Botones que no son `<button>`

`buttonClass({ variant, size, shape })` devuelve las clases de `Button` para `<a>`, `<Link>` o `<RouterLink>`; está en `@martia_es/react` y `@martia_es/vue` (desde 0.2.0).

## Desarrollo

`npm run build` · `npm test` · `npm run dev` (previsualización en :5199; `?theme=mason|memtrace|custom&mode=dark&only=table`).

## Cobertura

React: Button, IconButton, Spinner, Field/Input/Textarea/Select (nativo), Checkbox, Radio, Switch, Segmented, Dropzone, Badge+MethodBadge, Card, StatCard, Avatar(Group), DataTable, CodeBlock, DiffView, ChangeList, Banner, Skeleton, Progress, EmptyState, Tooltip, Modal, Toast, Tabs, Menu, Accordion, Stepper, Pagination, Breadcrumb, Sidebar, SpanTree/Legend/Inspector.
Vue: mismos componentes que React, con v-model, slots y eventos (`cell-<columna>`, `actions` y `bulk` en DataTable).

## Licencia

[MIT](LICENSE) © 2026 Martia
