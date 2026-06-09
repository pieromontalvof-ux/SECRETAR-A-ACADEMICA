import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-crear-punto',
  imports: [RouterLink, Sidebar, Navbar],
  templateUrl: './crear-punto.html',
  styleUrl: './crear-punto.scss',
})
export class CrearPunto {}