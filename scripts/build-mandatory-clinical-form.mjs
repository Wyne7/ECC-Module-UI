import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const snippetPath = path.join(__dirname, '../src/app/mandatory-clinical-data/mandatory-clinical-form-snippet.txt');
const outPath = path.join(__dirname, '../src/app/mandatory-clinical-data/mandatory-clinical-form.ts');

let s = fs.readFileSync(snippetPath, 'utf8');

s = s.replace(/^\s*\(function\s*\(\)\s*\{/, '');
s = s.replace(/\}\)\(\);\s*$/, '');

const header = `/**
 * Ported from MandatoryClinicalData/index.html — logic lives here until refactored to Angular patterns.
 * Do not edit MandatoryClinicalData/index.html for Angular; change this file or the template/CSS instead.
 */
// @ts-nocheck
`;

const body = `export function initMandatoryClinicalForm(): void {
${s}
}
`;

fs.writeFileSync(outPath, header + body, 'utf8');
console.log('Wrote', outPath);
