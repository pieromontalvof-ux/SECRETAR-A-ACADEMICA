import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-detalle-sesion',
  imports: [RouterLink, Sidebar, Navbar],
  templateUrl: './detalle-sesion.html',
  styleUrl: './detalle-sesion.scss',
})
export class DetalleSesion {}