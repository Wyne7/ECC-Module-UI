import { AfterViewInit, Component } from '@angular/core';
import { initMandatoryClinicalForm } from './mandatory-clinical-form';

@Component({
  selector: 'app-mandatory-clinical-data',
  templateUrl: './mandatory-clinical-data.component.html',
  styleUrl: './mandatory-clinical-data.component.css',
  standalone: false,
})
export class MandatoryClinicalDataComponent implements AfterViewInit {
  ngAfterViewInit(): void {
    initMandatoryClinicalForm();
  }
}
