import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-dashboard-secretaria',
  imports: [RouterLink, Sidebar, Navbar],
  templateUrl: './dashboard-secretaria.html',
  styleUrl: './dashboard-secretaria.scss',
})
export class DashboardSecretaria {
  abrirSalaSesion() {
    window.open('/sala-sesion', '_blank');
  }
}