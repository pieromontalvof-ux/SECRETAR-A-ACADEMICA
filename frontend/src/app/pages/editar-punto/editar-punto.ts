import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-editar-punto',
  imports: [FormsModule, RouterLink, Sidebar, Navbar],
  templateUrl: './editar-punto.html',
  styleUrl: './editar-punto.scss',
})
export class EditarPunto {
  codigo = 'AG-006';
  estado = 'Pendiente';
  titulo = 'Modificación del estatuto académico';
  fecha = '07/06/2026';
  responsable = 'Secretaría Académica';

  descripcion =
    'Se propone la modificación del estatuto académico para actualizar los lineamientos internos de gestión académica y participación institucional.';

  archivoActual = 'estatuto_academico.pdf';

  constructor(private router: Router) {}

  eliminarArchivo() {
    this.archivoActual = '';
  }

  actualizarPunto() {
    this.router.navigate(['/detalle-punto']);
  }
}