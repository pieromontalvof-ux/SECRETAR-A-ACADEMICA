import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-detalle-punto',
  imports: [RouterLink, Sidebar, Navbar],
  templateUrl: './detalle-punto.html',
  styleUrl: './detalle-punto.scss',
})
export class DetallePunto {}