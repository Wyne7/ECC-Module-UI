/**
 * One-time / on-demand: extracts inner HTML from each .package-clinical-panel in
 * mandatory-clinical-data.component.html and writes pkg-*.component.html files.
 * Run: node scripts/split-package-panels.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '../src/app/mandatory-clinical-data');
const htmlPath = path.join(root, 'mandatory-clinical-data.component.html');
const src = fs.readFileSync(htmlPath, 'utf8');

const PACKAGES = [
  { code: 'ECC001', folder: 'ecc001', selector: 'app-pkg-ecc001', className: 'PkgEcc001Component' },
  { code: 'ECC002', folder: 'ecc002', selector: 'app-pkg-ecc002', className: 'PkgEcc002Component' },
  { code: 'ECC003', folder: 'ecc003', selector: 'app-pkg-ecc003', className: 'PkgEcc003Component' },
  { code: 'ECC004', folder: 'ecc004', selector: 'app-pkg-ecc004', className: 'PkgEcc004Component' },
  { code: 'ECC005', folder: 'ecc005', selector: 'app-pkg-ecc005', className: 'PkgEcc005Component' },
  { code: 'ECC006', folder: 'ecc006', selector: 'app-pkg-ecc006', className: 'PkgEcc006Component' },
  { code: 'ECC007', folder: 'ecc007', selector: 'app-pkg-ecc007', className: 'PkgEcc007Component' },
  { code: 'ECC008', folder: 'ecc008', selector: 'app-pkg-ecc008', className: 'PkgEcc008Component' },
  { code: 'ECC009', folder: 'ecc009', selector: 'app-pkg-ecc009', className: 'PkgEcc009Component' },
  { code: 'ECC010', folder: 'ecc010', selector: 'app-pkg-ecc010', className: 'PkgEcc010Component' },
  { code: 'ECC011', folder: 'ecc011', selector: 'app-pkg-ecc011', className: 'PkgEcc011Component' },
  { code: 'ADD004', folder: 'add004', selector: 'app-pkg-add004', className: 'PkgAdd004Component' },
  { code: 'ADD005', folder: 'add005', selector: 'app-pkg-add005', className: 'PkgAdd005Component' },
  { code: 'ADD007', folder: 'add007', selector: 'app-pkg-add007', className: 'PkgAdd007Component' },
];

function extractPanelOuter(html, code) {
  const open = `<div class="package-clinical-panel is-hidden" data-package="${code}">`;
  const start = html.indexOf(open);
  if (start === -1) throw new Error('Panel not found: ' + code);
  let depth = 0;
  const re = /<div\b[^>]*>|<\/div>/g;
  re.lastIndex = start;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith('</div')) depth--;
    else depth++;
    if (depth === 0) {
      return html.slice(start, re.lastIndex);
    }
  }
  throw new Error('Unclosed panel: ' + code);
}

function stripOuterWrapper(outer, code) {
  const openRe = new RegExp(
    `^<div class="package-clinical-panel is-hidden" data-package="${code}">\\s*`,
    ''
  );
  return outer.replace(openRe, '').replace(/\s*<\/div>\s*$/, '');
}

for (const p of PACKAGES) {
  const outer = extractPanelOuter(src, p.code);
  const inner = stripOuterWrapper(outer, p.code);
  const dir = path.join(root, 'package', p.folder);
  fs.mkdirSync(dir, { recursive: true });
  const tpl = path.join(dir, `${p.folder}.component.html`);
  fs.writeFileSync(tpl, inner.trim() + '\n', 'utf8');

  const ts = `import { Component } from '@angular/core';

@Component({
  selector: '${p.selector}',
  templateUrl: './${p.folder}.component.html',
  styleUrl: './${p.folder}.component.css',
  standalone: false,
})
export class ${p.className} {}
`;
  fs.writeFileSync(path.join(dir, `${p.folder}.component.ts`), ts, 'utf8');
  fs.writeFileSync(
    path.join(dir, `${p.folder}.component.css`),
    `/* ${p.code} package UI — shared layout from mandatory-clinical-data.component.css */\n`,
    'utf8'
  );
}

console.log('Wrote', PACKAGES.length, 'package panels under mandatory-clinical-data/package/');
