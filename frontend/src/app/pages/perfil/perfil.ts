import { Component } from '@angular/core';

import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-perfil',
  imports: [Sidebar, Navbar],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil {}