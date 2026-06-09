import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Sidebar } from '../../components/sidebar/sidebar';
import { Navbar } from '../../components/navbar/navbar';

@Component({
  selector: 'app-agenda',
  imports: [RouterLink, Sidebar, Navbar],
  templateUrl: './agenda.html',
  styleUrl: './agenda.scss',
})
export class Agenda {}