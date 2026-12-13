import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navigation } from './shared/navigation';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navigation],
  template: '<kadi-navigation /><router-outlet />',
})
export class App {}
