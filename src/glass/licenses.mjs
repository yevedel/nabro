// Licence texts of everything inside glass-ui.js, glass-ui.css and icons.js, for the copies we hand out
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const text = (d) => readFileSync(`${d}/${readdirSync(d).find((f) => /^licen[cs]e/i.test(f))}`, 'utf8').trim();
const l = [['Liquid Glass (github.com/bilalgursen/liquid-glass)', 'liquid-glass'], ...['react', 'react-dom', 'scheduler', '@ui-sdk/core', '@ui-sdk/react', 'tailwindcss', '@hugeicons/core-free-icons'].map((n) => [n, `node_modules/${n}`])];
const by = new Map(); for (const [n, d] of l) { const t = text(d); by.set(t, [...(by.get(t) || []), n]); }
writeFileSync('../extension/LICENSES.txt', [...by].map(([t, n]) => `${n.join(', ')}\n\n${t}\n`).join('\n----------------------------------------\n\n'));
