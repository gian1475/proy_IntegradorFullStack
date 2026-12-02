import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../../environments/environment';
import { mensajeDeError } from '../../../../utils/mensaje-error';

/** Fila de la consulta de una tabla: las cuatro columnas de autor. */
interface Autor {
  idAutor: number;
  nombre: string;
  apellido: string;
  nacionalidad: string | null;
}

/** Pestaña "Autores": CONSULTA DE UNA TABLA (solo autor, sin JOIN). */
@Component({
  selector: 'app-autores-tab',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './autores-tab.component.html',
})
export class AutoresTabComponent implements OnInit {
  private http = inject(HttpClient);

  readonly autores = signal<Autor[]>([]);
  readonly mensajeError = signal('');
  texto = '';

  ngOnInit(): void {
    this.consultar();
  }

  // consulta una tabla (autores): GET /api/autores/consulta?texto=... -> SELECT ... FROM autor WHERE ...
  consultar(): void {
    const params = new HttpParams().set('texto', this.texto.trim());
    this.http.get<Autor[]>(`${environment.apiUrl}/autores/consulta`, { params }).subscribe({
      next: data => { this.autores.set(data); this.mensajeError.set(''); },
      error: err => this.mensajeError.set(mensajeDeError(err))
    });
  }
}
