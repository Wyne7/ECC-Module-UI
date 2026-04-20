import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const p = path.join(__dirname, '../src/app/mandatory-clinical-data/mandatory-clinical-data.component.html');
let s = fs.readFileSync(p, 'utf8');
const start = s.indexOf('              <!-- ECC002');
if (start < 0) throw new Error('start marker not found');
const tail =
  'name="pkg_add007_notes" rows="2"></textarea></div>\n                </div>\n              </div>';
const tailIdx = s.indexOf(tail, start);
if (tailIdx < 0) throw new Error('ADD007 tail not found');
const end = tailIdx + tail.length;

const replacement = `                <app-pkg-ecc002 class="package-clinical-panel is-hidden" data-package="ECC002"></app-pkg-ecc002>
                <app-pkg-ecc003 class="package-clinical-panel is-hidden" data-package="ECC003"></app-pkg-ecc003>
                <app-pkg-ecc004 class="package-clinical-panel is-hidden" data-package="ECC004"></app-pkg-ecc004>
                <app-pkg-ecc005 class="package-clinical-panel is-hidden" data-package="ECC005"></app-pkg-ecc005>
                <app-pkg-ecc006 class="package-clinical-panel is-hidden" data-package="ECC006"></app-pkg-ecc006>
                <app-pkg-ecc007 class="package-clinical-panel is-hidden" data-package="ECC007"></app-pkg-ecc007>
                <app-pkg-ecc008 class="package-clinical-panel is-hidden" data-package="ECC008"></app-pkg-ecc008>
                <app-pkg-ecc009 class="package-clinical-panel is-hidden" data-package="ECC009"></app-pkg-ecc009>
                <app-pkg-ecc010 class="package-clinical-panel is-hidden" data-package="ECC010"></app-pkg-ecc010>
                <app-pkg-ecc011 class="package-clinical-panel is-hidden" data-package="ECC011"></app-pkg-ecc011>
                <app-pkg-add004 class="package-clinical-panel is-hidden" data-package="ADD004"></app-pkg-add004>
                <app-pkg-add005 class="package-clinical-panel is-hidden" data-package="ADD005"></app-pkg-add005>
                <app-pkg-add007 class="package-clinical-panel is-hidden" data-package="ADD007"></app-pkg-add007>
`;

const newS = s.slice(0, start) + replacement + s.slice(end);
fs.writeFileSync(p, newS, 'utf8');
console.log('Replaced ECC002–ADD007 block, length', newS.length);
