import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MandatoryClinicalDataComponent } from './mandatory-clinical-data/mandatory-clinical-data.component';

const routes: Routes = [
  { path: '', component: MandatoryClinicalDataComponent },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
