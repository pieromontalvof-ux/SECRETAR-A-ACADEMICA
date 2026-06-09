import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-historial-sesiones',
  imports: [RouterLink, Sidebar, Navbar],
  templateUrl: './historial-sesiones.html',
  styleUrl: './historial-sesiones.scss',
})
export class HistorialSesiones {}