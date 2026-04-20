import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MandatoryClinicalDataComponent } from './mandatory-clinical-data.component';
import { PkgEcc001Component } from './package/ecc001/ecc001.component';
import { PkgEcc002Component } from './package/ecc002/ecc002.component';
import { PkgEcc003Component } from './package/ecc003/ecc003.component';
import { PkgEcc004Component } from './package/ecc004/ecc004.component';
import { PkgEcc005Component } from './package/ecc005/ecc005.component';
import { PkgEcc006Component } from './package/ecc006/ecc006.component';
import { PkgEcc007Component } from './package/ecc007/ecc007.component';
import { PkgEcc008Component } from './package/ecc008/ecc008.component';
import { PkgEcc009Component } from './package/ecc009/ecc009.component';
import { PkgEcc010Component } from './package/ecc010/ecc010.component';
import { PkgEcc011Component } from './package/ecc011/ecc011.component';
import { PkgAdd004Component } from './package/add004/add004.component';
import { PkgAdd005Component } from './package/add005/add005.component';
import { PkgAdd007Component } from './package/add007/add007.component';

@NgModule({
  declarations: [
    MandatoryClinicalDataComponent,
    PkgEcc001Component,
    PkgEcc002Component,
    PkgEcc003Component,
    PkgEcc004Component,
    PkgEcc005Component,
    PkgEcc006Component,
    PkgEcc007Component,
    PkgEcc008Component,
    PkgEcc009Component,
    PkgEcc010Component,
    PkgEcc011Component,
    PkgAdd004Component,
    PkgAdd005Component,
    PkgAdd007Component,
  ],
  imports: [CommonModule],
  exports: [MandatoryClinicalDataComponent],
})
export class MandatoryClinicalDataModule {}
