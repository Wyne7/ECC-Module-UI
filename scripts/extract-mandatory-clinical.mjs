import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcPath = path.join(__dirname, '../../MandatoryClinicalData/index.html');
const outDir = path.join(__dirname, '../src/app/mandatory-clinical-data');

const src = fs.readFileSync(srcPath, 'utf8');
const lines = src.split(/\r?\n/);

/** Angular emulated encapsulation: :root and top-level body rules do not apply — merge into :host. */
function angularComponentCss(css) {
  let out = css.replace(
    /^\s*:root\s*\{([\s\S]*?)\}\s*\n\s*\*\s*\{[^}]+\}\s*\n\s*body\s*\{([\s\S]*?)\}\s*\n/m,
    (_, vars, bodyInner) => {
      return `* {\n      box-sizing: border-box;\n    }\n\n    :host {\n      display: block;\n${vars}${bodyInner}    }\n\n`;
    }
  );
  out = out.replace(
    /(@media print\s*\{[^]*?)\bbody(\s*\{[^}]+\})/,
    '$1:host$2'
  );
  return out;
}

const css = angularComponentCss(lines.slice(7, 441).join('\n'));
const html = lines.slice(444, 1413).join('\n');
const scriptBlock = lines.slice(1414, 2696).join('\n');

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'mandatory-clinical-data.component.css'), css, 'utf8');
fs.writeFileSync(path.join(outDir, 'mandatory-clinical-data.component.html'), html, 'utf8');
fs.writeFileSync(path.join(outDir, 'mandatory-clinical-form-snippet.txt'), scriptBlock, 'utf8');

console.log('Wrote CSS, HTML, script snippet', css.length, html.length, scriptBlock.length);
