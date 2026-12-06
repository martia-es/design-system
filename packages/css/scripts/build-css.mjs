// Genera dist/themes.css (a partir de los presets), dist/components.css y dist/martia.css (todo junto).
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createTheme, themeToCss, presets } from '../dist/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
mkdirSync(dist, { recursive: true });

const banner = (t) => `/* ${t} — generado, no editar a mano */\n`;
const themes = banner('@martia_es/css · temas') + Object.entries(presets).map(([name, input]) => themeToCss(name, createTheme(input))).join('\n\n') + '\n';

const dir = join(root, 'src/components');
const comps = readdirSync(dir).filter((f) => f.endsWith('.css')).sort();
const base = readFileSync(join(root, 'src/base.css'), 'utf8');
const components = banner('@martia_es/css · componentes') + base + '\n' + comps.map((f) => `/* ${f} */\n` + readFileSync(join(dir, f), 'utf8')).join('\n');

writeFileSync(join(dist, 'themes.css'), themes);
writeFileSync(join(dist, 'components.css'), components);
writeFileSync(join(dist, 'martia.css'), themes + '\n' + components);
console.log(`martia.css: ${(themes.length + components.length) / 1024 | 0} KB · ${comps.length} archivos de componentes · temas: ${Object.keys(presets).join(', ')}`);
