import { Component, inject, signal } from '@angular/core';
import { HeaderComponent } from '../../components/header/header.component';
import { AuthService } from '../../services/auth.service';
import { DashboardTabComponent } from './tabs/dashboard/dashboard-tab.component';
import { LibrosTabComponent } from './tabs/libros/libros-tab.component';
import { PrestamosTabComponent } from './tabs/prestamos/prestamos-tab.component';
import { ReservasAdminTabComponent } from './tabs/reservas/reservas-admin-tab.component';
import { ReportesTabComponent } from './tabs/reportes/reportes-tab.component';
import { MonitoreoTabComponent } from './tabs/monitoreo/monitoreo-tab.component';
import { UsuariosTabComponent } from './tabs/usuarios/usuarios-tab.component';
import { AuditoriaTabComponent } from './tabs/auditoria/auditoria-tab.component';
import { LibrosCategoriaTabComponent } from './tabs/libros-categoria/libros-categoria-tab.component';
import { AutoresTabComponent } from './tabs/autores/autores-tab.component';
import { HistorialPrestamosComponent } from '../../components/historial-prestamos/historial-prestamos.component';

// permisos admin: lo q ve el admin -> dashboard, libros (crud), prestamos activos, historial, reservas (eliminacion fisica),
// usuarios (registrar encargados RF09, editar RF12 y dar de baja RF13), auditoria del inventario (IPI), reportes y monitoreo.
// 'autores' (01/12): la consulta de una tabla (solo la tabla autor)
type Pestana = 'dashboard' | 'libros' | 'libroscat' | 'autores' | 'prestamos' | 'historial' | 'reservas' | 'usuarios' | 'auditoria' | 'reportes' | 'monitoreo';

/** Panel del Administrador: solo muestra las pestañas. Cada pestaña es un componente en tabs/. */
@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [HeaderComponent, DashboardTabComponent, LibrosTabComponent, LibrosCategoriaTabComponent, AutoresTabComponent, PrestamosTabComponent, HistorialPrestamosComponent,
            ReservasAdminTabComponent, UsuariosTabComponent, AuditoriaTabComponent, ReportesTabComponent, MonitoreoTabComponent],
  templateUrl: './admin-panel.component.html',
})
export class AdminPanelComponent {
  authService = inject(AuthService);

  readonly pestana = signal<Pestana>('dashboard');
}
