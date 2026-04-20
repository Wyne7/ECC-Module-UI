import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { MandatoryClinicalDataModule } from './mandatory-clinical-data/mandatory-clinical-data.module';

@NgModule({
  declarations: [
    AppComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    MandatoryClinicalDataModule,
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
