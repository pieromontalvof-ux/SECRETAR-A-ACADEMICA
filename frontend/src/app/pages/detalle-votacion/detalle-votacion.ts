import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-detalle-votacion',
  imports: [RouterLink, Sidebar, Navbar],
  templateUrl: './detalle-votacion.html',
  styleUrl: './detalle-votacion.scss',
})
export class DetalleVotacion {}