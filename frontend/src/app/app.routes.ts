import { Routes } from '@angular/router';

import { Login } from './pages/login/login';
import { DashboardSecretaria } from './pages/dashboard-secretaria/dashboard-secretaria';
import { Agenda } from './pages/agenda/agenda';
import { CrearPunto } from './pages/crear-punto/crear-punto';
import { EditarPunto } from './pages/editar-punto/editar-punto';
import { SalaSesion } from './pages/sala-sesion/sala-sesion';
import { DetallePunto } from './pages/detalle-punto/detalle-punto';
import { HistorialSesiones } from './pages/historial-sesiones/historial-sesiones';
import { DetalleSesion } from './pages/detalle-sesion/detalle-sesion';
import { DetalleVotacion } from './pages/detalle-votacion/detalle-votacion';
import { Resoluciones } from './pages/resoluciones/resoluciones';
import { Perfil } from './pages/perfil/perfil';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  { path: 'login', component: Login },
  { path: 'dashboard', component: DashboardSecretaria },

  { path: 'agenda', component: Agenda },
  { path: 'crear-punto', component: CrearPunto },
  { path: 'editar-punto', component: EditarPunto },
  { path: 'detalle-punto', component: DetallePunto },

  { path: 'sala-sesion', component: SalaSesion },

  { path: 'historial-sesiones', component: HistorialSesiones },
  { path: 'detalle-sesion', component: DetalleSesion },
  { path: 'detalle-votacion', component: DetalleVotacion },

  { path: 'resoluciones', component: Resoluciones },
  { path: 'perfil', component: Perfil }
];